import { verifySocketToken } from "../auth/verifyToken";
import { logger } from "../logger";
import type { AppSocket } from "../types";

/**
 * Socket.io handshake middleware. Reads the JWT from `handshake.auth.token`,
 * verifies it, and stamps the resolved user id onto `socket.data`.
 */
export function createAuthMiddleware() {
  return async (socket: AppSocket, next: (err?: Error) => void) => {
    try {
      const token = socket.handshake.auth?.token as string | undefined;
      if (!token) {
        next(new Error("Unauthorized: missing token"));
        return;
      }
      socket.data.userId = await verifySocketToken(token);
      next();
    } catch (error) {
      logger.warn({ err: error instanceof Error ? error.message : error }, "socket auth rejected");
      next(new Error("Unauthorized: invalid token"));
    }
  };
}
