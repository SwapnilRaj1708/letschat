import { describe, expect, it } from "vitest";
import {
  addMessageToCache,
  applyDeliveryUpdate,
  markTempFailed,
  replaceTempMessage,
  type MessagesInfinite,
} from "@/lib/query-utils";
import { makeMessage } from "./factories";

function emptyCache(): MessagesInfinite {
  return { pages: [{ items: [], nextCursor: null }], pageParams: [null] };
}

describe("addMessageToCache", () => {
  it("prepends a new message to the newest page", () => {
    const result = addMessageToCache(
      emptyCache(),
      makeMessage({ id: "m1", senderId: "u1", createdAt: "2026-01-01T10:00:00Z" }),
    );
    expect(result?.pages[0]?.items).toHaveLength(1);
    expect(result?.pages[0]?.items[0]?.id).toBe("m1");
  });

  it("is idempotent for an existing id", () => {
    const message = makeMessage({ id: "m1", senderId: "u1", createdAt: "2026-01-01T10:00:00Z" });
    const once = addMessageToCache(emptyCache(), message);
    const twice = addMessageToCache(once, message);
    expect(twice?.pages[0]?.items).toHaveLength(1);
  });
});

describe("replaceTempMessage", () => {
  it("swaps an optimistic message for the server version", () => {
    const optimistic = makeMessage({
      id: "temp-1",
      tempId: "temp-1",
      senderId: "me",
      createdAt: "2026-01-01T10:00:00Z",
      deliveryState: "sending",
    });
    const cache = addMessageToCache(emptyCache(), optimistic);
    const server = makeMessage({ id: "real-1", senderId: "me", createdAt: "2026-01-01T10:00:00Z" });
    const result = replaceTempMessage(cache, "temp-1", server);
    expect(result?.pages[0]?.items[0]?.id).toBe("real-1");
    expect(result?.pages[0]?.items[0]?.tempId).toBe("temp-1");
  });
});

describe("markTempFailed", () => {
  it("flags an optimistic message as failed", () => {
    const optimistic = makeMessage({
      id: "temp-1",
      tempId: "temp-1",
      senderId: "me",
      createdAt: "2026-01-01T10:00:00Z",
      deliveryState: "sending",
    });
    const cache = addMessageToCache(emptyCache(), optimistic);
    const result = markTempFailed(cache, "temp-1");
    expect(result?.pages[0]?.items[0]?.deliveryState).toBe("failed");
  });
});

describe("applyDeliveryUpdate", () => {
  it("advances delivery state for the current user's messages", () => {
    const mine = makeMessage({
      id: "m1",
      senderId: "me",
      createdAt: "2026-01-01T10:00:00Z",
      deliveryState: "sent",
    });
    const theirs = makeMessage({ id: "m2", senderId: "u1", createdAt: "2026-01-01T10:01:00Z" });
    const cache: MessagesInfinite = {
      pages: [{ items: [mine, theirs], nextCursor: null }],
      pageParams: [null],
    };
    const result = applyDeliveryUpdate(cache, { currentUserId: "me", status: "read" });
    expect(result?.pages[0]?.items[0]?.deliveryState).toBe("read");
    expect(result?.pages[0]?.items[1]?.deliveryState).toBeUndefined();
  });
});
