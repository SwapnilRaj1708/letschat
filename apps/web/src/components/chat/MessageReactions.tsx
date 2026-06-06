import type { WireReaction } from "@letschat/types";
import { cn } from "@/lib/utils";

interface MessageReactionsProps {
  reactions: WireReaction[];
  currentUserId: string;
  onToggle?: (emoji: string, add: boolean) => void;
}

export function MessageReactions({ reactions, currentUserId, onToggle }: MessageReactionsProps) {
  if (reactions.length === 0) return null;

  const grouped = new Map<string, { count: number; mine: boolean }>();
  for (const reaction of reactions) {
    const entry = grouped.get(reaction.emoji) ?? { count: 0, mine: false };
    entry.count += 1;
    entry.mine = entry.mine || reaction.userId === currentUserId;
    grouped.set(reaction.emoji, entry);
  }

  return (
    <div className="mt-1 flex flex-wrap gap-1">
      {[...grouped.entries()].map(([emoji, { count, mine }]) => (
        <button
          key={emoji}
          type="button"
          onClick={() => onToggle?.(emoji, !mine)}
          className={cn(
            "flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-xs shadow-sm transition-colors",
            mine
              ? "border-primary/40 bg-primary/15"
              : "border-border bg-background/80 hover:bg-accent",
          )}
        >
          <span>{emoji}</span>
          <span className="text-muted-foreground">{count}</span>
        </button>
      ))}
    </div>
  );
}
