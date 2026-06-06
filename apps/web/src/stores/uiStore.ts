import { create } from "zustand";

export type SidebarPanel = "chats" | "search" | "new-chat" | "new-group" | "profile" | "settings";

export interface MediaPreviewState {
  url: string;
  type: "IMAGE" | "VIDEO";
  caption?: string | null;
}

interface UIState {
  activeChatId: string | null;
  sidebarPanel: SidebarPanel;
  /** On mobile the chat view slides over the sidebar. */
  isChatOpenMobile: boolean;
  mediaPreview: MediaPreviewState | null;
  searchQuery: string;

  setActiveChat: (chatId: string | null) => void;
  setSidebarPanel: (panel: SidebarPanel) => void;
  closeChatMobile: () => void;
  openMediaPreview: (preview: MediaPreviewState) => void;
  closeMediaPreview: () => void;
  setSearchQuery: (query: string) => void;
}

export const useUIStore = create<UIState>((set) => ({
  activeChatId: null,
  sidebarPanel: "chats",
  isChatOpenMobile: false,
  mediaPreview: null,
  searchQuery: "",

  setActiveChat: (chatId) => set({ activeChatId: chatId, isChatOpenMobile: chatId !== null }),
  setSidebarPanel: (panel) => set({ sidebarPanel: panel }),
  closeChatMobile: () => set({ isChatOpenMobile: false }),
  openMediaPreview: (preview) => set({ mediaPreview: preview }),
  closeMediaPreview: () => set({ mediaPreview: null }),
  setSearchQuery: (query) => set({ searchQuery: query }),
}));
