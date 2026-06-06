# Architecture Decision Log

This document records the engineering decisions made while bootstrapping the
codebase where the blueprint left room for interpretation. Each entry states the
context, the decision, and the rationale. The blueprint remains the source of
truth; these notes explain *how* it was realized.

---

## ADR-001 — Centralize Prisma in `packages/db`

**Context.** Both `apps/web` (tRPC) and `apps/ws-server` (Socket.io) need the same
Prisma client, schema, and message-shaping logic.

**Decision.** A single `@letschat/db` package owns `schema.prisma`, the
`PrismaClient` singleton, the wire mappers (`messageInclude`, `toWireMessage`,
`aggregateDeliveryState`), and the core services (`createChatMessage`,
`markChatRead`). Both apps import from it.

**Rationale.** One schema, one generated client, zero drift between the HTTP and
WebSocket tiers. Message persistence logic exists exactly once, so a message
created over tRPC and one created over Socket.io are byte-for-byte identical.

---

## ADR-002 — Single authenticated Socket.io connection with room-based routing

**Context.** The blueprint sketches several Socket.io namespaces (chat, presence,
typing).

**Decision.** Use **one** authenticated connection and organize traffic by
**rooms** (`rooms.chat(id)`, `rooms.user(id)`) instead of per-feature namespaces.

**Rationale.** Namespaces still multiplex over one connection and complicate auth
(middleware per namespace) and the Redis adapter. Rooms give the same isolation
with simpler membership checks (`isActiveMember`) and a single handshake.

---

## ADR-003 — Dedicated short-lived JWT for the socket handshake

**Context.** Auth.js v5 issues encrypted (JWE) session tokens that are awkward to
verify in a separate Node service.

**Decision.** The web app exposes `auth.socketToken` (tRPC) which mints a
short-lived **HS256** JWT signed with `SOCKET_SERVER_SECRET`. The browser sends it
as `handshake.auth.token`; the ws-server verifies it with the same secret
(`auth/verifyToken.ts`) and reads the user id from the `sub` claim.

**Rationale.** Decouples the realtime server from Auth.js internals, keeps the
secret symmetric and simple, and bounds token lifetime independently of the web
session. The two tiers share only `SOCKET_SERVER_SECRET`.

---

## ADR-004 — Split Auth.js config into edge-safe and Node halves

**Context.** Next.js middleware runs on the edge runtime; the Prisma adapter and
Credentials authorize logic require Node APIs.

**Decision.** `auth.config.ts` holds the edge-safe configuration (providers list,
callbacks, pages) used by `middleware.ts`; `auth.ts` adds the Prisma adapter and
Credentials `authorize` (bcrypt) for the Node runtime.

**Rationale.** Keeps route protection in middleware without dragging Prisma/bcrypt
into the edge bundle — the standard Auth.js v5 split.

---

## ADR-005 — Credentials provider needs `passwordHash`

**Context.** The blueprint schema models OAuth-style users.

**Decision.** Added `passwordHash String?` to `User` so the Credentials provider
can support email/password sign-up and login (bcrypt). It stays nullable so pure
OAuth accounts have no password.

**Rationale.** Enables a self-contained demo/login flow without requiring Google
OAuth credentials to use the app.

---

## ADR-006 — Prisma index sort syntax & full-text search via raw SQL

**Context.** The blueprint expresses some indexes with SQL `DESC` and wants
PostgreSQL full-text search.

**Decision.** Descending indexes use Prisma's `@@index([...], sort: Desc)`. FTS is
provisioned by a committed SQL script (`prisma/sql/0001_fulltext_search.sql`, run
via `db:fts`) that creates the `tsvector` trigger/function; search queries use
`prisma.$queryRaw`.

**Rationale.** Keeps the schema declarative where Prisma supports it and uses raw
SQL only for the FTS pieces Prisma can't model, while remaining reproducible.

---

## ADR-007 — Server-authoritative read receipts

**Context.** `updateMany` can't express "mark all messages in this chat read for
this user" across the join in one expressive step.

**Decision.** `markChatRead` selects the relevant message ids, then updates the
`MessageStatus` rows in a transaction.

**Rationale.** Correct and explicit, and keeps the receipt computation
(`aggregateDeliveryState`) server-authoritative rather than trusting clients.

---

## ADR-008 — Optimistic UI keyed by `tempId`, reconciled on ack

**Context.** Messages must appear instantly but converge on server truth.

**Decision.** The client inserts an optimistic message carrying a `tempId`; the
ws-server echoes that `tempId` in its ack with the persisted message, and
`new_message` is broadcast only to *other* members (`socket.to(room)`).

**Rationale.** The sender never double-counts its own message, and reconciliation
is a simple `tempId` swap in the TanStack Query cache (`query-utils.ts`).

---

## ADR-009 — Optional integrations degrade gracefully

**Context.** Redis, UploadThing, Google, Sentry, and web-push each need secrets.

**Decision.** `env.ts` validates required vars strictly but treats integration
secrets as optional; features detect missing config and no-op (e.g. Socket.io runs
without the Redis adapter; uploads are disabled without an UploadThing token).

**Rationale.** Satisfies "only stop for secrets that are absolutely required" — the
core chat experience boots with just the database, auth, and socket secrets.

---

## ADR-010 — Source layout under `src/` and barrel exports

**Context.** Next.js allows `app/` at the root or under `src/`.

**Decision.** All `apps/web` code lives under `src/` (`src/app`, `src/components`,
`src/lib`, …); shared packages expose curated barrels (`index.ts`).

**Rationale.** One consistent import root (`@/…`), no ambiguity between a root
`app/` and `src/app/`, and clean cross-package imports without deep paths.
