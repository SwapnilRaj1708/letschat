import { type ClassValue, clsx } from "clsx";
import { differenceInCalendarDays, format, isThisWeek, isToday, isYesterday } from "date-fns";
import { twMerge } from "tailwind-merge";

/** Merge Tailwind classes with conditional logic, de-duplicating conflicts. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/** Sidebar timestamp: time today, "Yesterday", weekday this week, else date. */
export function formatChatListTime(date: Date | string | null | undefined): string {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  if (isToday(d)) return format(d, "HH:mm");
  if (isYesterday(d)) return "Yesterday";
  if (isThisWeek(d, { weekStartsOn: 1 })) return format(d, "EEEE");
  return format(d, "dd/MM/yyyy");
}

/** Message bubble timestamp (24h). */
export function formatMessageTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return format(d, "HH:mm");
}

/** Date separator label inside the message stream. */
export function formatDateSeparator(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (isToday(d)) return "Today";
  if (isYesterday(d)) return "Yesterday";
  if (Math.abs(differenceInCalendarDays(new Date(), d)) < 7) return format(d, "EEEE");
  return format(d, "MMMM d, yyyy");
}

/** "online" / "last seen ... " line for the chat header. Empty when hidden. */
export function formatLastSeen(
  lastSeenAt: Date | string | null | undefined,
  isOnline: boolean,
): string {
  if (isOnline) return "online";
  if (!lastSeenAt) return "";
  const d = typeof lastSeenAt === "string" ? new Date(lastSeenAt) : lastSeenAt;
  if (isToday(d)) return `last seen today at ${format(d, "HH:mm")}`;
  if (isYesterday(d)) return `last seen yesterday at ${format(d, "HH:mm")}`;
  return `last seen ${format(d, "dd/MM/yyyy")} at ${format(d, "HH:mm")}`;
}

export function isSameDay(a: Date | string, b: Date | string): boolean {
  const da = typeof a === "string" ? new Date(a) : a;
  const db = typeof b === "string" ? new Date(b) : b;
  return differenceInCalendarDays(da, db) === 0;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.charAt(0).toUpperCase();
  return (parts[0]!.charAt(0) + parts[parts.length - 1]!.charAt(0)).toUpperCase();
}

export function truncate(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

/** Client idempotency key for optimistic messages (reconciled via ack). */
export function generateTempId(): string {
  return `temp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let size = bytes / 1024;
  let unit = 0;
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit += 1;
  }
  return `${size.toFixed(size < 10 ? 1 : 0)} ${units[unit]}`;
}

export type MessageSegment =
  | { type: "text"; value: string }
  | { type: "link"; value: string; href: string };

const URL_REGEX = /(https?:\/\/[^\s<]+[^\s<.,:;"')\]])/gi;

/**
 * Split message text into plain-text and link segments so the renderer can
 * build React anchors without ever using dangerouslySetInnerHTML (XSS-safe —
 * see blueprint Part 8).
 */
export function parseMessageSegments(content: string): MessageSegment[] {
  const segments: MessageSegment[] = [];
  let lastIndex = 0;
  for (const match of content.matchAll(URL_REGEX)) {
    const index = match.index ?? 0;
    if (index > lastIndex) {
      segments.push({ type: "text", value: content.slice(lastIndex, index) });
    }
    const url = match[0];
    segments.push({ type: "link", value: url, href: url });
    lastIndex = index + url.length;
  }
  if (lastIndex < content.length) {
    segments.push({ type: "text", value: content.slice(lastIndex) });
  }
  return segments;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
