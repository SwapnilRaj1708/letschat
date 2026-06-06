import { createChatMessage, messageInclude, toWireMessage } from "@letschat/db";
import {
  cuid,
  listMessagesSchema,
  messageContentSchema,
  sendMessageSchema,
} from "@letschat/validations";
import { z } from "zod";
import { chatProcedure } from "../middleware";
import { createTRPCRouter, TRPCError } from "../trpc";

export const messagesRouter = createTRPCRouter({
  /** Cursor-based history (newest-first pages). */
  list: chatProcedure.input(listMessagesSchema).query(async ({ ctx, input }) => {
    const messages = await ctx.prisma.message.findMany({
      where: {
        chatId: input.chatId,
        OR: [{ deletedAt: null }, { deletedForAll: true }],
        ...(input.cursor ? { createdAt: { lt: new Date(input.cursor) } } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: input.limit + 1,
      include: messageInclude,
    });

    let nextCursor: string | null = null;
    if (messages.length > input.limit) {
      const extra = messages.pop()!;
      nextCursor = extra.createdAt.toISOString();
    }

    return {
      items: messages.map((m) => toWireMessage(m, { currentUserId: ctx.session.user.id })),
      nextCursor,
    };
  }),

  /**
   * HTTP fallback for sending (the realtime path is the Socket.io server).
   * Used by tests and when the socket is unavailable.
   */
  send: chatProcedure.input(sendMessageSchema).mutation(async ({ ctx, input }) => {
    const message = await createChatMessage(ctx.prisma, {
      chatId: input.chatId,
      senderId: ctx.session.user.id,
      type: input.type,
      content: input.content ?? null,
      replyToId: input.replyToId ?? null,
      attachments: input.attachments?.map((a) => ({
        type: a.type,
        url: a.url,
        key: a.key,
        filename: a.filename ?? null,
        mimeType: a.mimeType,
        size: a.size,
        width: a.width ?? null,
        height: a.height ?? null,
        duration: a.duration ?? null,
        thumbnailUrl: a.thumbnailUrl ?? null,
        blurhash: a.blurhash ?? null,
      })),
    });
    return toWireMessage(message, { currentUserId: ctx.session.user.id, tempId: input.tempId });
  }),

  edit: chatProcedure
    .input(z.object({ chatId: cuid, messageId: cuid, content: messageContentSchema }))
    .mutation(async ({ ctx, input }) => {
      const message = await ctx.prisma.message.findUnique({
        where: { id: input.messageId },
        select: { senderId: true, chatId: true, content: true },
      });
      if (!message || message.chatId !== input.chatId) throw new TRPCError({ code: "NOT_FOUND" });
      if (message.senderId !== ctx.session.user.id) throw new TRPCError({ code: "FORBIDDEN" });

      const updated = await ctx.prisma.message.update({
        where: { id: input.messageId },
        data: {
          content: input.content,
          editedContent: message.content,
          isEdited: true,
          editedAt: new Date(),
        },
        include: messageInclude,
      });
      return toWireMessage(updated, { currentUserId: ctx.session.user.id });
    }),

  delete: chatProcedure
    .input(z.object({ chatId: cuid, messageId: cuid, forEveryone: z.boolean().default(false) }))
    .mutation(async ({ ctx, input }) => {
      const message = await ctx.prisma.message.findUnique({
        where: { id: input.messageId },
        select: { senderId: true, chatId: true },
      });
      if (!message || message.chatId !== input.chatId) throw new TRPCError({ code: "NOT_FOUND" });
      if (input.forEveryone && message.senderId !== ctx.session.user.id) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only the sender can delete for everyone.",
        });
      }

      await ctx.prisma.message.update({
        where: { id: input.messageId },
        data: input.forEveryone
          ? { deletedForAll: true, deletedAt: new Date(), content: null }
          : { deletedAt: new Date() },
      });
      return { success: true, forEveryone: input.forEveryone };
    }),

  addReaction: chatProcedure
    .input(z.object({ chatId: cuid, messageId: cuid, emoji: z.string().min(1).max(16) }))
    .mutation(async ({ ctx, input }) => {
      await ctx.prisma.reaction.upsert({
        where: {
          messageId_userId_emoji: {
            messageId: input.messageId,
            userId: ctx.session.user.id,
            emoji: input.emoji,
          },
        },
        create: { messageId: input.messageId, userId: ctx.session.user.id, emoji: input.emoji },
        update: {},
      });
      return { success: true };
    }),

  removeReaction: chatProcedure
    .input(z.object({ chatId: cuid, messageId: cuid, emoji: z.string().min(1).max(16) }))
    .mutation(async ({ ctx, input }) => {
      await ctx.prisma.reaction.deleteMany({
        where: { messageId: input.messageId, userId: ctx.session.user.id, emoji: input.emoji },
      });
      return { success: true };
    }),
});
