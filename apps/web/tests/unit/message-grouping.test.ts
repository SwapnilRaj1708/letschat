import { describe, expect, it } from "vitest";
import { groupMessages } from "@/lib/message-grouping";
import { makeMessage } from "./factories";

describe("groupMessages", () => {
  it("inserts a date separator before the first message", () => {
    const rows = groupMessages(
      [makeMessage({ id: "m1", senderId: "u1", createdAt: "2026-01-01T10:00:00Z" })],
      {
        currentUserId: "me",
      },
    );
    expect(rows[0]).toMatchObject({ kind: "date" });
    expect(rows[1]).toMatchObject({ kind: "message" });
  });

  it("groups consecutive messages from the same sender", () => {
    const rows = groupMessages(
      [
        makeMessage({ id: "m1", senderId: "u1", createdAt: "2026-01-01T10:00:00Z" }),
        makeMessage({ id: "m2", senderId: "u1", createdAt: "2026-01-01T10:01:00Z" }),
      ],
      { currentUserId: "me" },
    );
    const messages = rows.filter((r) => r.kind === "message");
    expect(messages).toHaveLength(2);
    expect(messages[0]).toMatchObject({ isFirstInGroup: true, isLastInGroup: false });
    expect(messages[1]).toMatchObject({ isFirstInGroup: false, isLastInGroup: true });
  });

  it("shows an avatar only for the first inbound message in a run", () => {
    const rows = groupMessages(
      [
        makeMessage({ id: "m1", senderId: "u1", createdAt: "2026-01-01T10:00:00Z" }),
        makeMessage({ id: "m2", senderId: "me", createdAt: "2026-01-01T10:06:00Z" }),
      ],
      { currentUserId: "me" },
    );
    const messages = rows.filter((r) => r.kind === "message");
    expect(messages[0]).toMatchObject({ showAvatar: true });
    expect(messages[1]).toMatchObject({ showAvatar: false });
  });
});
