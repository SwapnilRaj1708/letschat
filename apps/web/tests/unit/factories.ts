import type { WireMessage } from "@letschat/types";

/** Minimal WireMessage factory for tests. */
export function makeMessage(
  over: Partial<WireMessage> & { id: string; senderId: string; createdAt: string },
): WireMessage {
  return {
    chatId: "chat_1",
    type: "TEXT",
    content: "hello",
    replyToId: null,
    replyTo: null,
    forwardedFromId: null,
    isEdited: false,
    editedAt: null,
    deletedAt: null,
    deletedForAll: false,
    isSystem: false,
    systemAction: null,
    attachments: [],
    reactions: [],
    ...over,
  };
}
