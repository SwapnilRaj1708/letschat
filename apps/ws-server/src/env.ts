import { z } from "zod";

const schema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  SOCKET_SERVER_SECRET: z.string().min(1, "SOCKET_SERVER_SECRET is required"),
  WEB_ORIGIN: z.string().default("http://localhost:3000"),
  REDIS_URL: z.string().optional(),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`).join("\n");
  throw new Error(`Invalid ws-server environment:\n${issues}`);
}

export const env = parsed.data;
export type Env = typeof env;
