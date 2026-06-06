"use client";

import { usePresenceStore, type UserPresence } from "@/stores/presenceStore";

/** Live presence for a user, kept up to date by {@link SocketProvider}. */
export function usePresence(userId: string | null | undefined): UserPresence | undefined {
  return usePresenceStore((s) => (userId ? s.presenceByUser[userId] : undefined));
}
