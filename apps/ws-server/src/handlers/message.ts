import { createChatMessage, prisma, toWireMessage } from "@letschat/db";
import { rooms } from "@letschat/types";
import { logger } from "../logger";
import { isActiveMember } from "../lib/membership";
import type { AppServer, AppSocket } from "../types";

export function registerMessageHandlers(io: AppServer, socket: AppSocket): void {
  const userId = socket.data.userId;

  socket.on("send_message", async (payload, ack) => {
    try {
      if (!(await isActiveMember(payload.chatId, userId))) {
        ack({ success: false, error: "You are not a member of this chat." });
        return;
      }

      const message = await createChatMessage(prisma, {
        chatId: payload.chatId,
        senderId: userId,
        type: payload.type,
        content: payload.content ?? null,
        replyToId: payload.replyToId ?? null,
        attachments: payload.attachments?.map((a) => ({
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
      });

      const room = rooms.chat(payload.chatId);
      // Reconcile the sender's optimistic message (echo tempId + delivery state).
      ack({
        success: true,
        data: toWireMessage(message, { currentUserId: userId, tempId: payload.tempId }),
      });
      // Fan out to everyone else in the room (their own delivery state is N/A).
      socket.to(room).emit("new_message", toWireMessage(message));

      // If anyone else is currently in the room, the message is delivered.
      const others = await io.in(room).fetchSockets();
      if (others.some((s) => s.data.userId !== userId)) {
        socket.emit("message_status_update", {
          chatId: payload.chatId,
          lastMessageId: message.id,
          userId,
          status: "DELIVERED",
        });
      }
    } catch (error) {
      logger.error({ err: error, userId }, "send_message failed");
      ack({ success: false, error: "Failed to send message." });
    }
  });

  socket.on("add_reaction", async ({ messageId, chatId, emoji }) => {
    try {
      await prisma.reaction.upsert({
        where: { messageId_userId_emoji: { messageId, userId, emoji } },
        create: { messageId, userId, emoji },
        update: {},
      });
      io.to(rooms.chat(chatId)).emit("reaction_added", { messageId, chatId, emoji, userId });
    } catch (error) {
      logger.error({ err: error, messageId }, "add_reaction failed");
    }
  });

  socket.on("remove_reaction", async ({ messageId, chatId, emoji }) => {
    try {
      await prisma.reaction.deleteMany({ where: { messageId, userId, emoji } });
      io.to(rooms.chat(chatId)).emit("reaction_removed", { messageId, chatId, emoji, userId });
    } catch (error) {
      logger.error({ err: error, messageId }, "remove_reaction failed");
    }
  });

  socket.on("delete_message", async ({ messageId, chatId, forEveryone }) => {
    try {
      const message = await prisma.message.findUnique({
        where: { id: messageId },
        select: { senderId: true, chatId: true },
      });
      if (!message || message.chatId !== chatId) return;
      if (forEveryone && message.senderId !== userId) return;

      await prisma.message.update({
        where: { id: messageId },
        data: forEveryone
          ? { deletedForAll: true, deletedAt: new Date(), content: null }
          : { deletedAt: new Date() },
      });

      if (forEveryone) {
        io.to(rooms.chat(chatId)).emit("message_deleted", {
          messageId,
          chatId,
          deletedForAll: true,
        });
      }
    } catch (error) {
      logger.error({ err: error, messageId }, "delete_message failed");
    }
  });
}
