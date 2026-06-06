import { env } from "../env";
import { logger } from "../logger";
import type { AppServer } from "../types";

/**
 * Optionally wire the Socket.io Redis adapter for horizontal scaling. When
 * REDIS_URL is unset the server runs single-node with the default in-memory
 * adapter. Imports are dynamic so Redis is only loaded when configured.
 */
export async function setupAdapter(io: AppServer): Promise<void> {
  if (!env.REDIS_URL) {
    logger.warn("REDIS_URL not set — running single-node (in-memory adapter).");
    return;
  }

  const [{ createAdapter }, { Redis }] = await Promise.all([
    import("@socket.io/redis-adapter"),
    import("ioredis"),
  ]);

  const pubClient = new Redis(env.REDIS_URL, { lazyConnect: false, maxRetriesPerRequest: null });
  const subClient = pubClient.duplicate();

  pubClient.on("error", (err) => logger.error({ err }, "redis pub error"));
  subClient.on("error", (err) => logger.error({ err }, "redis sub error"));

  io.adapter(createAdapter(pubClient, subClient));
  logger.info("Socket.io Redis adapter enabled.");
}
