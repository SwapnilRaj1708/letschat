# LetsChat

A production-grade, real-time **WhatsApp-style messaging app** built as a Turborepo monorepo.

Next.js 16 (App Router) + tRPC + Prisma/PostgreSQL on the web tier, a standalone
Express + Socket.io realtime server, and shared type/validation packages so the
HTTP and WebSocket tiers speak exactly the same language.

---

## Features

- **Realtime 1:1 and group chat** over Socket.io with an HTTP (tRPC) fallback.
- **Optimistic UI** — messages appear instantly and reconcile with the server ack.
- **Delivery & read receipts** (sent / delivered / read) with group fan-out semantics.
- **Typing indicators** and **online / last-seen presence** (multi-tab aware).
- **Cursor-paginated, virtualized** message history (TanStack Virtual).
- **Reactions, replies, edit, delete-for-everyone.**
- **Media & file uploads** via UploadThing (images, video, audio, documents).
- **Full-text message search** (PostgreSQL `tsvector` + GIN).
- **Auth.js v5** (Credentials + optional Google), protected routes via middleware.
- **Light / dark / system theme**, emoji picker, push-notification plumbing.
- First-class **TypeScript strict mode**, ESLint/Prettier, Vitest + Playwright,
  Husky + lint-staged + commitlint.

---

## Tech stack

| Area        | Choice |
| ----------- | ------ |
| Monorepo    | Turborepo, pnpm workspaces |
| Web         | Next.js 16, React 19, TypeScript, Tailwind CSS, shadcn/ui + Radix, Framer Motion |
| Client state| Zustand (UI/socket/typing/presence/prefs), TanStack Query (server state) |
| API         | tRPC v11, superjson |
| Auth        | Auth.js v5 (JWT sessions, Prisma adapter, Credentials + Google) |
| Realtime    | Express + Socket.io 4, optional Redis adapter |
| Database    | PostgreSQL via Prisma 6 |
| Ephemeral   | Redis (Upstash) for rate limiting, presence/typing, socket scaling |
| Uploads     | UploadThing |
| Tooling     | ESLint 9, Prettier 3, Vitest, React Testing Library, Playwright, Pino |

---

## Repository layout

```
letschat/
├─ apps/
│  ├─ web/                 # Next.js app (UI, tRPC API, Auth.js)
│  │  └─ src/
│  │     ├─ app/           # App Router: (auth) + (main) route groups, /api
│  │     ├─ components/    # ui/ (primitives), chat/, sidebar/, composer/, …
│  │     ├─ hooks/         # useSocket, useMessages, useSendMessage, …
│  │     ├─ lib/           # env, auth, trpc, socket, query-utils, utils
│  │     ├─ server/trpc/   # routers, context, middleware
│  │     └─ stores/        # Zustand stores
│  └─ ws-server/           # Express + Socket.io realtime server
│     └─ src/              # index, handlers/, middleware/, lib/, auth/
├─ packages/
│  ├─ db/                  # Prisma schema, client singleton, services, seed
│  ├─ types/               # enums, wire DTOs, socket event contracts
│  └─ validations/         # shared Zod schemas
├─ docs/architecture/      # blueprint + decision log
└─ turbo.json, pnpm-workspace.yaml, tsconfig.base.json, …
```

---

## Prerequisites

- **Node.js 22** (`.nvmrc`) and **pnpm 9+** (`npm i -g pnpm`).
- A **PostgreSQL** database (local or hosted, e.g. Neon/Supabase).
- Optional: a TCP **Redis** URL (Upstash) for multi-node scaling, UploadThing &
  Google OAuth credentials for those features.

---

## Quick start

```bash
# 1. Install all workspace dependencies
pnpm install

# 2. Configure environment (see the reference below)
cp apps/web/.env.example apps/web/.env
cp apps/ws-server/.env.example apps/ws-server/.env
#   then edit both files — at minimum set DATABASE_URL, AUTH_SECRET,
#   SOCKET_SERVER_SECRET (identical in both apps)

# 3. Generate the Prisma client
pnpm --filter @letschat/db db:generate

# 4. Create the schema, full-text-search trigger, and demo data
pnpm --filter @letschat/db db:push
pnpm --filter @letschat/db db:fts
pnpm --filter @letschat/db db:seed

# 5. Run everything (web on :3000, ws-server on :4000)
pnpm dev
```

Open <http://localhost:3000>. The seed creates demo users — sign in with
`alice@letschat.dev` / `password123` (see `packages/db/prisma/seed.ts`).

> **Generate secrets:** `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
> Use the output for `AUTH_SECRET` and `SOCKET_SERVER_SECRET`.

---

## Environment variables

### `apps/web/.env`

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | ✅ | PostgreSQL connection string |
| `AUTH_SECRET` | ✅ | Auth.js JWT/session encryption secret |
| `SOCKET_SERVER_SECRET` | ✅ | Signs the Socket.io JWT (match ws-server) |
| `NEXT_PUBLIC_SOCKET_URL` | ✅ | URL of the ws-server (e.g. `http://localhost:4000`) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | — | Enables Google login |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | — | Rate limiting, presence/typing |
| `UPLOADTHING_TOKEN` | — | Media/file uploads |
| `NEXT_PUBLIC_SENTRY_DSN` / `SENTRY_*` | — | Error monitoring |
| `WEB_PUSH_*` (VAPID) | — | Web push notifications |

### `apps/ws-server/.env`

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | ✅ | Same database as the web app |
| `SOCKET_SERVER_SECRET` | ✅ | Must match the web app |
| `PORT` | — | Listen port (default `4000`) |
| `WEB_ORIGIN` | — | CORS origin (default `http://localhost:3000`) |
| `REDIS_URL` | — | TCP Redis for the Socket.io adapter (multi-node) |

Most integrations are **optional** — the app boots and runs core chat with only
`DATABASE_URL`, `AUTH_SECRET`, `SOCKET_SERVER_SECRET`, and `NEXT_PUBLIC_SOCKET_URL`.

---

## Scripts

Run from the repo root (Turbo fans out to every workspace):

| Command | Description |
| --- | --- |
| `pnpm dev` | Run web + ws-server in watch mode |
| `pnpm build` | Build all apps/packages |
| `pnpm lint` | ESLint across the monorepo |
| `pnpm typecheck` | `tsc --noEmit` everywhere |
| `pnpm test` | Vitest unit/component tests |
| `pnpm format` | Prettier write |

Database (scoped to `@letschat/db`): `db:generate`, `db:push`, `db:migrate`,
`db:fts`, `db:seed`, `db:studio`. E2E: `pnpm --filter web test:e2e`.

---

## How it fits together

- **Sending a message:** `useSendMessage` adds an optimistic bubble → emits
  `send_message` → ws-server persists via `createChatMessage` (`@letschat/db`) and
  acks the sender → broadcasts `new_message` to the room → delivery/read updates
  flow back as `message_status_update`.
- **Shared contracts:** every payload shape lives in `@letschat/types`; messages
  are serialized by `toWireMessage` so tRPC and Socket.io are identical.
- **Auth for sockets:** the browser asks tRPC (`auth.socketToken`) for a
  short-lived HS256 JWT and presents it on the Socket.io handshake; the ws-server
  verifies it with the shared secret (decoupled from Auth.js internals).

See `docs/architecture/decisions.md` for the notable engineering decisions and
`docs/architecture/whatsapp-clone-blueprint.md` for the full blueprint.

---

## Deployment notes

- **Web** deploys to any Next.js host (e.g. Vercel). Set all `apps/web` env vars.
- **ws-server** runs as a long-lived Node process (Render/Railway/Fly/containers).
  Set `DATABASE_URL`, `SOCKET_SERVER_SECRET`, `WEB_ORIGIN`, and (for >1 instance)
  `REDIS_URL` so the Socket.io Redis adapter shares state across nodes.
- Point `NEXT_PUBLIC_SOCKET_URL` at the deployed ws-server and run
  `db:migrate:deploy` + `db:fts` against the production database.

---

## License

MIT — see the blueprint for portfolio/positioning context.
