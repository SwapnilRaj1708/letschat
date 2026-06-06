"use client";

import { useContext } from "react";
import { SocketContext } from "@/components/providers/SocketProvider";
import type { AppSocket } from "@/lib/socket/socket-client";

/** Access the live Socket.io client (null until the connection is established). */
export function useSocket(): AppSocket | null {
  return useContext(SocketContext).socket;
}
