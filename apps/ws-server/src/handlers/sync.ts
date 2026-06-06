import { messageInclude, prisma, toWireMessage } from "@letschat/db";
import { isActiveMember } from "../lib/membership";
import { logger } from "../logger";
import type { AppSocket } from "../types";

const MAX_SYNC = 100;

/**
 * Reconnection catch-up: returns messages newer than `afterId` so the client
 * can fill the gap it missed while disconnected.
 */
export function registerSyncHandlers(socket: AppSocket): void {
  const userId = socket.data.userId;

  socket.on("sync_messages", async ({ chatId, afterId }, ack) => {
    try {
      if (!(await isActiveMember(chatId, userId))) {
        ack({ success: false, error: "You are not a member of this chat." });
        return;
      }

      const anchor = afterId
        ? await prisma.message.findUnique({ where: { id: afterId }, select: { createdAt: true } })
        : null;

      const messages = await prisma.message.findMany({
        where: { chatId, ...(anchor ? { createdAt: { gt: anchor.createdAt } } : {}) },
        orderBy: { createdAt: "asc" },
        take: MAX_SYNC,
        include: messageInclude,
      });

      ack({
        success: true,
        data: messages.map((m) => toWireMessage(m, { currentUserId: userId })),
      });
    } catch (error) {
      logger.error({ err: error, chatId, userId }, "sync_messages failed");
      ack({ success: false, error: "Failed to sync messages." });
    }
  });
}
