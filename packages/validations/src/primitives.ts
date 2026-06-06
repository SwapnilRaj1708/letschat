import { z } from "zod";

/** Prisma uses cuid (v1) primary keys. */
export const cuid = z.string().cuid("Invalid id");

/**
 * Strips control characters and trims whitespace. Applied to all free-text
 * user content before it is persisted (defense-in-depth against XSS / payload
 * smuggling — see blueprint Part 8 "Message Sanitization").
 */
// Matching control characters is the entire point here (we strip them), so the
// no-control-regex rule is intentionally disabled for this expression.
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;

export const sanitizedText = (max: number) =>
  z
    .string()
    .max(max, `Must be at most ${max} characters`)
    .transform((value) => value.trim().replace(CONTROL_CHARS, ""));
