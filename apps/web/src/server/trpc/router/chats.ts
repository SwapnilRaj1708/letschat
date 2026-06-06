import { markChatRead } from "@letschat/db";
import {
  chatIdSchema,
  createDirectChatSchema,
  createGroupChatSchema,
  markReadSchema,
} from "@letschat/validations";
import { chatProcedure, protectedProcedure } from "../middleware";
import { createTRPCRouter, TRPCError } from "../trpc";

const memberUserSelect = {
  id: true,
  name: true,
  username: true,
  avatarUrl: true,
  isOnline: true,
  lastSeenAt: true,
} as const;

export const chatsRouter = createTRPCRouter({
  /** Sidebar list: every active chat for the user, ordered pinned-first. */
  list: protectedProcedure.query(async ({ ctx }) => {
    const userId = ctx.session.user.id;
    const memberships = await ctx.prisma.chatMember.findMany({
      where: { userId, leftAt: null, isArchived: false },
      orderBy: [{ isPinned: "desc" }, { chat: { lastMessageAt: "desc" } }],
      include: {
        chat: {
          include: {
            members: {
              where: { leftAt: null },
              include: { user: { select: memberUserSelect } },
            },
            lastMessage: { select: { senderId: true } },
          },
        },
      },
    });

    return memberships.map((membership) => {
      const { chat } = membership;
      const other = chat.members.find((m) => m.userId !== userId)?.user ?? null;
      const isDirect = chat.type === "DIRECT";

      return {
        id: chat.id,
        type: chat.type,
        name: isDirect ? (other?.name ?? "Unknown") : (chat.name ?? "Group"),
        avatarUrl: isDirect ? (other?.avatarUrl ?? null) : chat.avatarUrl,
        otherUserId: isDirect ? (other?.id ?? null) : null,
        isOnline: isDirect ? (other?.isOnline ?? false) : false,
        lastSeenAt: isDirect ? (other?.lastSeenAt?.toISOString() ?? null) : null,
        memberCount: chat.members.length,
        lastMessagePreview: chat.lastMessagePreview,
        lastMessageAt: chat.lastMessageAt?.toISOString() ?? null,
        lastMessageSenderId: chat.lastMessage?.senderId ?? null,
        unreadCount: membership.unreadCount,
        isPinned: membership.isPinned,
        isMuted: membership.isMuted,
        isArchived: membership.isArchived,
      };
    });
  }),

  /** Full chat detail (header + member roster). */
  byId: chatProcedure.input(chatIdSchema).query(async ({ ctx, input }) => {
    const chat = await ctx.prisma.chat.findUnique({
      where: { id: input.chatId },
      include: {
        members: { where: { leftAt: null }, include: { user: { select: memberUserSelect } } },
      },
    });
    if (!chat) throw new TRPCError({ code: "NOT_FOUND" });

    const userId = ctx.session.user.id;
    const other = chat.members.find((m) => m.userId !== userId)?.user ?? null;
    const isDirect = chat.type === "DIRECT";

    return {
      id: chat.id,
      type: chat.type,
      name: isDirect ? (other?.name ?? "Unknown") : (chat.name ?? "Group"),
      description: chat.description,
      avatarUrl: isDirect ? (other?.avatarUrl ?? null) : chat.avatarUrl,
      otherUser: isDirect ? other : null,
      members: chat.members.map((m) => ({
        userId: m.userId,
        role: m.role,
        user: {
          ...m.user,
          lastSeenAt: m.user.lastSeenAt?.toISOString() ?? null,
        },
      })),
    };
  }),

  /** Open (or create) a 1:1 chat with another user. */
  createDirect: protectedProcedure
    .input(createDirectChatSchema)
    .mutation(async ({ ctx, input }) => {
      const userId = ctx.session.user.id;
      if (input.userId === userId) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "You cannot start a chat with yourself.",
        });
      }

      const other = await ctx.prisma.user.findFirst({
        where: { id: input.userId, deletedAt: null },
        select: { id: true },
      });
      if (!other) throw new TRPCError({ code: "NOT_FOUND", message: "User not found." });

      const existing = await ctx.prisma.chat.findFirst({
        where: {
          type: "DIRECT",
          AND: [{ members: { some: { userId } } }, { members: { some: { userId: other.id } } }],
        },
        select: { id: true },
      });
      if (existing) return { id: existing.id, created: false };

      const chat = await ctx.prisma.chat.create({
        data: {
          type: "DIRECT",
          members: { create: [{ userId }, { userId: other.id }] },
        },
        select: { id: true },
      });
      return { id: chat.id, created: true };
    }),

  /** Create a group chat owned by the caller. */
  createGroup: protectedProcedure.input(createGroupChatSchema).mutation(async ({ ctx, input }) => {
    const userId = ctx.session.user.id;
    const memberIds = [...new Set(input.memberIds.filter((id) => id !== userId))];

    const validMembers = await ctx.prisma.user.findMany({
      where: { id: { in: memberIds }, deletedAt: null },
      select: { id: true },
    });

    const chat = await ctx.prisma.chat.create({
      data: {
        type: "GROUP",
        name: input.name,
        description: input.description ?? null,
        members: {
          create: [
            { userId, role: "OWNER" },
            ...validMembers.map((m) => ({ userId: m.id, role: "MEMBER" as const })),
          ],
        },
      },
      select: { id: true },
    });
    return { id: chat.id };
  }),

  markRead: chatProcedure.input(markReadSchema).mutation(async ({ ctx, input }) => {
    await markChatRead(ctx.prisma, {
      chatId: input.chatId,
      userId: ctx.session.user.id,
      lastMessageId: input.lastMessageId,
    });
    return { success: true };
  }),

  togglePin: chatProcedure.input(chatIdSchema).mutation(async ({ ctx, input }) => {
    const next = !ctx.chatMember.isPinned;
    await ctx.prisma.chatMember.update({
      where: { chatId_userId: { chatId: input.chatId, userId: ctx.session.user.id } },
      data: { isPinned: next, pinnedAt: next ? new Date() : null },
    });
    return { isPinned: next };
  }),

  toggleArchive: chatProcedure.input(chatIdSchema).mutation(async ({ ctx, input }) => {
    const next = !ctx.chatMember.isArchived;
    await ctx.prisma.chatMember.update({
      where: { chatId_userId: { chatId: input.chatId, userId: ctx.session.user.id } },
      data: { isArchived: next },
    });
    return { isArchived: next };
  }),

  toggleMute: chatProcedure.input(chatIdSchema).mutation(async ({ ctx, input }) => {
    const next = !ctx.chatMember.isMuted;
    await ctx.prisma.chatMember.update({
      where: { chatId_userId: { chatId: input.chatId, userId: ctx.session.user.id } },
      data: { isMuted: next, muteUntil: null },
    });
    return { isMuted: next };
  }),

  leave: chatProcedure.input(chatIdSchema).mutation(async ({ ctx, input }) => {
    await ctx.prisma.chatMember.update({
      where: { chatId_userId: { chatId: input.chatId, userId: ctx.session.user.id } },
      data: { leftAt: new Date() },
    });
    return { success: true };
  }),
});
