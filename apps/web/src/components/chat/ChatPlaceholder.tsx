import { MessageCircle } from "lucide-react";

/** Shown in the right pane on desktop when no chat is selected. */
export function ChatPlaceholder() {
  return (
    <div className="bg-muted/20 flex h-full flex-col items-center justify-center gap-4 p-8 text-center">
      <div className="bg-muted text-muted-foreground flex size-24 items-center justify-center rounded-full">
        <MessageCircle className="size-12" />
      </div>
      <div className="space-y-1">
        <h2 className="text-xl font-semibold">LetsChat for Web</h2>
        <p className="text-muted-foreground max-w-sm text-sm">
          Select a conversation to start messaging. Your messages sync in real time across devices.
        </p>
      </div>
    </div>
  );
}
