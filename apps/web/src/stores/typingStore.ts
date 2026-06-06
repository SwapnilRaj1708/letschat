import { create } from "zustand";

interface TypingState {
  /** chatId -> list of userIds currently typing. */
  typingByChat: Record<string, string[]>;
  setTyping: (chatId: string, userId: string, isTyping: boolean) => void;
  clearChat: (chatId: string) => void;
  getTypingUserIds: (chatId: string) => string[];
}

export const useTypingStore = create<TypingState>((set, get) => ({
  typingByChat: {},

  setTyping: (chatId, userId, isTyping) =>
    set((state) => {
      const current = state.typingByChat[chatId] ?? [];
      const without = current.filter((id) => id !== userId);
      const next = isTyping ? [...without, userId] : without;
      if (next.length === current.length && next.every((id, i) => id === current[i])) {
        return state;
      }
      return { typingByChat: { ...state.typingByChat, [chatId]: next } };
    }),

  clearChat: (chatId) =>
    set((state) => {
      if (!state.typingByChat[chatId]) return state;
      const copy = { ...state.typingByChat };
      delete copy[chatId];
      return { typingByChat: copy };
    }),

  getTypingUserIds: (chatId) => get().typingByChat[chatId] ?? [],
}));
