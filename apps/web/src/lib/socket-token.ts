import "server-only";
import { SignJWT } from "jose";
import { env } from "./env";

const TTL_SECONDS = 60 * 60; // 1 hour — the client refreshes on reconnect.

/**
 * Mint a short-lived HS256 JWT for the standalone Socket.io server.
 *
 * Auth.js v5 session tokens are *encrypted* (JWE), so they can't be verified
 * with a plain `jwtVerify`. Instead the authenticated browser asks tRPC for
 * this dedicated token signed with SOCKET_SERVER_SECRET (shared with the
 * ws-server), keeping the realtime tier fully decoupled from NextAuth internals.
 */
export async function signSocketToken(userId: string): Promise<string> {
  if (!env.SOCKET_SERVER_SECRET) {
    throw new Error(
      "SOCKET_SERVER_SECRET is not configured — set it in apps/web and apps/ws-server.",
    );
  }
  const secret = new TextEncoder().encode(env.SOCKET_SERVER_SECRET);
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${TTL_SECONDS}s`)
    .sign(secret);
}
