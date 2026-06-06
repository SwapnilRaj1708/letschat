"use client";

import { useEffect } from "react";
import { useUIStore } from "@/stores/uiStore";

/** Global keyboard shortcuts: Escape closes overlays, Cmd/Ctrl+K opens search. */
export function useKeyboardShortcuts() {
  const closeMediaPreview = useUIStore((s) => s.closeMediaPreview);
  const setSidebarPanel = useUIStore((s) => s.setSidebarPanel);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeMediaPreview();
        return;
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSidebarPanel("search");
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closeMediaPreview, setSidebarPanel]);
}
