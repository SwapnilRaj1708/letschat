import { createCallerFactory, createTRPCRouter } from "../trpc";
import { authRouter } from "./auth";
import { chatsRouter } from "./chats";
import { messagesRouter } from "./messages";
import { notificationsRouter } from "./notifications";
import { searchRouter } from "./search";
import { usersRouter } from "./users";

export const appRouter = createTRPCRouter({
  auth: authRouter,
  users: usersRouter,
  chats: chatsRouter,
  messages: messagesRouter,
  search: searchRouter,
  notifications: notificationsRouter,
});

export type AppRouter = typeof appRouter;

/** Server-side caller factory (used by tests and RSC data loading). */
export const createCaller = createCallerFactory(appRouter);
