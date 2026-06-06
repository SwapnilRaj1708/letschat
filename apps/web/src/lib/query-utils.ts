import type { MessageDeliveryState, WireMessage } from "@letschat/types";
import type { InfiniteData } from "@tanstack/react-query";

export interface MessagesPage {
  items: WireMessage[];
  nextCursor: string | null;
}

export type MessagesInfinite = InfiniteData<MessagesPage, string | null> | undefined;

const DELIVERY_RANK: Record<MessageDeliveryState, number> = {
  failed: -1,
  sending: 0,
  sent: 1,
  delivered: 2,
  read: 3,
};

function mapPages(
  data: NonNullable<MessagesInfinite>,
  fn: (items: WireMessage[]) => WireMessage[],
): NonNullable<MessagesInfinite> {
  return { ...data, pages: data.pages.map((page) => ({ ...page, items: fn(page.items) })) };
}

/** Prepend a freshly-received/optimistic message to the newest page (idempotent). */
export function addMessageToCache(data: MessagesInfinite, message: WireMessage): MessagesInfinite {
  if (!data || data.pages.length === 0) {
    return { pages: [{ items: [message], nextCursor: null }], pageParams: [null] };
  }
  const exists = data.pages.some((page) =>
    page.items.some((m) => m.id === message.id || (message.tempId && m.tempId === message.tempId)),
  );
  if (exists) return data;

  const [first, ...rest] = data.pages;
  return {
    ...data,
    pages: [{ ...first!, items: [message, ...first!.items] }, ...rest],
  };
}

/** Swap an optimistic message (matched by tempId) for the server's version. */
export function replaceTempMessage(
  data: MessagesInfinite,
  tempId: string,
  message: WireMessage,
): MessagesInfinite {
  if (!data) return data;
  return mapPages(data, (items) =>
    items.map((m) => (m.tempId === tempId || m.id === tempId ? { ...message, tempId } : m)),
  );
}

/** Flag an optimistic message as failed so the UI can offer a retry. */
export function markTempFailed(data: MessagesInfinite, tempId: string): MessagesInfinite {
  if (!data) return data;
  return mapPages(data, (items) =>
    items.map((m) => (m.tempId === tempId ? { ...m, deliveryState: "failed" } : m)),
  );
}

/** Advance the delivery state of the current user's sent messages (read receipts). */
export function applyDeliveryUpdate(
  data: MessagesInfinite,
  params: { currentUserId: string; status: MessageDeliveryState },
): MessagesInfinite {
  if (!data) return data;
  const targetRank = DELIVERY_RANK[params.status];
  return mapPages(data, (items) =>
    items.map((m) => {
      if (m.senderId !== params.currentUserId || !m.deliveryState) return m;
      if (m.deliveryState === "failed") return m;
      return DELIVERY_RANK[m.deliveryState] < targetRank
        ? { ...m, deliveryState: params.status }
        : m;
    }),
  );
}

/** Add or remove a reaction on a cached message. */
export function toggleReactionInCache(
  data: MessagesInfinite,
  params: { messageId: string; emoji: string; userId: string; add: boolean },
): MessagesInfinite {
  if (!data) return data;
  return mapPages(data, (items) =>
    items.map((m) => {
      if (m.id !== params.messageId) return m;
      const without = m.reactions.filter(
        (r) => !(r.userId === params.userId && r.emoji === params.emoji),
      );
      return {
        ...m,
        reactions: params.add
          ? [...without, { emoji: params.emoji, userId: params.userId }]
          : without,
      };
    }),
  );
}

/** Mark a message as deleted in the cache (tombstone or hard remove). */
export function applyDeletionInCache(
  data: MessagesInfinite,
  params: { messageId: string; deletedForAll: boolean },
): MessagesInfinite {
  if (!data) return data;
  return mapPages(data, (items) =>
    params.deletedForAll
      ? items.map((m) =>
          m.id === params.messageId
            ? { ...m, deletedForAll: true, content: null, attachments: [] }
            : m,
        )
      : items.filter((m) => m.id !== params.messageId),
  );
}
