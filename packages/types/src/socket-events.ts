import type { AttachmentTypeValue, MessageTypeValue, SocketAck } from "./common";
import type { MessageStatusUpdatePayload, WireMessage } from "./message";
import type { PresencePayload, TypingPayload } from "./presence";

/**
 * Logical Socket.io namespaces from the blueprint. We multiplex chat and
 * presence events over a single authenticated connection (Socket.io already
 * shares one transport across namespaces) and route by event name + rooms,
 * keeping handler files modular without paying for extra connections.
 */
export const SOCKET_NAMESPACES = {
  chat: "/chat",
  presence: "/presence",
} as const;

/** Room name helpers — keep client and server in lock-step. */
export const rooms = {
  chat: (chatId: string): string => `chat:${chatId}`,
  user: (userId: string): string => `user:${userId}`,
} as const;

export interface SendAttachmentInput {
  type: AttachmentTypeValue;
  url: string;
  key: string;
  filename?: string | null;
  mimeType: string;
  size: number;
  width?: number | null;
  height?: number | null;
  duration?: number | null;
  thumbnailUrl?: string | null;
  blurhash?: string | null;
}

export interface SendMessagePayload {
  chatId: string;
  /** Client idempotency key — prevents duplicate inserts on reconnect. */
  tempId: string;
  type: MessageTypeValue;
  content?: string | null;
  replyToId?: string | null;
  attachments?: SendAttachmentInput[];
}

export interface MarkReadPayload {
  chatId: string;
  lastMessageId: string;
}

export interface ReactionPayload {
  messageId: string;
  chatId: string;
  emoji: string;
  userId: string;
}

export interface DeleteMessagePayload {
  messageId: string;
  chatId: string;
  forEveryone: boolean;
}

export interface ChatReadPayload {
  chatId: string;
  userId: string;
  lastReadMessageId: string;
}

/** Events emitted by the server and consumed by the browser client. */
export interface ServerToClientEvents {
  new_message: (message: WireMessage) => void;
  message_status_update: (payload: MessageStatusUpdatePayload) => void;
  user_typing: (payload: TypingPayload) => void;
  presence_update: (payload: PresencePayload) => void;
  message_deleted: (payload: { messageId: string; chatId: string; deletedForAll: boolean }) => void;
  reaction_added: (payload: ReactionPayload) => void;
  reaction_removed: (payload: ReactionPayload) => void;
  chat_read: (payload: ChatReadPayload) => void;
  error: (payload: { message: string }) => void;
}

/** Events emitted by the browser client and consumed by the server. */
export interface ClientToServerEvents {
  join_chat: (chatId: string) => void;
  leave_chat: (chatId: string) => void;
  send_message: (payload: SendMessagePayload, ack: (res: SocketAck<WireMessage>) => void) => void;
  typing_start: (payload: { chatId: string }) => void;
  typing_stop: (payload: { chatId: string }) => void;
  mark_read: (payload: MarkReadPayload) => void;
  add_reaction: (payload: { messageId: string; chatId: string; emoji: string }) => void;
  remove_reaction: (payload: { messageId: string; chatId: string; emoji: string }) => void;
  delete_message: (payload: DeleteMessagePayload) => void;
  heartbeat: () => void;
  sync_messages: (
    payload: { chatId: string; afterId?: string },
    ack: (res: SocketAck<WireMessage[]>) => void,
  ) => void;
}

/** Reserved for multi-node Socket.io (Redis adapter) server-to-server events. */
export interface InterServerEvents {
  ping: () => void;
}

/** Per-connection data populated by the auth middleware. */
export interface SocketData {
  userId: string;
}
