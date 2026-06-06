import type { WireMessage } from "@letschat/types";
import { isSameDay } from "@/lib/utils";

/** 5-minute proximity window — messages within it from one sender group together. */
export const GROUP_THRESHOLD_MS = 5 * 60 * 1000;

export type MessageRow =
  | {
      kind: "message";
      message: WireMessage;
      isFirstInGroup: boolean;
      isLastInGroup: boolean;
      showAvatar: boolean;
    }
  | { kind: "date"; id: string; date: string }
  | { kind: "unread"; id: string; count: number };

export interface GroupOptions {
  currentUserId: string;
  firstUnreadId?: string | null;
  unreadCount?: number;
}

/**
 * Transform a chronological message list into renderable rows: date
 * separators, an optional "unread" banner, and messages annotated with
 * grouping flags (first/last in a sender run, whether to show the avatar).
 *
 * Pure + deterministic so it can be unit-tested and memoized.
 */
export function groupMessages(messages: WireMessage[], options: GroupOptions): MessageRow[] {
  const { currentUserId, firstUnreadId, unreadCount = 0 } = options;
  const rows: MessageRow[] = [];

  for (let i = 0; i < messages.length; i += 1) {
    const message = messages[i]!;
    const prev = messages[i - 1];
    const next = messages[i + 1];

    if (!prev || !isSameDay(prev.createdAt, message.createdAt)) {
      rows.push({ kind: "date", id: `date-${message.id}`, date: message.createdAt });
    }

    if (unreadCount > 0 && firstUnreadId && message.id === firstUnreadId) {
      rows.push({ kind: "unread", id: `unread-${message.id}`, count: unreadCount });
    }

    const createdAt = new Date(message.createdAt).getTime();
    const sameAsPrev =
      Boolean(prev) &&
      prev!.senderId === message.senderId &&
      isSameDay(prev!.createdAt, message.createdAt) &&
      createdAt - new Date(prev!.createdAt).getTime() < GROUP_THRESHOLD_MS;
    const sameAsNext =
      Boolean(next) &&
      next!.senderId === message.senderId &&
      isSameDay(next!.createdAt, message.createdAt) &&
      new Date(next!.createdAt).getTime() - createdAt < GROUP_THRESHOLD_MS;

    const isFirstInGroup = !sameAsPrev;
    const isLastInGroup = !sameAsNext;

    rows.push({
      kind: "message",
      message,
      isFirstInGroup,
      isLastInGroup,
      showAvatar: isFirstInGroup && message.senderId !== currentUserId,
    });
  }

  return rows;
}

/** Initial virtualizer size estimate (px). Real heights are measured post-render. */
export function estimateRowHeight(row: MessageRow): number {
  if (row.kind === "date" || row.kind === "unread") return 44;
  let height = 44;
  const length = row.message.content?.length ?? 0;
  height += Math.ceil(length / 40) * 20;
  if (row.message.attachments.length > 0) height += 220;
  return height;
}
