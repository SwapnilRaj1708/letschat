"use client";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useUIStore } from "@/stores/uiStore";
import Image from "next/image";

/** Fullscreen lightbox for image/video attachments, driven by the UI store. */
export function MediaPreviewDialog() {
  const media = useUIStore((s) => s.mediaPreview);
  const close = useUIStore((s) => s.closeMediaPreview);

  return (
    <Dialog open={Boolean(media)} onOpenChange={(open) => !open && close()}>
      <DialogContent className="max-w-4xl border-none bg-transparent p-0 shadow-none">
        <DialogTitle className="sr-only">Media preview</DialogTitle>
        {media?.type === "VIDEO" ? (
          <video src={media.url} controls autoPlay className="max-h-[85vh] w-full rounded-lg" />
        ) : media ? (
          <Image
            src={media.url}
            alt={media.caption ?? "Media preview"}
            width={800}
            height={600}
            loading="lazy"
            className="max-h-[85vh] w-full rounded-lg object-contain"
          />
        ) : null}
        {media?.caption ? (
          <p className="mt-2 text-center text-sm text-white">{media.caption}</p>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
