"use client";

import type { CSSProperties } from "react";
import { ChatPlaceholder } from "@/components/chat/ChatPlaceholder";
import { ChatWindow } from "@/components/chat/ChatWindow";
import { ConnectionStatusBanner } from "@/components/common/ConnectionStatusBanner";
import { MediaPreviewDialog } from "@/components/media/MediaPreviewDialog";
import { Sidebar } from "@/components/sidebar/Sidebar";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { SIDEBAR_WIDTH_PX } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/stores/uiStore";

/** Two-pane responsive shell: chat list + active conversation (WhatsApp Web style). */
export function AppShell() {
  const activeChatId = useUIStore((s) => s.activeChatId);
  const isChatOpenMobile = useUIStore((s) => s.isChatOpenMobile);
  useKeyboardShortcuts();

  return (
    <div className="bg-background flex h-dvh flex-col">
      <ConnectionStatusBanner />
      <div
        className="grid min-h-0 flex-1 md:grid-cols-[var(--sidebar-w)_1fr]"
        style={{ "--sidebar-w": `${SIDEBAR_WIDTH_PX}px` } as CSSProperties}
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
      <MediaPreviewDialog />
    </div>
  );
}
