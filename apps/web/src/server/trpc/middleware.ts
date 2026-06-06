import { z } from "zod";
import { checkRateLimit } from "@/lib/redis";
import { middleware, publicProcedure, TRPCError } from "./trpc";

/** Require an authenticated session and narrow `ctx.session` to non-null. */
const enforceAuth = middleware(async ({ ctx, next }) => {
  if (!ctx.session?.user?.id) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "You must be signed in." });
  }
  return next({ ctx: { session: ctx.session } });
});

/** Sliding-window rate limit per user (fails open when Redis is unconfigured). */
const enforceRateLimit = middleware(async ({ ctx, next }) => {
  const identifier = ctx.session?.user?.id ?? "anonymous";
  const allowed = await checkRateLimit("api", identifier);
  if (!allowed) {
    throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Slow down a little." });
  }
  return next();
});

const chatIdInput = z.object({ chatId: z.string() });

/** Verify the caller is an active member of the chat referenced by `input.chatId`. */
const enforceChatMembership = middleware(async ({ ctx, next, getRawInput }) => {
  if (!ctx.session?.user?.id) {
    throw new TRPCError({ code: "UNAUTHORIZED" });
  }
  const parsed = chatIdInput.safeParse(await getRawInput());
  if (!parsed.success) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "A chatId is required." });
  }
  const member = await ctx.prisma.chatMember.findUnique({
    where: { chatId_userId: { chatId: parsed.data.chatId, userId: ctx.session.user.id } },
  });
  if (!member || member.leftAt) {
    throw new TRPCError({ code: "FORBIDDEN", message: "You are not a member of this chat." });
  }
  return next({ ctx: { chatMember: member } });
});

/** Logged-in + rate-limited. */
export const protectedProcedure = publicProcedure.use(enforceAuth).use(enforceRateLimit);

/**
 * Logged-in + rate-limited + proven membership of `input.chatId`. The resolver
 * additionally receives `ctx.chatMember`.
 */
export const chatProcedure = protectedProcedure.use(enforceChatMembership);
