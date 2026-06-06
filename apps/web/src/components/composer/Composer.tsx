"use client";

import type { MessageTypeValue, WireReplyPreview } from "@letschat/types";
import { Paperclip, Send, Smile } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { useMediaUpload } from "@/hooks/useMediaUpload";
import { useSendMessage } from "@/hooks/useSendMessage";
import { useTypingIndicator } from "@/hooks/useTypingIndicator";
import { useThemeStore } from "@/stores/themeStore";
import { EmojiPicker } from "./EmojiPicker";
import { PendingAttachments } from "./PendingAttachments";
import { ReplyPreviewBar } from "./ReplyPreviewBar";

interface ComposerProps {
  chatId: string;
  replyTo: WireReplyPreview | null;
  onClearReply: () => void;
}

export function Composer({ chatId, replyTo, onClearReply }: ComposerProps) {
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [isSending, setIsSending] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const send = useSendMessage(chatId);
  const { onActivity, stopTyping } = useTypingIndicator(chatId);
  const { upload, isUploading } = useMediaUpload();
  const enterToSend = useThemeStore((s) => s.enterToSend);

  const busy = isSending || isUploading;
  const canSend = (text.trim().length > 0 || files.length > 0) && !busy;

  async function handleSend() {
    if (!canSend) return;
    setIsSending(true);
    stopTyping();
    try {
      let attachments;
      let type: MessageTypeValue = "TEXT";
      if (files.length > 0) {
        attachments = await upload(files);
        if (attachments.length === 0) {
          toast.error("Upload failed. Please try again.");
          return;
        }
        type = attachments[0]!.type;
      }
      send({ content: text.trim() || null, attachments, replyTo, type });
      setText("");
      setFiles([]);
      onClearReply();
    } finally {
      setIsSending(false);
    }
  }

  return (
    <div className="bg-card shrink-0 border-t">
      {replyTo ? <ReplyPreviewBar replyTo={replyTo} onClear={onClearReply} /> : null}
      <PendingAttachments
        files={files}
        onRemove={(index) => setFiles((prev) => prev.filter((_, i) => i !== index))}
      />
      <div className="flex items-end gap-1.5 p-2">
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Emoji">
              <Smile className="size-5" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto border-none p-0 shadow-xl" align="start" side="top">
            <EmojiPicker onSelect={(emoji) => setText((prev) => prev + emoji)} />
          </PopoverContent>
        </Popover>

        <Button
          variant="ghost"
          size="icon"
          aria-label="Attach files"
          onClick={() => fileInputRef.current?.click()}
        >
          <Paperclip className="size-5" />
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          hidden
          onChange={(event) => {
            const selected = Array.from(event.target.files ?? []);
            setFiles((prev) => [...prev, ...selected]);
            event.target.value = "";
          }}
        />

        <Textarea
          value={text}
          rows={1}
          placeholder="Type a message"
          className="max-h-32 min-h-[40px] flex-1 resize-none"
          onChange={(event) => {
            setText(event.target.value);
            onActivity();
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && enterToSend) {
              event.preventDefault();
              void handleSend();
            }
          }}
        />

        <Button size="icon" disabled={!canSend} onClick={() => void handleSend()} aria-label="Send">
          {busy ? <Spinner /> : <Send className="size-5" />}
        </Button>
      </div>
    </div>
  );
}
