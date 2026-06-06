import "server-only";
import webpush, { type PushSubscription } from "web-push";
import { env } from "./env";
import { logger } from "./logger";

let configured = false;

function ensureConfigured(): boolean {
  if (configured) return true;
  if (!env.WEB_PUSH_PUBLIC_KEY || !env.WEB_PUSH_PRIVATE_KEY) return false;
  webpush.setVapidDetails(
    env.WEB_PUSH_EMAIL ?? "mailto:admin@letschat.dev",
    env.WEB_PUSH_PUBLIC_KEY,
    env.WEB_PUSH_PRIVATE_KEY,
  );
  configured = true;
  return true;
}

export function isWebPushEnabled(): boolean {
  return Boolean(env.WEB_PUSH_PUBLIC_KEY && env.WEB_PUSH_PRIVATE_KEY);
}

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
}

/** Returns false (instead of throwing) when push is unconfigured or the send fails. */
export async function sendPushNotification(
  subscription: PushSubscription,
  payload: PushPayload,
): Promise<boolean> {
  if (!ensureConfigured()) return false;
  try {
    await webpush.sendNotification(subscription, JSON.stringify(payload));
    return true;
  } catch (error) {
    logger.warn("web-push send failed", { error: String(error) });
    return false;
  }
}
