"use client";

import { ChatPlaceholder } from "@/components/chat/ChatPlaceholder";
import { ChatWindow } from "@/components/chat/ChatWindow";
import { ConnectionStatusBanner } from "@/components/common/ConnectionStatusBanner";
import { MediaPreviewDialog } from "@/components/media/MediaPreviewDialog";
import { Sidebar } from "@/components/sidebar/Sidebar";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/stores/uiStore";
import { twMerge } from "tailwind-merge";
import { ContextSelector } from "../contextSelector/ContextSelector";

/** Two-pane responsive shell: chat list + active conversation (WhatsApp Web style). */
export function AppShell() {
  const activeChatId = useUIStore((s) => s.activeChatId);
  const isChatOpenMobile = useUIStore((s) => s.isChatOpenMobile);
  useKeyboardShortcuts();

  return (
    <div className="bg-background flex h-dvh flex-col">
      <ConnectionStatusBanner />
      <div className="grid h-dvh max-h-dvh flex-1 grid-cols-[4rem_1fr]">
        <ContextSelector />
        <div
          className={twMerge(
            "grid min-h-0 flex-1 grid-cols-[1fr]",
            "md:grid-cols-[0.485fr_0.515fr]",
            "min-[900px]:grid-cols-[0.42fr_0.58fr]",
            "min-[1300px]:grid-cols-[0.31fr_0.69fr]",
          )}
        >
          <div className={cn("min-h-0", isChatOpenMobile ? "hidden md:block" : "block")}>
            <Sidebar />
          </div>
          <div className={cn("min-h-0", isChatOpenMobile ? "block" : "hidden md:block")}>
            {activeChatId ? (
              <ChatWindow key={activeChatId} chatId={activeChatId} />
            ) : (
              <ChatPlaceholder />
            )}
          </div>
        </div>
      </div>
      <MediaPreviewDialog />
    </div>
  );
}
