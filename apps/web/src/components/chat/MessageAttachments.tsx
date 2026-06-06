"use client";

import type { WireAttachment } from "@letschat/types";
import { Download, FileText } from "lucide-react";
import { cn, formatFileSize } from "@/lib/utils";
import Image from "next/image";

interface MessageAttachmentsProps {
  attachments: WireAttachment[];
  onOpenMedia?: (attachment: WireAttachment) => void;
}

function AttachmentItem({
  attachment,
  onOpenMedia,
}: {
  attachment: WireAttachment;
  onOpenMedia?: (attachment: WireAttachment) => void;
}) {
  switch (attachment.type) {
    case "IMAGE":
    case "STICKER":
      return (
        <button
          type="button"
          onClick={() => onOpenMedia?.(attachment)}
          className="block overflow-hidden rounded-lg"
        >
          <Image
            src={attachment.url}
            alt={attachment.filename ?? "image attachment"}
            width={240}
            height={320}
            loading="lazy"
            className="max-h-80 w-full object-cover"
          />
        </button>
      );
    case "VIDEO":
      return (
        <video
          controls
          preload="metadata"
          poster={attachment.thumbnailUrl ?? undefined}
          className="max-h-80 w-full rounded-lg"
        >
          <source src={attachment.url} type={attachment.mimeType} />
        </video>
      );
    case "AUDIO":
      return (
        <audio controls preload="metadata" className="w-64 max-w-full">
          <source src={attachment.url} type={attachment.mimeType} />
        </audio>
      );
    default:
      return (
        <a
          href={attachment.url}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-background/60 hover:bg-accent flex items-center gap-3 rounded-lg border p-2.5 transition-colors"
        >
          <span className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-md">
            <FileText className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium">
              {attachment.filename ?? "Document"}
            </span>
            <span className="text-muted-foreground block text-xs">
              {formatFileSize(attachment.size)}
            </span>
          </span>
          <Download className="text-muted-foreground size-4" />
        </a>
      );
  }
}

export function MessageAttachments({ attachments, onOpenMedia }: MessageAttachmentsProps) {
  if (attachments.length === 0) return null;
  return (
    <div className={cn("mb-1 grid gap-1", attachments.length > 1 ? "grid-cols-2" : "grid-cols-1")}>
      {attachments.map((attachment) => (
        <AttachmentItem key={attachment.id} attachment={attachment} onOpenMedia={onOpenMedia} />
      ))}
    </div>
  );
}
