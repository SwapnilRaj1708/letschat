import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import type { Session } from "next-auth";

export interface CreateContextOptions {
  headers: Headers;
  /** Allows tests to inject a session without going through Auth.js. */
  session?: Session | null;
}

/**
 * Builds the per-request tRPC context: the Prisma client, the resolved
 * Auth.js session, and the request headers (used for IP-based rate limiting).
 */
export async function createTRPCContext(opts: CreateContextOptions) {
  const session = opts.session !== undefined ? opts.session : await auth();
  return {
    prisma,
    session,
    headers: opts.headers,
  };
}

export type Context = Awaited<ReturnType<typeof createTRPCContext>>;
