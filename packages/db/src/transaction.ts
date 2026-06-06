/**
 * Interactive transaction limits for remote/pooled Postgres (Prisma Postgres, Neon).
 * Prisma's default 5s timeout is too tight when RTT + nested creates exceed ~5s.
 */
export const interactiveTxOptions = {
  maxWait: 10_000,
  timeout: 20_000,
} as const;
