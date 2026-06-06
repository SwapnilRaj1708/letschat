import { withSentryConfig } from "@sentry/nextjs";
import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-DNS-Prefetch-Control", value: "on" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(self), microphone=(self), geolocation=()",
  },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,

  // Internal workspace packages ship raw TypeScript and must be transpiled.
  transpilePackages: ["@letschat/types", "@letschat/validations", "@letschat/db"],

  // Keep native / server-only deps out of the client + server bundles.
  serverExternalPackages: ["@prisma/client", "bcryptjs", "web-push"],

  images: {
    remotePatterns: [
      { protocol: "https", hostname: "api.dicebear.com" },
      { protocol: "https", hostname: "utfs.io" },
      { protocol: "https", hostname: "*.ufs.sh" },
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "avatars.githubusercontent.com" },
    ],
  },

  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },

  // Type checking runs as a dedicated CI step (`turbo run typecheck`). ESLint is
  // also a standalone step — Next 16 removed the built-in `next lint` integration
  // (and the `eslint` config key), so there is nothing to disable here.
  typescript: { ignoreBuildErrors: false },
};

/**
 * Sentry wraps the config to inject instrumentation + (optionally) upload source
 * maps. Source-map upload only runs when SENTRY_AUTH_TOKEN is present, so the
 * build works with zero Sentry configuration. Set NEXT_PUBLIC_SENTRY_DISABLE=1
 * to bypass the wrapper entirely.
 */
const config: NextConfig =
  process.env.NEXT_PUBLIC_SENTRY_DISABLE === "1"
    ? nextConfig
    : withSentryConfig(nextConfig, {
        org: process.env.SENTRY_ORG,
        project: process.env.SENTRY_PROJECT,
        authToken: process.env.SENTRY_AUTH_TOKEN,
        silent: !process.env.CI,
        widenClientFileUpload: true,
        disableLogger: true,
        tunnelRoute: "/monitoring",
      });

export default config;
