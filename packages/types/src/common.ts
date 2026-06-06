/**
 * Framework-agnostic enums mirrored from the Prisma schema.
 *
 * Declared as `const` tuples so they can drive both TypeScript unions and Zod
 * `z.enum(...)` validators without importing Prisma into shared packages.
 */

export const MESSAGE_TYPES = [
  "TEXT",
  "IMAGE",
  "VIDEO",
  "AUDIO",
  "DOCUMENT",
  "STICKER",
  "LOCATION",
  "CONTACT_CARD",
  "SYSTEM",
] as const;
export type MessageTypeValue = (typeof MESSAGE_TYPES)[number];

export const ATTACHMENT_TYPES = ["IMAGE", "VIDEO", "AUDIO", "DOCUMENT", "STICKER"] as const;
export type AttachmentTypeValue = (typeof ATTACHMENT_TYPES)[number];

export const DELIVERY_STATUSES = ["SENT", "DELIVERED", "READ"] as const;
export type DeliveryStatusValue = (typeof DELIVERY_STATUSES)[number];

export const CHAT_TYPES = ["DIRECT", "GROUP"] as const;
export type ChatTypeValue = (typeof CHAT_TYPES)[number];

export const MEMBER_ROLES = ["MEMBER", "ADMIN", "OWNER"] as const;
export type MemberRoleValue = (typeof MEMBER_ROLES)[number];

/**
 * Client-side delivery state machine. Extends the persisted {@link DeliveryStatusValue}
 * with optimistic UI states that never reach the database.
 */
export type MessageDeliveryState = "sending" | "sent" | "delivered" | "read" | "failed";

/** Generic acknowledgement envelope used by Socket.io request/response events. */
export type SocketAck<TData = void> =
  | { success: true; data: TData }
  | { success: false; error: string };
