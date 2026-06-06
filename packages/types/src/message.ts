import type {
  AttachmentTypeValue,
  DeliveryStatusValue,
  MessageDeliveryState,
  MessageTypeValue,
} from "./common";

/** Minimal user shape attached to wire payloads (avoids leaking private fields). */
export interface WireUserSummary {
  id: string;
  name: string;
  username: string | null;
  avatarUrl: string | null;
}

export interface WireAttachment {
  id: string;
  type: AttachmentTypeValue;
  url: string;
  key: string;
  filename: string | null;
  mimeType: string;
  size: number;
  width: number | null;
  height: number | null;
  duration: number | null;
  thumbnailUrl: string | null;
  blurhash: string | null;
}

export interface WireReaction {
  emoji: string;
  userId: string;
}

export interface WireReplyPreview {
  id: string;
  senderId: string;
  senderName: string;
  content: string | null;
  type: MessageTypeValue;
}

/**
 * Canonical message shape transmitted over Socket.io and returned by tRPC.
 * Dates are ISO-8601 strings because Socket.io serializes with JSON.
 */
export interface WireMessage {
  id: string;
  /** Client-generated idempotency key, echoed back on the ack to reconcile optimistic inserts. */
  tempId?: string;
  chatId: string;
  senderId: string;
  sender?: WireUserSummary;
  type: MessageTypeValue;
  content: string | null;
  replyToId: string | null;
  replyTo: WireReplyPreview | null;
  forwardedFromId: string | null;
  isEdited: boolean;
  editedAt: string | null;
  deletedAt: string | null;
  deletedForAll: boolean;
  isSystem: boolean;
  systemAction: string | null;
  createdAt: string;
  attachments: WireAttachment[];
  reactions: WireReaction[];
  /** Aggregate delivery state for messages the current user sent. */
  deliveryState?: MessageDeliveryState;
}

export interface MessageStatusUpdatePayload {
  chatId: string;
  /** All messages up to and including this id should adopt {@link status}. */
  lastMessageId: string;
  userId: string;
  status: DeliveryStatusValue;
}
