import { logger } from "../logger";
import type { AppSocket } from "../types";

interface RateLimitOptions {
  /** Max events allowed per window. */
  points: number;
  /** Window length in milliseconds. */
  durationMs: number;
}

/**
 * Per-connection sliding-window event limiter. Attaches a `socket.use` packet
 * interceptor on connect. (Single-node in-memory — a multi-node deployment
 * would back this with Redis, mirroring the tRPC limiter in apps/web.)
 */
export function createRateLimiter(
  { points, durationMs }: RateLimitOptions = {
    points: 40,
    durationMs: 10_000,
  },
) {
  return (socket: AppSocket, next: (err?: Error) => void) => {
    let count = 0;
    let windowStart = Date.now();

    socket.use((_packet, nextEvent) => {
      const now = Date.now();
      if (now - windowStart > durationMs) {
        windowStart = now;
        count = 0;
      }
      count += 1;
      if (count > points) {
        logger.warn({ userId: socket.data.userId }, "socket rate limit exceeded");
        nextEvent(new Error("Rate limit exceeded"));
        return;
      }
      nextEvent();
    });

    next();
  };
}
