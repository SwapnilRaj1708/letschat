/**
 * Re-export of the shared Zod schemas (the blueprint's `lib/validations.ts`).
 * Keeping a single barrel here means feature code imports from `@/lib/validations`
 * while the schemas themselves live in the shared `@letschat/validations` package
 * (also consumed by the ws-server).
 */
export * from "@letschat/validations";
