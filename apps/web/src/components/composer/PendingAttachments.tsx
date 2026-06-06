"use client";

import { FileText, X } from "lucide-react";
import { useEffect, useState } from "react";
import { formatFileSize } from "@/lib/utils";
import Image from "next/image";

interface PendingAttachmentsProps {
  files: File[];
  onRemove: (index: number) => void;
}

export function PendingAttachments({ files, onRemove }: PendingAttachmentsProps) {
  const [previews, setPreviews] = useState<string[]>([]);

  useEffect(() => {
    const urls = files.map((file) =>
      file.type.startsWith("image/") ? URL.createObjectURL(file) : "",
    );
    setPreviews(urls);
    return () => urls.forEach((url) => url && URL.revokeObjectURL(url));
  }, [files]);

  if (files.length === 0) return null;

  return (
    <div className="flex gap-2 overflow-x-auto border-t p-2">
      {files.map((file, index) => (
        <div
          key={`${file.name}-${index}`}
          className="bg-muted relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border"
        >
          {previews[index] ? (
            <Image
              src={previews[index]}
              alt={file.name}
              width={80}
              height={80}
              loading="lazy"
              className="size-full object-cover"
            />
          ) : (
            <div className="flex flex-col items-center gap-1 p-1 text-center">
              <FileText className="text-muted-foreground size-6" />
              <span className="text-muted-foreground line-clamp-1 text-[10px]">
                {formatFileSize(file.size)}
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={() => onRemove(index)}
            className="absolute right-1 top-1 flex size-5 items-center justify-center rounded-full bg-black/60 text-white"
            aria-label="Remove attachment"
          >
            <X className="size-3" />
          </button>
        </div>
      ))}
    </div>
  );
}
