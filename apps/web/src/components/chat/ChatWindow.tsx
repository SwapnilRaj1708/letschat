"use client";

import type { WireAttachment, WireMessage, WireReplyPreview } from "@letschat/types";
import { useEffect, useMemo, useRef, useState } from "react";
import { Composer } from "@/components/composer/Composer";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useMessages } from "@/hooks/useMessages";
import { usePresence } from "@/hooks/usePresence";
import { useSocket } from "@/hooks/useSocket";
import { MESSAGES_PAGE_SIZE } from "@/lib/constants";
import { applyDeletionInCache, toggleReactionInCache } from "@/lib/query-utils";
import { trpc } from "@/lib/trpc/client";
import { formatLastSeen } from "@/lib/utils";
import { useTypingStore } from "@/stores/typingStore";
import { useUIStore } from "@/stores/uiStore";
import { ChatHeader } from "./ChatHeader";
import { MessageList } from "./MessageList";

const EMPTY: string[] = [];

export function ChatWindow({ chatId }: { chatId: string }) {
  const user = useCurrentUser();
  const currentUserId = user?.id ?? "";
  const socket = useSocket();
  const utils = trpc.useUtils();
  const closeChatMobile = useUIStore((s) => s.closeChatMobile);
  const openMediaPreview = useUIStore((s) => s.openMediaPreview);

  const chatQuery = trpc.chats.byId.useQuery({ chatId });
  const { messages, isLoading, hasOlder, isFetchingOlder, fetchOlder } = useMessages(chatId);
  const [replyTo, setReplyTo] = useState<WireReplyPreview | null>(null);

  const input = useMemo(() => ({ chatId, limit: MESSAGES_PAGE_SIZE }), [chatId]);
  const reactMutation = trpc.messages.addReaction.useMutation();
  const unreactMutation = trpc.messages.removeReaction.useMutation();
  const deleteMutation = trpc.messages.delete.useMutation();
  const editMutation = trpc.messages.edit.useMutation();
  const markReadMutation = trpc.chats.markRead.useMutation();

  const chat = chatQuery.data;
  const isGroup = chat?.type === "GROUP";
  const otherUserId = chat?.otherUser?.id ?? null;
  const livePresence = usePresence(otherUserId);

  const memberNames = useMemo(() => {
    const map = new Map<string, string>();
    chat?.members.forEach((member) => map.set(member.userId, member.user.name));
    return map;
  }, [chat]);

  const typingIds = useTypingStore((s) => s.typingByChat[chatId] ?? EMPTY);
  const typingNames = typingIds
    .filter((id) => id !== currentUserId)
    .map((id) => memberNames.get(id) ?? "Someone");

  // Mark the newest inbound message as read (socket-first, HTTP fallback).
  const lastMarkedId = useRef<string | null>(null);
  useEffect(() => {
    const last = messages[messages.length - 1];
    if (!last || last.id === lastMarkedId.current) return;
    lastMarkedId.current = last.id;
    if (last.senderId === currentUserId) return;
    if (socket?.connected) socket.emit("mark_read", { chatId, lastMessageId: last.id });
    else markReadMutation.mutate({ chatId, lastMessageId: last.id });
    void utils.chats.list.invalidate();
  }, [messages, currentUserId, chatId, socket, markReadMutation, utils]);

  const handleReact = (messageId: string, emoji: string, add: boolean) => {
    utils.messages.list.setInfiniteData(input, (old) =>
      toggleReactionInCache(old, { messageId, emoji, userId: currentUserId, add }),
    );
    if (socket?.connected) {
      socket.emit(add ? "add_reaction" : "remove_reaction", { messageId, chatId, emoji });
    } else if (add) {
      reactMutation.mutate({ chatId, messageId, emoji });
    } else {
      unreactMutation.mutate({ chatId, messageId, emoji });
    }
  };

  const handleDelete = (messageId: string, forEveryone: boolean) => {
    utils.messages.list.setInfiniteData(input, (old) =>
      applyDeletionInCache(old, { messageId, deletedForAll: forEveryone }),
    );
    if (socket?.connected) socket.emit("delete_message", { messageId, chatId, forEveryone });
    else deleteMutation.mutate({ chatId, messageId, forEveryone });
  };

  const handleEdit = (messageId: string, content: string) => {
    editMutation.mutate(
      { chatId, messageId, content },
      {
        onSuccess: (updated: WireMessage) => {
          utils.messages.list.setInfiniteData(input, (old) =>
            old
              ? {
                  ...old,
                  pages: old.pages.map((page) => ({
                    ...page,
                    items: page.items.map((m) => (m.id === updated.id ? updated : m)),
                  })),
                }
              : old,
          );
        },
      },
    );
  };

  const handleReply = (message: WireMessage) =>
    setReplyTo({
      id: message.id,
      senderId: message.senderId,
      senderName: message.sender?.name ?? "You",
      content: message.content,
      type: message.type,
    });

  const handleOpenMedia = (attachment: WireAttachment) =>
    openMediaPreview({
      url: attachment.url,
      type: attachment.type === "VIDEO" ? "VIDEO" : "IMAGE",
      caption: attachment.filename,
    });

  const subtitle =
    typingNames.length > 0
      ? typingNames.length === 1
        ? `${typingNames[0]} is typing…`
        : "several people are typing…"
      : isGroup
        ? `${chat?.members.length ?? 0} members`
        : formatLastSeen(
            livePresence?.lastSeenAt ?? chat?.otherUser?.lastSeenAt,
            livePresence ? livePresence.status === "online" : (chat?.otherUser?.isOnline ?? false),
          );

  const isOnline = livePresence
    ? livePresence.status === "online"
    : (chat?.otherUser?.isOnline ?? false);

  return (
    <div className="bg-muted/20 flex h-full flex-col">
      <ChatHeader
        name={chat?.name ?? "Loading…"}
        avatarUrl={chat?.avatarUrl}
        subtitle={subtitle}
        isOnline={isOnline}
        showPresence={!isGroup && Boolean(otherUserId)}
        onBack={closeChatMobile}
      />
      <MessageList
        messages={messages}
        currentUserId={currentUserId}
        isGroup={Boolean(isGroup)}
        isLoading={isLoading}
        hasOlder={hasOlder}
        isFetchingOlder={isFetchingOlder}
        fetchOlder={fetchOlder}
        typingNames={typingNames}
        onReply={handleReply}
        onReact={handleReact}
        onDelete={handleDelete}
        onEdit={handleEdit}
        onOpenMedia={handleOpenMedia}
      />
      <Composer chatId={chatId} replyTo={replyTo} onClearReply={() => setReplyTo(null)} />
    </div>
  );
}
