"use client";

import type { DeliveryStatusValue, MessageDeliveryState } from "@letschat/types";
import { useSession } from "next-auth/react";
import { createContext, useEffect, useRef, useState, type ReactNode } from "react";
import { HEARTBEAT_MS, MESSAGES_PAGE_SIZE } from "@/lib/constants";
import {
  addMessageToCache,
  applyDeletionInCache,
  applyDeliveryUpdate,
  toggleReactionInCache,
} from "@/lib/query-utils";
import { disconnectSocket, getSocket, type AppSocket } from "@/lib/socket/socket-client";
import { trpc } from "@/lib/trpc/client";
import { usePresenceStore } from "@/stores/presenceStore";
import { useSocketStore } from "@/stores/socketStore";
import { useTypingStore } from "@/stores/typingStore";

interface SocketContextValue {
  socket: AppSocket | null;
}

export const SocketContext = createContext<SocketContextValue>({ socket: null });

const DELIVERY_TO_STATE: Record<DeliveryStatusValue, MessageDeliveryState> = {
  SENT: "sent",
  DELIVERED: "delivered",
  READ: "read",
};

/**
 * Owns the singleton Socket.io connection lifecycle and fans realtime events
 * into TanStack Query caches + Zustand stores. Mounted inside the authenticated
 * app shell.
 */
export function SocketProvider({ children }: { children: ReactNode }) {
  const { data: session, status: authStatus } = useSession();
  const [socket, setSocket] = useState<AppSocket | null>(null);

  const setStatus = useSocketStore((s) => s.setStatus);
  const setPresence = usePresenceStore((s) => s.setPresence);
  const setTyping = useTypingStore((s) => s.setTyping);
  const utils = trpc.useUtils();
  const socketToken = trpc.auth.socketToken.useMutation();

  const heartbeatRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // Live refs so socket listeners always see the latest values without
  // reconnecting when stores/tRPC utils identity changes.
  const currentUserIdRef = useRef<string | null>(null);
  currentUserIdRef.current = session?.user?.id ?? null;
  const setStatusRef = useRef(setStatus);
  setStatusRef.current = setStatus;
  const setPresenceRef = useRef(setPresence);
  setPresenceRef.current = setPresence;
  const setTypingRef = useRef(setTyping);
  setTypingRef.current = setTyping;
  const utilsRef = useRef(utils);
  utilsRef.current = utils;
  const mutateAsyncRef = useRef(socketToken.mutateAsync);
  mutateAsyncRef.current = socketToken.mutateAsync;

  useEffect(() => {
    if (authStatus !== "authenticated") return;
    let active = true;

    const input = (chatId: string) => ({ chatId, limit: MESSAGES_PAGE_SIZE });

    async function connect() {
      try {
        setStatusRef.current("connecting");
        const { token } = await mutateAsyncRef.current();
        if (!active) return;

        const s = getSocket(token);
        setSocket(s);

        s.on("connect", () => setStatusRef.current("connected"));
        s.on("disconnect", () => setStatusRef.current("disconnected"));
        s.on("connect_error", () => setStatusRef.current("error"));
        s.io.on("reconnect_attempt", () => setStatusRef.current("connecting"));

        s.on("presence_update", (p) =>
          setPresenceRef.current(p.userId, { status: p.status, lastSeenAt: p.lastSeenAt }),
        );
        s.on("user_typing", (t) => setTypingRef.current(t.chatId, t.userId, t.isTyping));

        s.on("new_message", (message) => {
          const u = utilsRef.current;
          u.messages.list.setInfiniteData(input(message.chatId), (old) =>
            addMessageToCache(old, message),
          );
          void u.chats.list.invalidate();
        });

        s.on("message_status_update", (p) => {
          const me = currentUserIdRef.current;
          if (!me) return;
          utilsRef.current.messages.list.setInfiniteData(input(p.chatId), (old) =>
            applyDeliveryUpdate(old, { currentUserId: me, status: DELIVERY_TO_STATE[p.status] }),
          );
        });

        s.on("reaction_added", (p) => {
          utilsRef.current.messages.list.setInfiniteData(input(p.chatId), (old) =>
            toggleReactionInCache(old, { ...p, add: true }),
          );
        });
        s.on("reaction_removed", (p) => {
          utilsRef.current.messages.list.setInfiniteData(input(p.chatId), (old) =>
            toggleReactionInCache(old, { ...p, add: false }),
          );
        });

        s.on("message_deleted", (p) => {
          utilsRef.current.messages.list.setInfiniteData(input(p.chatId), (old) =>
            applyDeletionInCache(old, { messageId: p.messageId, deletedForAll: p.deletedForAll }),
          );
        });

        heartbeatRef.current = setInterval(() => {
          if (s.connected) s.emit("heartbeat");
        }, HEARTBEAT_MS);
      } catch {
        if (active) setStatusRef.current("error");
      }
    }

    void connect();

    return () => {
      active = false;
      if (heartbeatRef.current) clearInterval(heartbeatRef.current);
      disconnectSocket();
      setSocket(null);
      setStatusRef.current("idle");
    };
  }, [authStatus]);

  return <SocketContext.Provider value={{ socket }}>{children}</SocketContext.Provider>;
}
