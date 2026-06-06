import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

/**
 * Light/dark switching itself is delegated to `next-themes` (the right tool —
 * it handles SSR, the `data-theme` attribute, and system sync). This store
 * persists the complementary appearance / UX preferences the blueprint's theme
 * surface needs (enter-to-send, sounds, message previews).
 */
interface ThemeState {
  enterToSend: boolean;
  soundEnabled: boolean;
  showPreviews: boolean;
  setEnterToSend: (value: boolean) => void;
  setSoundEnabled: (value: boolean) => void;
  setShowPreviews: (value: boolean) => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      enterToSend: true,
      soundEnabled: true,
      showPreviews: true,
      setEnterToSend: (value) => set({ enterToSend: value }),
      setSoundEnabled: (value) => set({ soundEnabled: value }),
      setShowPreviews: (value) => set({ showPreviews: value }),
    }),
    {
      name: "letschat-preferences",
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
