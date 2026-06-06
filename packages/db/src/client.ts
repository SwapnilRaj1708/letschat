import { PrismaClient } from "@prisma/client";

/**
 * Prisma client singleton.
 *
 * In development Next.js / tsx hot-reloads re-evaluate modules, which would
 * otherwise spawn a new PrismaClient (and a new connection pool) on every
 * reload and exhaust database connections. Caching on `globalThis` prevents
 * that while still creating exactly one client in production.
 */
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma: PrismaClient =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export type Database = typeof prisma;
