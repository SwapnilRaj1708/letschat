import { prisma } from "@letschat/db";
import { logger } from "../logger";
import type { AppServer } from "../types";

/**
 * Tracks per-user socket counts (multi-tab aware) and broadcasts presence
 * transitions. Only the first connection flips a user online and only the last
 * disconnect flips them offline, persisting `lastSeenAt`.
 *
 * Note: counts are node-local. A multi-node deployment would track these in
 * Redis; the Redis adapter still fans the broadcasts out across nodes.
 */
export class PresenceService {
  private readonly connectionsByUser = new Map<string, number>();

  async userConnected(io: AppServer, userId: string): Promise<void> {
    const previous = this.connectionsByUser.get(userId) ?? 0;
    this.connectionsByUser.set(userId, previous + 1);
    if (previous > 0) return;

    try {
      await prisma.user.update({
        where: { id: userId },
        data: { isOnline: true, lastSeenAt: new Date() },
      });
    } catch (error) {
      logger.error({ err: error, userId }, "failed to mark user online");
    }
    io.emit("presence_update", {
      userId,
      status: "online",
      lastSeenAt: new Date().toISOString(),
    });
  }

  async userDisconnected(io: AppServer, userId: string): Promise<void> {
    const previous = this.connectionsByUser.get(userId) ?? 1;
    const next = Math.max(0, previous - 1);
    if (next > 0) {
      this.connectionsByUser.set(userId, next);
      return;
    }

    this.connectionsByUser.delete(userId);
    const lastSeenAt = new Date();
    try {
      await prisma.user.update({
        where: { id: userId },
        data: { isOnline: false, lastSeenAt },
      });
    } catch (error) {
      logger.error({ err: error, userId }, "failed to mark user offline");
    }
    io.emit("presence_update", {
      userId,
      status: "offline",
      lastSeenAt: lastSeenAt.toISOString(),
    });
  }
}
