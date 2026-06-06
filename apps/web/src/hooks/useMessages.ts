"use client";

import type { WireMessage } from "@letschat/types";
import { useEffect, useMemo } from "react";
import { useInfiniteMessages } from "./useInfiniteMessages";
import { useSocket } from "./useSocket";

/**
 * High-level message feed for a chat: fetches paginated history, joins the
 * Socket.io room (re-joining on reconnect), and returns messages in ascending
 * (oldest-first) order ready for rendering.
 */
export function useMessages(chatId: string | null) {
  const query = useInfiniteMessages(chatId);
  const socket = useSocket();

  useEffect(() => {
    if (!socket || !chatId) return;
    const join = () => socket.emit("join_chat", chatId);
    join();
    socket.on("connect", join);
    return () => {
      socket.emit("leave_chat", chatId);
      socket.off("connect", join);
    };
  }, [socket, chatId]);

  const messages = useMemo<WireMessage[]>(() => {
    const flat = (query.data?.pages ?? []).flatMap((page) => page.items);
    return flat.reverse();
  }, [query.data]);

  return {
    messages,
    isLoading: query.isLoading,
    isError: query.isError,
    hasOlder: query.hasNextPage,
    isFetchingOlder: query.isFetchingNextPage,
    fetchOlder: query.fetchNextPage,
    refetch: query.refetch,
  };
}
