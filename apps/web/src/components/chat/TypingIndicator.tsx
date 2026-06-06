"use client";

import { motion } from "framer-motion";

function TypingDots() {
  return (
    <span className="flex items-center gap-1">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="bg-muted-foreground block size-1.5 rounded-full"
          animate={{ y: [0, -3, 0] }}
          transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }}
        />
      ))}
    </span>
  );
}

function describe(names: string[]): string {
  if (names.length === 0) return "typing…";
  if (names.length === 1) return `${names[0]} is typing…`;
  if (names.length === 2) return `${names[0]} and ${names[1]} are typing…`;
  return `${names[0]} and ${names.length - 1} others are typing…`;
}

/** Inline typing indicator rendered at the bottom of the message stream. */
export function TypingIndicator({ names }: { names: string[] }) {
  return (
    <div className="text-muted-foreground flex items-center gap-2 px-4 py-1.5 text-xs">
      <TypingDots />
      <span>{describe(names)}</span>
    </div>
  );
}
