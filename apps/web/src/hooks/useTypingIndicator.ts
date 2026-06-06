"use client";

import { useCallback, useEffect, useRef } from "react";
import { TYPING_STOP_MS, TYPING_THROTTLE_MS } from "@/lib/constants";
import { useTypingStore } from "@/stores/typingStore";
import { useSocket } from "./useSocket";

const EMPTY: string[] = [];

/**
 * Two-way typing indicator. `onActivity()` throttles `typing_start` emissions
 * and schedules a `typing_stop`; incoming indicators are read from the store.
 */
export function useTypingIndicator(chatId: string | null) {
  const socket = useSocket();
  const typingUserIds = useTypingStore((s) => (chatId ? (s.typingByChat[chatId] ?? EMPTY) : EMPTY));

  const lastSentRef = useRef(0);
  const stopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stopTyping = useCallback(() => {
    if (!socket || !chatId) return;
    if (stopTimerRef.current) clearTimeout(stopTimerRef.current);
    stopTimerRef.current = null;
    lastSentRef.current = 0;
    socket.emit("typing_stop", { chatId });
  }, [socket, chatId]);

  const onActivity = useCallback(() => {
    if (!socket || !chatId) return;
    const now = Date.now();
    if (now - lastSentRef.current > TYPING_THROTTLE_MS) {
      socket.emit("typing_start", { chatId });
      lastSentRef.current = now;
    }
    if (stopTimerRef.current) clearTimeout(stopTimerRef.current);
    stopTimerRef.current = setTimeout(stopTyping, TYPING_STOP_MS);
  }, [socket, chatId, stopTyping]);

  useEffect(
    () => () => {
      if (stopTimerRef.current) clearTimeout(stopTimerRef.current);
    },
    [],
  );

  return { typingUserIds, onActivity, stopTyping };
}
