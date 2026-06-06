"use client";

import type { WireAttachment, WireMessage } from "@letschat/types";
import { Check, Copy, MoreVertical, Pencil, Reply, SmilePlus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { MessageStatusTicks } from "@/components/common/MessageStatusTicks";
import { UserAvatar } from "@/components/common/UserAvatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { cn, formatMessageTime } from "@/lib/utils";
import { MessageAttachments } from "./MessageAttachments";
import { MessageContent } from "./MessageContent";
import { MessageReactions } from "./MessageReactions";

const QUICK_REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];

export interface MessageBubbleProps {
  message: WireMessage;
  isOwn: boolean;
  isGroup: boolean;
  showAvatar: boolean;
  isFirstInGroup: boolean;
  currentUserId: string;
  onReply: (message: WireMessage) => void;
  onReact: (messageId: string, emoji: string, add: boolean) => void;
  onDelete: (messageId: string, forEveryone: boolean) => void;
  onEdit: (messageId: string, content: string) => void;
  onOpenMedia: (attachment: WireAttachment) => void;
}

export function MessageBubble({
  message,
  isOwn,
  isGroup,
  showAvatar,
  isFirstInGroup,
  currentUserId,
  onReply,
  onReact,
  onDelete,
  onEdit,
  onOpenMedia,
}: MessageBubbleProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(message.content ?? "");

  const isDeleted = message.deletedForAll || Boolean(message.deletedAt);
  const canEdit = isOwn && message.type === "TEXT" && !isDeleted;
  const showName = isGroup && !isOwn && isFirstInGroup;

  const submitEdit = () => {
    const trimmed = draft.trim();
    if (trimmed && trimmed !== message.content) onEdit(message.id, trimmed);
    setIsEditing(false);
  };

  return (
    <div
      className={cn(
        "group flex w-full items-end gap-2 px-4 py-0.5",
        isOwn ? "justify-end" : "justify-start",
      )}
    >
      {!isOwn && isGroup ? (
        <div className="w-8 shrink-0 self-end">
          {showAvatar ? (
            <UserAvatar
              name={message.sender?.name ?? "User"}
              src={message.sender?.avatarUrl}
              size="sm"
            />
          ) : null}
        </div>
      ) : null}

      <div
        className={cn(
          "relative max-w-[75%] rounded-2xl px-3 py-2 text-sm shadow-sm sm:max-w-[65%]",
          isOwn ? "rounded-br-md bg-emerald-600 text-white" : "bg-card rounded-bl-md border",
        )}
      >
        {showName ? (
          <p className="text-primary mb-0.5 text-xs font-semibold">{message.sender?.name}</p>
        ) : null}

        {message.replyTo ? (
          <div
            className={cn(
              "border-primary/60 mb-1 border-l-2 pl-2 text-xs",
              isOwn ? "bg-black/10" : "bg-muted/60",
              "rounded py-1",
            )}
          >
            <span className="text-primary block font-medium">{message.replyTo.senderName}</span>
            <span className="line-clamp-2 opacity-80">
              {message.replyTo.content ?? "Attachment"}
            </span>
          </div>
        ) : null}

        {isDeleted ? (
          <p className="italic opacity-70">This message was deleted</p>
        ) : isEditing ? (
          <div className="flex flex-col gap-2">
            <Textarea
              value={draft}
              autoFocus
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  submitEdit();
                }
                if (e.key === "Escape") setIsEditing(false);
              }}
              className="bg-background text-foreground min-h-[60px]"
            />
            <div className="flex justify-end gap-1">
              <Button
                size="icon"
                variant="ghost"
                className="size-7"
                onClick={() => setIsEditing(false)}
              >
                <X className="size-4" />
              </Button>
              <Button size="icon" className="size-7" onClick={submitEdit}>
                <Check className="size-4" />
              </Button>
            </div>
          </div>
        ) : (
          <>
            <MessageAttachments attachments={message.attachments} onOpenMedia={onOpenMedia} />
            {message.content ? <MessageContent content={message.content} /> : null}
          </>
        )}

        {!isDeleted && !isEditing ? (
          <div
            className={cn(
              "mt-0.5 flex items-center justify-end gap-1 text-[10px]",
              isOwn ? "text-white/70" : "text-muted-foreground",
            )}
          >
            {message.isEdited ? <span>edited</span> : null}
            <span>{formatMessageTime(message.createdAt)}</span>
            {isOwn ? <MessageStatusTicks state={message.deliveryState} /> : null}
          </div>
        ) : null}

        <MessageReactions
          reactions={message.reactions}
          currentUserId={currentUserId}
          onToggle={(emoji, add) => onReact(message.id, emoji, add)}
        />

        {!isDeleted && !isEditing ? (
          <div
            className={cn(
              "absolute top-1 flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100",
              isOwn ? "-left-16" : "-right-16",
            )}
          >
            <Popover>
              <PopoverTrigger asChild>
                <Button size="icon" variant="secondary" className="size-7 rounded-full shadow">
                  <SmilePlus className="size-4" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-1" align="center">
                <div className="flex gap-1">
                  {QUICK_REACTIONS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      className="rounded p-1 text-lg transition-transform hover:scale-125"
                      onClick={() => onReact(message.id, emoji, true)}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </PopoverContent>
            </Popover>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="icon" variant="secondary" className="size-7 rounded-full shadow">
                  <MoreVertical className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align={isOwn ? "end" : "start"}>
                <DropdownMenuItem onSelect={() => onReply(message)}>
                  <Reply className="size-4" /> Reply
                </DropdownMenuItem>
                {message.content ? (
                  <DropdownMenuItem
                    onSelect={() => void navigator.clipboard.writeText(message.content ?? "")}
                  >
                    <Copy className="size-4" /> Copy
                  </DropdownMenuItem>
                ) : null}
                {canEdit ? (
                  <DropdownMenuItem onSelect={() => setIsEditing(true)}>
                    <Pencil className="size-4" /> Edit
                  </DropdownMenuItem>
                ) : null}
                <DropdownMenuSeparator />
                <DropdownMenuItem destructive onSelect={() => onDelete(message.id, false)}>
                  <Trash2 className="size-4" /> Delete for me
                </DropdownMenuItem>
                {isOwn ? (
                  <DropdownMenuItem destructive onSelect={() => onDelete(message.id, true)}>
                    <Trash2 className="size-4" /> Delete for everyone
                  </DropdownMenuItem>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ) : null}
      </div>
    </div>
  );
}
