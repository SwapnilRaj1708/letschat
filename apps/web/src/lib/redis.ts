import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { env } from "./env";

/**
 * Upstash Redis (HTTP) client. Optional in local dev — when the REST URL/token
 * are missing, `redis` is null and all rate limiters fail open so the app keeps
 * working without Redis configured.
 */
export const redis: Redis | null =
  env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN
    ? new Redis({
        url: env.UPSTASH_REDIS_REST_URL,
        token: env.UPSTASH_REDIS_REST_TOKEN,
      })
    : null;

export const isRedisEnabled = redis !== null;

function createLimiter(limiter: ReturnType<typeof Ratelimit.slidingWindow>, prefix: string) {
  if (!redis) return null;
  return new Ratelimit({ redis, limiter, prefix, analytics: false });
}

/** Tiered rate limiters from the blueprint (Part 8). Null when Redis is off. */
export const rateLimiters = {
  api: createLimiter(Ratelimit.slidingWindow(100, "1 m"), "rl:api"),
  message: createLimiter(Ratelimit.slidingWindow(60, "1 m"), "rl:msg"),
  upload: createLimiter(Ratelimit.fixedWindow(10, "1 m"), "rl:upload"),
} as const;

export type RateLimiterKind = keyof typeof rateLimiters;

/**
 * Returns true if the action is allowed. Fails open (allowed) when Redis is
 * not configured so local development never gets blocked.
 */
export async function checkRateLimit(kind: RateLimiterKind, identifier: string): Promise<boolean> {
  const limiter = rateLimiters[kind];
  if (!limiter) return true;
  const { success } = await limiter.limit(identifier);
  return success;
}

/** Redis key helpers — keep web + ws-server in lock-step. */
export const redisKeys = {
  presence: (userId: string) => `presence:${userId}`,
  typing: (chatId: string, userId: string) => `typing:${chatId}:${userId}`,
} as const;

export const PRESENCE_TTL_SECONDS = 60;
export const TYPING_TTL_SECONDS = 6;
