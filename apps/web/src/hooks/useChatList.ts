"use client";

import { trpc } from "@/lib/trpc/client";

/** Sidebar chat list. Realtime updates arrive via {@link SocketProvider} invalidations. */
export function useChatList() {
  return trpc.chats.list.useQuery(undefined, {
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  });
}

export type ChatListItem = NonNullable<ReturnType<typeof useChatList>["data"]>[number];
