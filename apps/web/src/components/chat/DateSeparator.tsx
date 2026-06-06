import { formatDateSeparator } from "@/lib/utils";

export function DateSeparator({ date }: { date: string }) {
  return (
    <div className="flex justify-center py-3">
      <span className="bg-background/90 text-muted-foreground rounded-lg px-3 py-1 text-xs font-medium shadow-sm">
        {formatDateSeparator(date)}
      </span>
    </div>
  );
}

export function UnreadDivider({ count }: { count: number }) {
  return (
    <div className="bg-muted/70 text-muted-foreground py-1 text-center text-xs font-medium">
      {count} unread message{count === 1 ? "" : "s"}
    </div>
  );
}
