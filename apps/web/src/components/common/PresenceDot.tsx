import { cn } from "@/lib/utils";

export function PresenceDot({ online, className }: { online: boolean; className?: string }) {
  return (
    <span
      aria-label={online ? "Online" : "Offline"}
      className={cn(
        "border-background block size-3 rounded-full border-2",
        online ? "bg-green-500" : "bg-muted-foreground/40",
        className,
      )}
    />
  );
}
