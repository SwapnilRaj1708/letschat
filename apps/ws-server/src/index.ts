import "dotenv/config";
import { createServer } from "node:http";
import express from "express";
import { Server } from "socket.io";
import { env } from "./env";
import { registerHandlers } from "./handlers";
import { PresenceService } from "./lib/presence";
import { setupAdapter } from "./lib/redis";
import { logger } from "./logger";
import { createAuthMiddleware } from "./middleware/auth";
import { createRateLimiter } from "./middleware/rateLimit";
import type { AppServer } from "./types";

async function main(): Promise<void> {
  const app = express();
  app.disable("x-powered-by");
  app.get("/health", (_req, res) => {
    res.json({ status: "ok", uptime: process.uptime() });
  });

  const httpServer = createServer(app);
  const io: AppServer = new Server(httpServer, {
    cors: { origin: env.WEB_ORIGIN, credentials: true },
    transports: ["websocket", "polling"],
    pingInterval: 25_000,
    pingTimeout: 20_000,
  });

  await setupAdapter(io);

  const presence = new PresenceService();

  io.use(createAuthMiddleware());
  io.use(createRateLimiter());

  io.on("connection", (socket) => {
    registerHandlers(io, socket, { presence });
  });

  httpServer.listen(env.PORT, () => {
    logger.info({ port: env.PORT, origin: env.WEB_ORIGIN }, "ws-server listening");
  });

  const shutdown = (signal: string) => {
    logger.info({ signal }, "shutting down");
    io.close(() => httpServer.close(() => process.exit(0)));
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

main().catch((error) => {
  logger.error({ err: error }, "fatal error during startup");
  process.exit(1);
});
