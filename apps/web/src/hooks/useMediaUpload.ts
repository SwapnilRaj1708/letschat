"use client";

import type { AttachmentTypeValue, SendAttachmentInput } from "@letschat/types";
import { useCallback, useState } from "react";
import { useUploadThing } from "@/lib/uploadthing";

function attachmentTypeForMime(mime: string): AttachmentTypeValue {
  if (mime.startsWith("image/")) return "IMAGE";
  if (mime.startsWith("video/")) return "VIDEO";
  if (mime.startsWith("audio/")) return "AUDIO";
  return "DOCUMENT";
}

interface UploadedFile {
  name: string;
  size: number;
  key: string;
  url?: string;
  ufsUrl?: string;
}

/**
 * Wraps UploadThing's `messageMedia` route, exposing upload progress and
 * returning ready-to-send {@link SendAttachmentInput}s for the composer.
 */
export function useMediaUpload() {
  const [progress, setProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { startUpload } = useUploadThing("messageMedia", {
    onUploadProgress: setProgress,
  });

  const upload = useCallback(
    async (files: File[]): Promise<SendAttachmentInput[]> => {
      if (files.length === 0) return [];
      setIsUploading(true);
      setError(null);
      setProgress(0);
      try {
        const result = (await startUpload(files)) as UploadedFile[] | undefined;
        if (!result) return [];
        return result.map((file, index) => ({
          type: attachmentTypeForMime(files[index]?.type ?? ""),
          url: file.ufsUrl ?? file.url ?? "",
          key: file.key,
          filename: file.name,
          mimeType: files[index]?.type ?? "application/octet-stream",
          size: file.size,
        }));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload failed");
        return [];
      } finally {
        setIsUploading(false);
      }
    },
    [startUpload],
  );

  return { upload, isUploading, progress, error };
}
