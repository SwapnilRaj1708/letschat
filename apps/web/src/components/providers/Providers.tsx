"use client";

import { SessionProvider } from "next-auth/react";
import type { ReactNode } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { TRPCProvider } from "@/lib/trpc/provider";
import { SocketProvider } from "./SocketProvider";
import { ThemeProvider } from "./ThemeProvider";

/**
 * Application provider stack. Order matters: session → tRPC/query → theme →
 * tooltip → socket (which depends on session + tRPC for its auth token).
 */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <TRPCProvider>
        <ThemeProvider
          attribute="data-theme"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <TooltipProvider delayDuration={200}>
            <SocketProvider>{children}</SocketProvider>
            <Toaster richColors position="top-center" />
          </TooltipProvider>
        </ThemeProvider>
      </TRPCProvider>
    </SessionProvider>
  );
}
