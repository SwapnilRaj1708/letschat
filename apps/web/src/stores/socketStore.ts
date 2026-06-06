import { create } from "zustand";

export type ConnectionStatus = "idle" | "connecting" | "connected" | "disconnected" | "error";

interface SocketState {
  status: ConnectionStatus;
  lastConnectedAt: number | null;
  setStatus: (status: ConnectionStatus) => void;
}

export const useSocketStore = create<SocketState>((set) => ({
  status: "idle",
  lastConnectedAt: null,
  setStatus: (status) =>
    set((state) => ({
      status,
      lastConnectedAt: status === "connected" ? Date.now() : state.lastConnectedAt,
    })),
}));

/** Convenience selector. */
export const selectIsConnected = (state: SocketState): boolean => state.status === "connected";
