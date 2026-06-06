"use client";

import { BellOff, Pin } from "lucide-react";
import { UserAvatar } from "@/components/common/UserAvatar";
import type { ChatListItem as ChatListItemData } from "@/hooks/useChatList";
import { cn, formatChatListTime } from "@/lib/utils";

interface ChatListItemProps {
  chat: ChatListItemData;
  active: boolean;
  onClick: () => void;
}

export function ChatListItem({ chat, active, onClick }: ChatListItemProps) {
  const hasUnread = chat.unreadCount > 0;
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "hover:bg-accent flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors",
        active && "bg-accent",
      )}
    >
      <UserAvatar
        name={chat.name}
        src={chat.avatarUrl}
        online={chat.isOnline}
        showPresence={chat.type === "DIRECT"}
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate font-medium">{chat.name}</span>
          <span
            className={cn(
              "shrink-0 text-xs",
              hasUnread ? "font-medium text-emerald-500" : "text-muted-foreground",
            )}
          >
            {formatChatListTime(chat.lastMessageAt)}
          </span>
        </div>
        <div className="mt-0.5 flex items-center justify-between gap-2">
          <span className="text-muted-foreground truncate text-sm">
            {chat.lastMessagePreview ?? "No messages yet"}
          </span>
          <span className="flex shrink-0 items-center gap-1">
            {chat.isPinned ? <Pin className="text-muted-foreground size-3.5" /> : null}
            {chat.isMuted ? <BellOff className="text-muted-foreground size-3.5" /> : null}
            {hasUnread ? (
              <span className="flex min-w-5 items-center justify-center rounded-full bg-emerald-500 px-1.5 text-xs font-semibold text-white">
                {chat.unreadCount > 99 ? "99+" : chat.unreadCount}
              </span>
            ) : null}
          </span>
        </div>
      </div>
    </button>
  );
}
