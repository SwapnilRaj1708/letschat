/**
 * Shared socket event contracts. Re-exported from `@letschat/types` so the
 * client and the ws-server are guaranteed to agree on every event signature.
 */
export type {
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData,
  SendMessagePayload,
  SendAttachmentInput,
  MarkReadPayload,
  ReactionPayload,
  DeleteMessagePayload,
  ChatReadPayload,
  MessageStatusUpdatePayload,
  PresencePayload,
  TypingPayload,
  WireMessage,
} from "@letschat/types";
export { rooms, SOCKET_NAMESPACES } from "@letschat/types";
