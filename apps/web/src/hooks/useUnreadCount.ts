"use client";

import { useMemo } from "react";
import { useChatList } from "./useChatList";

/** Total unread messages across all chats (drives the document title badge). */
export function useUnreadCount(): number {
  const { data } = useChatList();
  return useMemo(
    () => (data ?? []).reduce((total, chat) => total + (chat.unreadCount ?? 0), 0),
    [data],
  );
}
