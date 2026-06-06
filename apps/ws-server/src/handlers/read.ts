import { markChatRead, prisma } from "@letschat/db";
import { rooms } from "@letschat/types";
import { logger } from "../logger";
import type { AppSocket } from "../types";

export function registerReadHandlers(socket: AppSocket): void {
  const userId = socket.data.userId;

  socket.on("mark_read", async ({ chatId, lastMessageId }) => {
    try {
      await markChatRead(prisma, { chatId, userId, lastMessageId });
      // Tell the other members (the senders) their messages were read.
      socket
        .to(rooms.chat(chatId))
        .emit("message_status_update", { chatId, lastMessageId, userId, status: "READ" });
      socket
        .to(rooms.chat(chatId))
        .emit("chat_read", { chatId, userId, lastReadMessageId: lastMessageId });
    } catch (error) {
      logger.error({ err: error, chatId, userId }, "mark_read failed");
    }
  });
}
