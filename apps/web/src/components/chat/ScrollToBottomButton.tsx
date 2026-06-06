"use client";

import { motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface ScrollToBottomButtonProps {
  onClick: () => void;
  unreadCount?: number;
  className?: string;
}

export function ScrollToBottomButton({
  onClick,
  unreadCount = 0,
  className,
}: ScrollToBottomButtonProps) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      className={cn(
        "bg-background text-foreground ring-border hover:bg-accent absolute bottom-4 right-4 z-10 flex size-10 items-center justify-center rounded-full shadow-lg ring-1 transition-colors",
        className,
      )}
      aria-label="Scroll to latest messages"
    >
      <ChevronDown className="size-5" />
      {unreadCount > 0 ? (
        <span className="bg-primary text-primary-foreground absolute -right-1.5 -top-1.5 flex min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-semibold">
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      ) : null}
    </motion.button>
  );
}
