import { z } from "zod";
import { cuid, sanitizedText } from "./primitives";

export const chatIdSchema = z.object({ chatId: cuid });
export type ChatIdInput = z.infer<typeof chatIdSchema>;

export const createDirectChatSchema = z.object({
  /** The other participant. The current user is taken from the session. */
  userId: cuid,
});
export type CreateDirectChatInput = z.infer<typeof createDirectChatSchema>;

export const createGroupChatSchema = z.object({
  name: sanitizedText(100).refine((value) => value.length > 0, "Group name is required"),
  description: sanitizedText(500).optional(),
  memberIds: z.array(cuid).min(1, "Add at least one member").max(256),
});
export type CreateGroupChatInput = z.infer<typeof createGroupChatSchema>;

export const listMessagesSchema = z.object({
  chatId: cuid,
  /** Opaque cursor (ISO timestamp of the oldest loaded message). */
  cursor: z.string().datetime().optional(),
  limit: z.number().int().min(1).max(50).default(30),
});
export type ListMessagesInput = z.infer<typeof listMessagesSchema>;

export const markReadSchema = z.object({
  chatId: cuid,
  lastMessageId: cuid,
});
export type MarkReadInput = z.infer<typeof markReadSchema>;

export const searchMessagesSchema = z.object({
  query: z.string().min(1, "Enter a search term").max(100),
  chatId: cuid.optional(),
  limit: z.number().int().min(1).max(50).default(20),
});
export type SearchMessagesInput = z.infer<typeof searchMessagesSchema>;
