import type { ClientToServerEvents, ServerToClientEvents } from "@letschat/types";
import { io, type Socket } from "socket.io-client";
import { env } from "@/lib/env";

export type AppSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

let socket: AppSocket | null = null;

/**
 * Lazily create (or refresh) the singleton Socket.io connection.
 *
 * Socket.io owns reconnection; we just keep the auth token fresh so a
 * reconnect after token rotation still authenticates.
 */
export function getSocket(token: string): AppSocket {
  if (socket) {
    socket.auth = { token };
    if (!socket.connected) socket.connect();
    return socket;
  }

  socket = io(env.NEXT_PUBLIC_SOCKET_URL, {
    autoConnect: false,
    transports: ["websocket"],
    auth: { token },
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 500,
    reconnectionDelayMax: 5_000,
    timeout: 10_000,
  });

  socket.connect();
  return socket;
}

export function getExistingSocket(): AppSocket | null {
  return socket;
}

export function disconnectSocket(): void {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
}
