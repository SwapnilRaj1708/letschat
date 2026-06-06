import type { AppRouter } from "@/server/trpc/router/_app";
import { createTRPCReact } from "@trpc/react-query";

/** Strongly-typed tRPC React hooks (`trpc.chats.list.useQuery()` etc.). */
export const trpc = createTRPCReact<AppRouter>();
