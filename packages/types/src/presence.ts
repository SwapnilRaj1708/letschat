export type PresenceStatus = "online" | "offline";

export interface PresencePayload {
  userId: string;
  status: PresenceStatus;
  /** ISO timestamp of last activity; null when the user hides "last seen". */
  lastSeenAt: string | null;
}

export interface TypingPayload {
  chatId: string;
  userId: string;
  isTyping: boolean;
}
