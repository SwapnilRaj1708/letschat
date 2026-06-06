"use client";

import data from "@emoji-mart/data";
import Picker from "@emoji-mart/react";
import { useTheme } from "next-themes";

interface EmojiSelection {
  native: string;
}

export function EmojiPicker({ onSelect }: { onSelect: (emoji: string) => void }) {
  const { resolvedTheme } = useTheme();
  return (
    <Picker
      data={data}
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      previewPosition="none"
      skinTonePosition="none"
      onEmojiSelect={(emoji: EmojiSelection) => onSelect(emoji.native)}
    />
  );
}
