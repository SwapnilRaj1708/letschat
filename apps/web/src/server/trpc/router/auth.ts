import { registerSchema } from "@letschat/validations";
import bcrypt from "bcryptjs";
import { signSocketToken } from "@/lib/socket-token";
import { protectedProcedure } from "../middleware";
import { createTRPCRouter, publicProcedure, TRPCError } from "../trpc";

export const authRouter = createTRPCRouter({
  /** Email/password sign-up. The actual login is performed by Auth.js. */
  register: publicProcedure.input(registerSchema).mutation(async ({ ctx, input }) => {
    const existing = await ctx.prisma.user.findUnique({ where: { email: input.email } });
    if (existing) {
      throw new TRPCError({
        code: "CONFLICT",
        message: "An account with this email already exists.",
      });
    }

    const passwordHash = await bcrypt.hash(input.password, 12);
    const user = await ctx.prisma.user.create({
      data: { email: input.email, name: input.name, passwordHash },
      select: { id: true, email: true, name: true },
    });

    return { id: user.id, email: user.email, name: user.name };
  }),

  /**
   * Mint a short-lived token the browser uses to authenticate with the
   * Socket.io server (signed with SOCKET_SERVER_SECRET).
   */
  socketToken: protectedProcedure.mutation(async ({ ctx }) => {
    const token = await signSocketToken(ctx.session.user.id);
    return { token };
  }),
});
