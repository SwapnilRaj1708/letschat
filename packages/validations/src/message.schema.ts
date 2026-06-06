import { ATTACHMENT_TYPES, MESSAGE_TYPES } from "@letschat/types";
import { z } from "zod";
import { cuid, sanitizedText } from "./primitives";

export const messageTypeSchema = z.enum(MESSAGE_TYPES);
export const attachmentTypeSchema = z.enum(ATTACHMENT_TYPES);

/** Free-text body / caption. Capped at 4096 chars per the blueprint. */
export const messageContentSchema = sanitizedText(4096);

export const sendAttachmentSchema = z.object({
  type: attachmentTypeSchema,
  url: z.string().url(),
  key: z.string().min(1),
  filename: z.string().max(255).nullable().optional(),
  mimeType: z.string().min(1),
  size: z.number().int().nonnegative(),
  width: z.number().int().positive().nullable().optional(),
  height: z.number().int().positive().nullable().optional(),
  duration: z.number().int().nonnegative().nullable().optional(),
  thumbnailUrl: z.string().url().nullable().optional(),
  blurhash: z.string().max(64).nullable().optional(),
});
export type SendAttachmentInput = z.infer<typeof sendAttachmentSchema>;

export const sendMessageSchema = z
  .object({
    chatId: cuid,
    tempId: z.string().min(1).max(100),
    type: messageTypeSchema.default("TEXT"),
    content: messageContentSchema.nullable().optional(),
    replyToId: cuid.nullable().optional(),
    attachments: z.array(sendAttachmentSchema).max(10).optional(),
  })
  .refine((data) => Boolean(data.content?.trim()) || (data.attachments?.length ?? 0) > 0, {
    message: "A message must have text or at least one attachment",
    path: ["content"],
  });
export type SendMessageInput = z.infer<typeof sendMessageSchema>;

export const editMessageSchema = z.object({
  messageId: cuid,
  content: messageContentSchema,
});
export type EditMessageInput = z.infer<typeof editMessageSchema>;

export const deleteMessageSchema = z.object({
  messageId: cuid,
  forEveryone: z.boolean().default(false),
});
export type DeleteMessageInput = z.infer<typeof deleteMessageSchema>;

export const reactionSchema = z.object({
  messageId: cuid,
  emoji: z.string().min(1).max(16),
});
export type ReactionInput = z.infer<typeof reactionSchema>;
