import type { MessageDeliveryState, WireAttachment, WireMessage } from "@letschat/types";
import type { Prisma } from "@prisma/client";

/**
 * Canonical Prisma include for hydrating a fully-formed {@link WireMessage}.
 * Shared by tRPC (apps/web) and the Socket.io server (apps/ws-server) so both
 * tiers emit byte-identical message payloads.
 */
export const messageInclude = {
  sender: { select: { id: true, name: true, username: true, avatarUrl: true } },
  attachments: true,
  reactions: { select: { emoji: true, userId: true } },
  statuses: { select: { userId: true, status: true } },
  replyTo: {
    select: {
      id: true,
      senderId: true,
      content: true,
      type: true,
      sender: { select: { name: true } },
    },
  },
} satisfies Prisma.MessageInclude;

export type MessageWithRelations = Prisma.MessageGetPayload<{ include: typeof messageInclude }>;

type StatusRow = { status: MessageWithRelations["statuses"][number]["status"] };

/**
 * Collapse per-recipient delivery rows into a single state for the sender's UI.
 * "delivered"/"read" require ALL recipients to have reached that state (group
 * fan-out semantics from the blueprint).
 */
export function aggregateDeliveryState(statuses: StatusRow[]): MessageDeliveryState {
  if (statuses.length === 0) return "sent";
  if (statuses.every((s) => s.status === "READ")) return "read";
  if (statuses.every((s) => s.status === "DELIVERED" || s.status === "READ")) return "delivered";
  return "sent";
}

function toWireAttachment(attachment: MessageWithRelations["attachments"][number]): WireAttachment {
  return {
    id: attachment.id,
    type: attachment.type,
    url: attachment.url,
    key: attachment.key,
    filename: attachment.filename,
    mimeType: attachment.mimeType,
    size: attachment.size,
    width: attachment.width,
    height: attachment.height,
    duration: attachment.duration,
    thumbnailUrl: attachment.thumbnailUrl,
    blurhash: attachment.blurhash,
  };
}

/** Serialize a Prisma message (with relations) into the wire DTO. */
export function toWireMessage(
  message: MessageWithRelations,
  options: { currentUserId?: string; tempId?: string } = {},
): WireMessage {
  const { currentUserId, tempId } = options;
  const isMine = Boolean(currentUserId) && currentUserId === message.senderId;
  const deleted = message.deletedForAll;

  return {
    id: message.id,
    tempId,
    chatId: message.chatId,
    senderId: message.senderId,
    sender: message.sender
      ? {
          id: message.sender.id,
          name: message.sender.name,
          username: message.sender.username,
          avatarUrl: message.sender.avatarUrl,
        }
      : undefined,
    type: message.type,
    content: deleted ? null : message.content,
    replyToId: message.replyToId,
    replyTo: message.replyTo
      ? {
          id: message.replyTo.id,
          senderId: message.replyTo.senderId,
          senderName: message.replyTo.sender?.name ?? "",
          content: message.replyTo.content,
          type: message.replyTo.type,
        }
      : null,
    forwardedFromId: message.forwardedFromId,
    isEdited: message.isEdited,
    editedAt: message.editedAt?.toISOString() ?? null,
    deletedAt: message.deletedAt?.toISOString() ?? null,
    deletedForAll: deleted,
    isSystem: message.isSystem,
    systemAction: message.systemAction,
    createdAt: message.createdAt.toISOString(),
    attachments: deleted ? [] : message.attachments.map(toWireAttachment),
    reactions: message.reactions.map((r) => ({ emoji: r.emoji, userId: r.userId })),
    deliveryState: isMine ? aggregateDeliveryState(message.statuses) : undefined,
  };
}
