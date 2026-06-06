"use client";

import { useCallback, useState, type RefObject } from "react";
import { SCROLL_BOTTOM_THRESHOLD_PX } from "@/lib/constants";

/**
 * Tracks whether a scroll container is pinned to the bottom and exposes an
 * imperative `scrollToBottom`. Powers the "jump to latest" affordance and the
 * auto-stick behaviour when new messages arrive.
 */
export function useScrollToBottom(ref: RefObject<HTMLElement | null>) {
  const [isAtBottom, setIsAtBottom] = useState(true);

  const onScroll = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setIsAtBottom(distanceFromBottom < SCROLL_BOTTOM_THRESHOLD_PX);
  }, [ref]);

  const scrollToBottom = useCallback(
    (behavior: ScrollBehavior = "smooth") => {
      const el = ref.current;
      if (!el) return;
      el.scrollTo({ top: el.scrollHeight, behavior });
    },
    [ref],
  );

  return { isAtBottom, onScroll, scrollToBottom };
}
