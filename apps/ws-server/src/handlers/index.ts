import { rooms } from "@letschat/types";
import type { PresenceService } from "../lib/presence";
import { logger } from "../logger";
import type { AppServer, AppSocket } from "../types";
import { registerMessageHandlers } from "./message";
import { registerReadHandlers } from "./read";
import { registerRoomHandlers } from "./room";
import { registerSyncHandlers } from "./sync";
import { registerTypingHandlers } from "./typing";

export interface HandlerDeps {
  presence: PresenceService;
}

/** Wire all event handlers for a freshly authenticated socket connection. */
export function registerHandlers(io: AppServer, socket: AppSocket, deps: HandlerDeps): void {
  const userId = socket.data.userId;

  // Personal room enables direct-to-user fan-out (e.g. presence, future calls).
  void socket.join(rooms.user(userId));
  void deps.presence.userConnected(io, userId);
  logger.info({ userId, sid: socket.id }, "socket connected");

  registerRoomHandlers(socket);
  registerMessageHandlers(io, socket);
  registerTypingHandlers(socket);
  registerReadHandlers(socket);
  registerSyncHandlers(socket);

  socket.on("heartbeat", () => {
    // Liveness signal from the client; presence TTLs could be refreshed here.
  });

  socket.on("disconnect", (reason) => {
    void deps.presence.userDisconnected(io, userId);
    logger.info({ userId, sid: socket.id, reason }, "socket disconnected");
  });
}
