import NextAuth from "next-auth";
import { authConfig } from "@/lib/auth.config";

export default NextAuth(authConfig).auth;

export const config = {
  // Run on every route except Next internals, static assets, and API routes
  // (which perform their own auth). The `authorized` callback in auth.config
  // enforces the redirect rules.
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
