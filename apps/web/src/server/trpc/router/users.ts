import { searchUsersSchema, updatePrivacySchema, updateProfileSchema } from "@letschat/validations";
import { z } from "zod";
import { protectedProcedure } from "../middleware";
import { createTRPCRouter, TRPCError } from "../trpc";

const publicUserSelect = {
  id: true,
  name: true,
  username: true,
  avatarUrl: true,
  about: true,
  isOnline: true,
  lastSeenAt: true,
} as const;

export const usersRouter = createTRPCRouter({
  me: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.prisma.user.findUnique({
      where: { id: ctx.session.user.id },
      select: {
        ...publicUserSelect,
        email: true,
        phoneNumber: true,
        lastSeenVisibility: true,
        profilePhotoVisible: true,
        aboutVisible: true,
      },
    });
    if (!user) throw new TRPCError({ code: "NOT_FOUND" });
    return user;
  }),

  byId: protectedProcedure
    .input(z.object({ userId: z.string().cuid() }))
    .query(async ({ ctx, input }) => {
      const user = await ctx.prisma.user.findFirst({
        where: { id: input.userId, deletedAt: null },
        select: publicUserSelect,
      });
      if (!user) throw new TRPCError({ code: "NOT_FOUND" });
      return user;
    }),

  search: protectedProcedure.input(searchUsersSchema).query(async ({ ctx, input }) => {
    const term = input.query.trim();
    return ctx.prisma.user.findMany({
      where: {
        deletedAt: null,
        id: { not: ctx.session.user.id },
        OR: [
          { name: { contains: term, mode: "insensitive" } },
          { username: { contains: term, mode: "insensitive" } },
          { email: { contains: term, mode: "insensitive" } },
        ],
      },
      select: publicUserSelect,
      take: 20,
    });
  }),

  updateProfile: protectedProcedure.input(updateProfileSchema).mutation(async ({ ctx, input }) => {
    if (input.username) {
      const taken = await ctx.prisma.user.findFirst({
        where: { username: input.username, id: { not: ctx.session.user.id } },
        select: { id: true },
      });
      if (taken) throw new TRPCError({ code: "CONFLICT", message: "Username is taken." });
    }
    return ctx.prisma.user.update({
      where: { id: ctx.session.user.id },
      data: input,
      select: publicUserSelect,
    });
  }),

  updatePrivacy: protectedProcedure.input(updatePrivacySchema).mutation(async ({ ctx, input }) => {
    return ctx.prisma.user.update({
      where: { id: ctx.session.user.id },
      data: input,
      select: {
        lastSeenVisibility: true,
        profilePhotoVisible: true,
        aboutVisible: true,
      },
    });
  }),
});
