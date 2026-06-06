"use client";

import type { WireReplyPreview } from "@letschat/types";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ReplyPreviewBar({
  replyTo,
  onClear,
}: {
  replyTo: WireReplyPreview;
  onClear: () => void;
}) {
  return (
    <div className="bg-muted/40 flex items-center gap-2 border-t px-3 py-2">
      <div className="border-primary min-w-0 flex-1 border-l-2 pl-2">
        <p className="text-primary text-xs font-medium">{replyTo.senderName}</p>
        <p className="text-muted-foreground truncate text-xs">{replyTo.content ?? "Attachment"}</p>
      </div>
      <Button
        variant="ghost"
        size="icon"
        className="size-7"
        onClick={onClear}
        aria-label="Cancel reply"
      >
        <X className="size-4" />
      </Button>
    </div>
  );
}
