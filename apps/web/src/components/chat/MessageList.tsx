"use client";

import type { WireAttachment, WireMessage } from "@letschat/types";
import { useVirtualizer } from "@tanstack/react-virtual";
import { AnimatePresence } from "framer-motion";
import { MessageSquare } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { EmptyState } from "@/components/common/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { PREFETCH_OLDER_THRESHOLD_PX } from "@/lib/constants";
import { estimateRowHeight, groupMessages } from "@/lib/message-grouping";
import { useScrollToBottom } from "@/hooks/useScrollToBottom";
import { DateSeparator, UnreadDivider } from "./DateSeparator";
import { MessageBubble } from "./MessageBubble";
import { ScrollToBottomButton } from "./ScrollToBottomButton";
import { TypingIndicator } from "./TypingIndicator";

interface MessageListProps {
  messages: WireMessage[];
  currentUserId: string;
  isGroup: boolean;
  isLoading: boolean;
  hasOlder: boolean;
  isFetchingOlder: boolean;
  fetchOlder: () => void;
  typingNames: string[];
  onReply: (message: WireMessage) => void;
  onReact: (messageId: string, emoji: string, add: boolean) => void;
  onDelete: (messageId: string, forEveryone: boolean) => void;
  onEdit: (messageId: string, content: string) => void;
  onOpenMedia: (attachment: WireAttachment) => void;
}

export function MessageList({
  messages,
  currentUserId,
  isGroup,
  isLoading,
  hasOlder,
  isFetchingOlder,
  fetchOlder,
  typingNames,
  onReply,
  onReact,
  onDelete,
  onEdit,
  onOpenMedia,
}: MessageListProps) {
  const parentRef = useRef<HTMLDivElement>(null);
  const { isAtBottom, onScroll, scrollToBottom } = useScrollToBottom(parentRef);

  const rows = useMemo(() => groupMessages(messages, { currentUserId }), [messages, currentUserId]);

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: (index) => estimateRowHeight(rows[index]!),
    overscan: 10,
    getItemKey: (index) => {
      const row = rows[index]!;
      return row.kind === "message" ? (row.message.tempId ?? row.message.id) : row.id;
    },
  });

  // Preserve scroll position when older pages are prepended.
  const prevScroll = useRef<{ height: number; top: number } | null>(null);
  const handleScroll = useCallback(() => {
    onScroll();
    const el = parentRef.current;
    if (el && el.scrollTop < PREFETCH_OLDER_THRESHOLD_PX && hasOlder && !isFetchingOlder) {
      prevScroll.current = { height: el.scrollHeight, top: el.scrollTop };
      fetchOlder();
    }
  }, [onScroll, hasOlder, isFetchingOlder, fetchOlder]);

  useLayoutEffect(() => {
    const el = parentRef.current;
    if (el && prevScroll.current) {
      const delta = el.scrollHeight - prevScroll.current.height;
      if (delta > 0) el.scrollTop = prevScroll.current.top + delta;
      prevScroll.current = null;
    }
  }, [messages.length]);

  // Stick to bottom when new messages arrive and the user is already there.
  const lastCount = useRef(0);
  useEffect(() => {
    if (messages.length > lastCount.current && isAtBottom && rows.length > 0) {
      virtualizer.scrollToIndex(rows.length - 1, { align: "end" });
    }
    lastCount.current = messages.length;
  }, [messages.length, isAtBottom, rows.length, virtualizer]);

  // Land at the newest message after the first load.
  const didInitialScroll = useRef(false);
  useEffect(() => {
    if (!isLoading && !didInitialScroll.current && rows.length > 0) {
      didInitialScroll.current = true;
      requestAnimationFrame(() => virtualizer.scrollToIndex(rows.length - 1, { align: "end" }));
    }
  }, [isLoading, rows.length, virtualizer]);

  if (isLoading) {
    return (
      <div className="flex-1 space-y-3 overflow-hidden p-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className={i % 2 ? "ml-auto h-12 w-1/2" : "h-12 w-2/5"} />
        ))}
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <EmptyState
          icon={MessageSquare}
          title="No messages yet"
          description="Send a message to start the conversation."
        />
      </div>
    );
  }

  return (
    <div className="relative flex-1 overflow-hidden">
      <div ref={parentRef} onScroll={handleScroll} className="h-full overflow-y-auto">
        {isFetchingOlder ? (
          <div className="absolute inset-x-0 top-0 z-10 flex justify-center py-2">
            <span className="bg-background/90 rounded-full p-1.5 shadow">
              <Spinner />
            </span>
          </div>
        ) : null}

        <div style={{ height: virtualizer.getTotalSize(), position: "relative", width: "100%" }}>
          {virtualizer.getVirtualItems().map((virtualRow) => {
            const row = rows[virtualRow.index]!;
            return (
              <div
                key={virtualRow.key}
                data-index={virtualRow.index}
                ref={virtualizer.measureElement}
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "100%",
                  transform: `translateY(${virtualRow.start}px)`,
                }}
              >
                {row.kind === "date" ? (
                  <DateSeparator date={row.date} />
                ) : row.kind === "unread" ? (
                  <UnreadDivider count={row.count} />
                ) : (
                  <MessageBubble
                    message={row.message}
                    isOwn={row.message.senderId === currentUserId}
                    isGroup={isGroup}
                    showAvatar={row.showAvatar}
                    isFirstInGroup={row.isFirstInGroup}
                    currentUserId={currentUserId}
                    onReply={onReply}
                    onReact={onReact}
                    onDelete={onDelete}
                    onEdit={onEdit}
                    onOpenMedia={onOpenMedia}
                  />
                )}
              </div>
            );
          })}
        </div>

        {typingNames.length > 0 ? <TypingIndicator names={typingNames} /> : null}
      </div>

      <AnimatePresence>
        {!isAtBottom ? <ScrollToBottomButton onClick={() => scrollToBottom("smooth")} /> : null}
      </AnimatePresence>
    </div>
  );
}
