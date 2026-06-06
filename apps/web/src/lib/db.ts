/**
 * Prisma client for the web app.
 *
 * The schema + client live in the shared `@letschat/db` package so the
 * Next.js app and the Socket.io server use one source of truth. This module
 * is the blueprint's `lib/db.ts` entry point — a thin re-export.
 */
export { prisma } from "@letschat/db";
export type { Database } from "@letschat/db";
