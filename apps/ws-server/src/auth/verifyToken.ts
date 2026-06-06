import { jwtVerify } from "jose";
import { env } from "../env";

const secret = new TextEncoder().encode(env.SOCKET_SERVER_SECRET);

/**
 * Verify the short-lived HS256 token minted by the web app's tRPC endpoint.
 * Returns the authenticated user id (the JWT `sub` claim).
 */
export async function verifySocketToken(token: string): Promise<string> {
  const { payload } = await jwtVerify(token, secret, { algorithms: ["HS256"] });
  if (!payload.sub) throw new Error("Token missing subject");
  return payload.sub;
}
