import type { PresenceStatus } from "@letschat/types";
import { create } from "zustand";

export interface UserPresence {
  status: PresenceStatus;
  lastSeenAt: string | null;
}

interface PresenceState {
  presenceByUser: Record<string, UserPresence>;
  setPresence: (userId: string, presence: UserPresence) => void;
  getPresence: (userId: string) => UserPresence | undefined;
}

export const usePresenceStore = create<PresenceState>((set, get) => ({
  presenceByUser: {},
  setPresence: (userId, presence) =>
    set((state) => ({
      presenceByUser: { ...state.presenceByUser, [userId]: presence },
    })),
  getPresence: (userId) => get().presenceByUser[userId],
}));
