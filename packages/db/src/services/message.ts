import {
  type AttachmentType,
  DeliveryStatus,
  type MessageType,
  type PrismaClient,
} from "@prisma/client";
import { messageInclude, type MessageWithRelations } from "../mappers";
import { interactiveTxOptions } from "../transaction";

/** Sidebar preview text for the last message of a chat. */
export function previewForMessage(type: MessageType, content: string | null): string {
  switch (type) {
    case "IMAGE":
      return "📷 Photo";
    case "VIDEO":
      return "🎥 Video";
    case "AUDIO":
      return "🎤 Audio";
    case "DOCUMENT":
      return "📄 Document";
    case "STICKER":
      return "Sticker";
    case "LOCATION":
      return "📍 Location";
    case "CONTACT_CARD":
      return "👤 Contact";
    default: {
      const text = (content ?? "").trim();
      return text.length > 60 ? `${text.slice(0, 57)}...` : text;
    }
  }
}

export interface CreateMessageAttachment {
  type: AttachmentType;
  url: string;
  key: string;
  filename?: string | null;
  mimeType: string;
  size: number;
  width?: number | null;
  height?: number | null;
  duration?: number | null;
  thumbnailUrl?: string | null;
  blurhash?: string | null;
}

export interface CreateChatMessageInput {
  chatId: string;
  senderId: string;
  type?: MessageType;
  content?: string | null;
  replyToId?: string | null;
  attachments?: CreateMessageAttachment[];
}

/**
 * Atomic message write path shared by tRPC and the socket server:
 *   1. create the message (+ attachments + per-recipient DELIVERED status rows)
 *   2. refresh the chat's denormalized last-message cache
 *   3. increment each recipient's unread counter
 */
export async function createChatMessage(
  prisma: PrismaClient,
  input: CreateChatMessageInput,
): Promise<MessageWithRelations> {
  const type: MessageType = input.type ?? "TEXT";

  // Read recipients outside the transaction to shorten the interactive txn window
  // (remote/pooled Postgres often exceeds Prisma's default 5s timeout otherwise).
  const recipients = await prisma.chatMember.findMany({
    where: { chatId: input.chatId, userId: { not: input.senderId }, leftAt: null },
    select: { userId: true },
  });

  return prisma.$transaction(async (tx) => {
    const message = await tx.message.create({
      data: {
        chatId: input.chatId,
        senderId: input.senderId,
        type,
        content: input.content ?? null,
        replyToId: input.replyToId ?? null,
        attachments: input.attachments?.length
          ? {
              create: input.attachments.map((a) => ({
                type: a.type,
                url: a.url,
                key: a.key,
                filename: a.filename ?? null,
                mimeType: a.mimeType,
                size: a.size,
                width: a.width ?? null,
                height: a.height ?? null,
                duration: a.duration ?? null,
                thumbnailUrl: a.thumbnailUrl ?? null,
                blurhash: a.blurhash ?? null,
              })),
            }
          : undefined,
        statuses: {
          create: recipients.map((r) => ({
            userId: r.userId,
            status: DeliveryStatus.DELIVERED,
            deliveredAt: new Date(),
          })),
        },
      },
      include: messageInclude,
    });

    await tx.chat.update({
      where: { id: input.chatId },
      data: {
        lastMessageId: message.id,
        lastMessageAt: message.createdAt,
        lastMessagePreview: previewForMessage(message.type, message.content),
      },
    });

    if (recipients.length > 0) {
      await tx.chatMember.updateMany({
        where: { chatId: input.chatId, userId: { in: recipients.map((r) => r.userId) } },
        data: { unreadCount: { increment: 1 } },
      });
    }

    return message;
  }, interactiveTxOptions);
}

/** Reset a member's unread counter and flip their delivery rows to READ. */
export async function markChatRead(
  prisma: PrismaClient,
  params: { chatId: string; userId: string; lastMessageId: string },
): Promise<void> {
  const { chatId, userId, lastMessageId } = params;

  const cutoff = await prisma.message.findUnique({
    where: { id: lastMessageId },
    select: { createdAt: true },
  });

  await prisma.chatMember.update({
    where: { chatId_userId: { chatId, userId } },
    data: { unreadCount: 0, lastReadAt: new Date(), lastReadMsgId: lastMessageId },
  });

  if (!cutoff) return;

  const messages = await prisma.message.findMany({
    where: { chatId, createdAt: { lte: cutoff.createdAt } },
    select: { id: true },
  });

  if (messages.length === 0) return;

  await prisma.messageStatus.updateMany({
    where: {
      userId,
      messageId: { in: messages.map((m) => m.id) },
      status: { not: DeliveryStatus.READ },
    },
    data: { status: DeliveryStatus.READ, readAt: new Date() },
  });
}
