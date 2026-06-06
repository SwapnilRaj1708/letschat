"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useSocketStore } from "@/stores/socketStore";

const LABELS: Record<string, string> = {
  connecting: "Connecting…",
  disconnected: "Reconnecting…",
  error: "Connection lost. Retrying…",
};

export function ConnectionStatusBanner() {
  const status = useSocketStore((s) => s.status);
  const label = LABELS[status];

  return (
    <AnimatePresence>
      {label ? (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className="overflow-hidden bg-amber-500/90 text-center text-xs font-medium text-black"
        >
          <div className="py-1">{label}</div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
