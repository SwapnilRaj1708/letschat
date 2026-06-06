"use client";

import { MESSAGES_PAGE_SIZE } from "@/lib/constants";
import { trpc } from "@/lib/trpc/client";

/**
 * Cursor-paginated message history. Pages are newest-first; flatten + reverse
 * in {@link useMessages} for ascending display order.
 */
export function useInfiniteMessages(chatId: string | null) {
  return trpc.messages.list.useInfiniteQuery(
    { chatId: chatId ?? "", limit: MESSAGES_PAGE_SIZE },
    {
      enabled: Boolean(chatId),
      getNextPageParam: (lastPage) => lastPage.nextCursor,
      staleTime: 60_000,
      refetchOnWindowFocus: false,
    },
  );
}
