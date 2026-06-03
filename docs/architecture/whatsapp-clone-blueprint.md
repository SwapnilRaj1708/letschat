# WhatsApp Web Clone — Production Engineering Blueprint
### Senior Staff-Level Architecture & Implementation Guide
> Optimized for: Solo Developer · Cursor Pro · Free/Open-Source Stack · Portfolio-Grade Quality

---

## TABLE OF CONTENTS

1. [Product & Feature Analysis](#part-1)
2. [Final Tech Stack Decision](#part-2)
3. [System Design & Architecture](#part-3)
4. [Database Design](#part-4)
5. [Folder Structure](#part-5)
6. [UI/UX Implementation Strategy](#part-6)
7. [Performance Engineering](#part-7)
8. [Security & Production Readiness](#part-8)
9. [Development Roadmap](#part-9)
10. [Cursor AI Workflow](#part-10)
11. [Resume & Portfolio Positioning](#part-11)
12. [Final Output](#part-12)

---

# PART 1 — PRODUCT & FEATURE ANALYSIS {#part-1}

## WhatsApp Web: Deep Engineering Dissection

### Layout Structure

WhatsApp Web uses a **two-panel fixed layout** — no scroll on the outer shell, only inner panels scroll independently:

```
┌────────────────────────────────────────────────────────────┐
│ [Avatar] [Search]          [Menu Icons]   ← Fixed Header   │
├──────────────┬─────────────────────────────────────────────┤
│              │  ← Chat Header (fixed)                      │
│  Sidebar     │─────────────────────────────────────────────│
│  (320px)     │                                             │
│              │  Message Stream (virtualized scroll)        │
│  Chat List   │                                             │
│  (scrollable)│─────────────────────────────────────────────│
│              │  ← Composer (fixed bottom)                  │
└──────────────┴─────────────────────────────────────────────┘
```

The sidebar is exactly **320px** on desktop. The layout collapses to a single panel on mobile — sidebar takes full width, chat window slides in from right (CSS transform translate).

### Responsive Behavior

- **Desktop (>= 992px):** Two-panel split. Sidebar always visible.
- **Tablet (768–992px):** Sidebar slightly narrower (~260px), chat panel still visible.
- **Mobile (< 768px):** Stacked panels. Sidebar = full screen. Selecting a chat pushes a chat view onto the stack. Back button reveals sidebar again. This is achieved with CSS transforms + `pointer-events` toggling, NOT React Router navigation — keeps it snappy.

### Sidebar UX (Deeply Analyzed)

The sidebar has 4 logical states:
1. **Default:** Shows chat list with avatar, name, last message preview, timestamp, unread badge.
2. **Search active:** Slides in a search results panel. Results are categorized (messages, contacts).
3. **New chat:** Contacts list panel slides in.
4. **Profile/Settings:** Separate overlay panel.

**Chat list items** contain:
- Avatar (with online indicator dot if applicable)
- Contact name (bold)
- Last message preview (truncated, italic for drafts)
- Timestamp (right-aligned — "Today", "Yesterday", "Mon", or date)
- Unread badge (count, green)
- Muted icon, pinned icon when relevant
- Delivery tick icons inside message preview

The **unread count** behavior is nuanced: it resets immediately on opening a chat (optimistic), but the backend confirmation happens asynchronously. Pinned chats appear above non-pinned chats. Archived chats are hidden unless you click the "Archived" row at the bottom.

### Chat Experience (Window Analysis)

**Message Stream:**
- Messages are grouped by sender + time proximity (< 5 min gap = same group, no avatar repeat)
- Date separators appear between days ("Today", "Yesterday", "December 12")
- Scroll-to-bottom FAB (floating arrow button) appears when scrolled up beyond ~3 screens
- Jumping to unread: first unread message has a "X unread messages" separator banner
- Messages load in reverse-chronological batches (most recent first in DB query, then reversed for display)
- "Loading older messages" spinner at top as user scrolls up

**Message Bubble Design:**
- Outgoing: right-aligned, WhatsApp green background, bottom-right tail
- Incoming: left-aligned, white/dark background, bottom-left tail
- Consecutive messages from same sender lose the tail (flat bottom corners)
- First in group shows tail, rest are flat
- Max width: ~65% of chat panel width

### Message Delivery States

Four states, shown as ticks on sent messages only:
1. **Sending (clock icon):** Message optimistically inserted, waiting for server ack
2. **Sent (single grey tick):** Server received and stored
3. **Delivered (double grey tick):** Recipient device received
4. **Read (double blue tick):** Recipient opened the chat and saw it

This is a fan-out problem. In a group, "delivered" means ALL members received, "read" means ALL members read (or you can show individual per-member status on long-press).

### Online/Offline & Presence

- "Last seen [time]" shown below contact name in chat header
- "Online" shown when user has the app open and active
- "Typing..." shown during typing events (debounced, disappears after ~5s inactivity)
- Presence updates propagate over WebSocket
- If user disabled "Last seen" in privacy settings, it shows nothing

### Typing Indicators

The typing indicator is architecturally simple but UX-precise:
- Client sends `typing_start` event on first keypress (throttled — only once per 3s)
- Client sends `typing_stop` on blur OR after 5s of no input
- Server fans out to chat participants (except sender)
- Receiver shows animated three-dot pulse below messages
- Multiple users typing in a group: "Alice and Bob are typing..."

### Unread Counts

Stored as a **counter per (user, chat)** pair. Two strategies:
1. **Denormalized counter** in `chat_members` table — fast reads, requires careful increment/decrement logic
2. **Computed from message_status** — accurate but expensive

WhatsApp uses the denormalized approach. Counter increments on new message (for all members except sender), resets to 0 when user opens the chat.

### Attachment Flow

1. User selects file → client-side preview immediately
2. File uploads to storage (S3/R2) via pre-signed URL
3. Upload progress shown in message bubble
4. On completion, message is sent with attachment metadata (URL, mime, size, dimensions if image)
5. Download is lazy — images visible in chat are loaded via CDN
6. Videos show thumbnail, play inline on click
7. Documents show file icon, filename, size, download button

### Emoji System

- Emoji picker is a **virtualized grid** (categorized tabs, search)
- Emoji reactions on messages (long-press → reaction picker row)
- Emoji in text is rendered as native Unicode (not images) — except for custom/large emoji in some contexts
- Skin tone selector per emoji (stored preference locally)
- Recent emojis tracked in localStorage

### Media Preview System

Full-screen overlay with:
- Pinch-to-zoom on mobile
- Navigation arrows for multiple media in sequence
- Download button
- Forward button
- Blur placeholder while loading (progressive image loading)
- Caption shown below
- Background is blurred/dimmed overlay

### Search UX

Two search contexts:
1. **Global search** (sidebar): searches across all chats — returns message snippets with context, highlights match, clicking jumps to that message in that chat
2. **In-chat search** (Ctrl+F): navigates between matches in current chat stream, highlights them

The global search requires **full-text search indexing** (PostgreSQL `tsvector` or a dedicated solution).

### Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+N` | New chat |
| `Ctrl+F` | Search in chat |
| `Ctrl+Shift+[` | Previous chat |
| `Ctrl+Shift+]` | Next chat |
| `Enter` | Send message |
| `Shift+Enter` | New line |
| `Escape` | Close/cancel |
| `Ctrl+E` | Archive chat |
| `Ctrl+Backspace` | Delete chat |

### Chat Loading Patterns

- **Initial load:** Most recent 30–50 messages loaded
- **Scroll-up pagination:** Load older messages in batches of 20–30 (cursor-based, NOT offset)
- **Jump-to-message:** When clicking search result in past — loads around that message, then can scroll in both directions
- **Real-time new messages:** Appended to bottom (if user is at bottom) or shown as "New message" toast (if scrolled up)

### Lazy Loading Behavior

- Images in message list: Intersection Observer-based lazy load
- Virtual scroll for message list (only DOM-render visible messages)
- Virtual scroll for sidebar chat list (render only ~20–30 visible items)
- Profile images: lazy loaded, cached aggressively
- Emoji picker: virtualized grid, not rendered until opened

### Perceived Performance Techniques

1. **Optimistic UI:** Message appears in chat instantly before server confirms
2. **Skeleton screens:** On initial chat load, show 5–6 grey message placeholders
3. **Stale-while-revalidate:** Show cached data, refresh in background
4. **CSS transitions:** Panel slides, message fade-ins feel instantaneous
5. **Preload next chunk:** Start fetching older messages before user reaches top of list (prefetch threshold)
6. **Avatar caching:** Cache all loaded avatars aggressively

### Animations & Micro-interactions

- Message send: subtle scale + opacity fade-in (50ms)
- Chat item selection: background transition (100ms ease)
- Sidebar panel transitions: translateX slide (200ms ease)
- Typing indicator: CSS animated dots (infinite loop)
- Unread badge: scale pop-in animation
- Message reactions: emoji scale bounce on add
- Toast notifications: slide up from bottom
- Scroll-to-bottom FAB: fade in/out based on scroll position

### Dark Mode Strategy

WhatsApp Web uses a CSS class-based dark mode (`data-theme="dark"` on `<html>`), not `prefers-color-scheme` media query alone (to allow user override). All colors use CSS custom properties:

```css
:root {
  --bg-primary: #ffffff;
  --bg-sidebar: #f0f2f5;
  --bubble-out: #d9fdd3;
  --bubble-in: #ffffff;
  --text-primary: #111b21;
}

[data-theme="dark"] {
  --bg-primary: #111b21;
  --bg-sidebar: #111b21;
  --bubble-out: #005c4b;
  --bubble-in: #202c33;
  --text-primary: #e9edef;
}
```

System preference is detected on first load, user can override, preference stored in localStorage.

### Accessibility Considerations

- ARIA roles: `role="main"`, `role="complementary"` for sidebar
- Focus management: when opening chat, focus composer input
- Screen reader: message bubbles have `aria-label` with sender, time, content
- Keyboard navigation: Tab through chats, Enter to open
- Reduced motion: `@media (prefers-reduced-motion: reduce)` disables animations
- Color contrast: WCAG AA minimum (4.5:1 for text)

---

## Feature Classification

### Core MVP Features (Build These First)
- [ ] Auth (email/password, or Google OAuth)
- [ ] Real-time 1-on-1 messaging
- [ ] Message delivery states (sent/delivered/read)
- [ ] Sidebar with chat list
- [ ] Typing indicators
- [ ] Online/offline presence
- [ ] Message history with pagination
- [ ] Image attachment sending/receiving
- [ ] Dark/light mode
- [ ] Responsive layout (mobile sidebar/chat toggle)

### Intermediate Features
- [ ] Group chats (3–10 members)
- [ ] Emoji picker + reactions
- [ ] Message search (in-chat)
- [ ] Reply-to message (quoted reply)
- [ ] Message forwarding
- [ ] File attachments (PDF, docs)
- [ ] Audio message recording
- [ ] Contact management
- [ ] Message delete (for me / for everyone)
- [ ] Unread count management
- [ ] Push notifications (browser)

### Advanced Features
- [ ] Full-text global search
- [ ] Virtual scroll (large message lists)
- [ ] Media gallery per chat
- [ ] Star/bookmark messages
- [ ] Message context menu with all actions
- [ ] Voice/video call UI (non-functional or basic WebRTC)
- [ ] Story/status feature
- [ ] QR code-style login (aesthetic only)
- [ ] Message encryption indicator
- [ ] Pinned messages in chat

### Resume Wow-Factor Features
- [ ] **Optimistic UI with rollback** — Message appears instantly, rolls back if network fails
- [ ] **WebRTC peer-to-peer calls** — Even basic audio call is impressive
- [ ] **End-to-end encryption UI** — Visual indicators, explain in README how it would work
- [ ] **Full virtual scroll** — Handles 10,000+ messages without performance degradation
- [ ] **Real-time collaborative typing** — Multiple people, accurate UI
- [ ] **Offline-first with service worker** — Messages queued and sent when reconnected
- [ ] **Push notifications via Web Push API** — Works when tab is closed
- [ ] **Comprehensive test suite** — Cypress E2E + Vitest unit tests

### Features to NOT Clone
These are complex, legally/technically messy, or simply not worth the cost:

- **Actual end-to-end encryption (Signal Protocol):** The Signal Protocol is extraordinarily complex to implement correctly. Mention it in your README as a design consideration, but don't implement it.
- **Phone number verification (SMS OTP):** Twilio costs money. Just use email auth or Google OAuth.
- **Real WhatsApp QR login:** Requires access to WhatsApp's servers. Not possible.
- **Story expiry system:** Complex TTL + storage management. Low ROI.
- **Broadcast lists:** Edge case, low value.
- **WhatsApp Business API features:** Out of scope.
- **Full-fidelity video calls:** WebRTC at scale requires TURN servers (cost). Basic peer-to-peer demo only.
- **Message backup/export:** Storage costs, limited portfolio value.
- **Multi-device sync:** The WhatsApp multi-device system is architecturally groundbreaking but absurdly complex.

---

# PART 2 — FINAL TECH STACK DECISION {#part-2}

## Comparison Matrix

### Frontend Framework
**Next.js App Router** vs Pages Router:
- App Router brings React Server Components, streaming SSR, nested layouts, and built-in fetch caching. 
- For a chat app, most UI is client-side, but the initial page load, auth pages, and static shells benefit from RSC.
- **Verdict: App Router.** Use Server Components for shells/layouts, Client Components for interactive chat. The hybrid model is impressive to interviewers.

### Realtime System
| Option | Cost | Latency | Self-host | Complexity |
|--------|------|---------|-----------|------------|
| **Socket.io** | Free (self-hosted) | ~10ms | ✅ | Low-Medium |
| Pusher | Free tier: 200 connections, 200k messages/day | ~50ms | ❌ | Very Low |
| Ably | Free tier: 6M messages/mo, 200 peak connections | ~30ms | ❌ | Low |
| Supabase Realtime | Free tier: 500 concurrent | ~50ms | ✅ | Low |
| Partykit | Generous free tier | ~20ms | Partial | Low |

**Verdict: Socket.io (self-hosted on Railway/Render free tier).** 
- Full control over message schema
- No artificial limits
- Better for demonstrating backend engineering
- Socket.io handles reconnection, rooms, namespaces — saves weeks of work
- For a portfolio project, Supabase Realtime is a reasonable free alternative

**Cost breakdown:** Socket.io server on Railway free tier ($0). If you outgrow it, $5/month. Pusher free tier is fine for demos but looks less impressive architecturally.

### Database
**PostgreSQL** vs MongoDB:
- Chat data is relational: users, chats, members, messages, attachments — these have clear relationships
- PostgreSQL's JSONB handles semi-structured data (message metadata, reactions) natively
- PostgreSQL full-text search with `tsvector` is excellent for message search
- MongoDB is fine but adds no benefit here and looks less sophisticated to backend-aware interviewers
- **Verdict: PostgreSQL.** Free on Supabase (500MB), Neon (10GB free!), or Railway.

**Neon** is the best free PostgreSQL option in 2024–2025: serverless, branching, 10GB free, works perfectly with Prisma.

### ORM
**Prisma** vs Drizzle:
- Prisma: mature, excellent DX, auto-generated types, Prisma Studio GUI, large community
- Drizzle: faster runtime (no query engine), SQL-first, smaller bundle, TypeScript native
- For a portfolio project, **Prisma** wins on DX and showcases schema design clearly (schema.prisma is highly readable)
- Drizzle is better for production-scale apps (lower overhead), but the difference is invisible at portfolio scale
- **Verdict: Prisma.** Better for rapid development and readable schema.

### API Layer
**REST** vs **tRPC** vs **GraphQL**:
- GraphQL: Powerful but massive overhead for a solo project. Complex to set up properly.
- tRPC: Type-safe end-to-end, zero boilerplate, perfect for Next.js monorepo. Extremely impressive to TypeScript engineers.
- REST: Simple, universal, works everywhere.
- **Verdict: tRPC.** The type-safety story is genuinely impressive. Define a procedure on the server, call it on the client with full type inference — no schema files, no code generation. Interviewers who know TypeScript will be impressed.

### State Management
**Zustand** vs Redux vs Jotai:
- Redux: Enormous boilerplate, overkill for this scope, 2022-era thinking
- Jotai: Atomic state, great for fine-grained reactivity, less familiar to most interviewers
- Zustand: Minimal boilerplate, intuitive, widely adopted, great DevTools, scales well
- **Verdict: Zustand.** Use for UI state (active chat, modals, theme). Combine with TanStack Query for server state.

### Server State Management
**TanStack Query (React Query)** — uncontested winner:
- Handles caching, background refetch, optimistic updates, pagination, infinite scroll
- Perfect for message history pagination
- Plays beautifully with tRPC
- **Verdict: TanStack Query via tRPC integration.**

### CSS / Styling
**Tailwind CSS** vs CSS Modules vs styled-components:
- styled-components/Emotion: runtime CSS-in-JS, adds bundle weight, less relevant in RSC world
- CSS Modules: verbose but zero runtime overhead, good for complex components
- Tailwind: utility-first, fast prototyping, great with shadcn/ui
- **Verdict: Tailwind CSS.** Industry-standard, fast, pairs perfectly with shadcn/ui.

### Component Library
**shadcn/ui** vs custom:
- shadcn/ui is NOT a component library — it's a collection of copy-pasteable, fully customizable Radix UI primitives styled with Tailwind. You own the code.
- Gives you accessible, beautiful components (Dialog, Dropdown, Tooltip, Sheet, etc.) that would take weeks to build from scratch
- Radix UI handles the hard accessibility and keyboard navigation work
- **Verdict: shadcn/ui.** Use it for primitives (Dialog, DropdownMenu, Tooltip, Sheet, Popover, Avatar, Badge). Build chat-specific components (bubbles, sidebar items) from scratch on top of Tailwind.

### Authentication
**Clerk** vs NextAuth/Auth.js vs Supabase Auth:
| Option | Free Tier | Complexity | Features |
|--------|-----------|------------|----------|
| Clerk | 10,000 MAU free | Very Low | Excellent UI, webhooks, orgs |
| NextAuth/Auth.js v5 | Unlimited (self-hosted) | Medium | Flexible, session-based |
| Supabase Auth | 50,000 MAU free | Low | JWT, RLS integration |
| Lucia Auth | Free (self-hosted) | Medium-High | Full control, any DB |

**Verdict: NextAuth v5 (Auth.js).** 
- 100% free, self-hosted
- Supports Google, GitHub, email/password, and more
- Full control over session handling
- Works perfectly with Prisma adapter
- Impressive to backend engineers (you understand auth rather than outsourcing it)
- Clerk is worth considering if you want to demo social auth quickly — it's free for 10k MAU

### File Uploads & Storage
**Cloudflare R2** vs AWS S3 vs Supabase Storage vs UploadThing:
- AWS S3: Cheap but requires AWS account, some free tier complexity
- Supabase Storage: 1GB free, integrated with Supabase project
- Cloudflare R2: **$0 egress fees** (massive cost advantage), 10GB free, S3-compatible API
- UploadThing: Free tier available, dead simple Next.js integration, 2GB free
- **Verdict: Cloudflare R2 for primary storage (best value), UploadThing for MVP simplicity.**
  - MVP: UploadThing (fastest to implement, free tier, good DX)
  - Production: Migrate to Cloudflare R2 (zero egress, 10GB free)

### Image Optimization
- **Next.js Image component** (`next/image`) — built-in, handles WebP conversion, lazy loading, placeholder blur, responsive srcset
- **Cloudflare Images** for advanced optimization (has a free tier with R2 Transform)
- **Verdict: `next/image` for everything.** No cost, excellent performance.

### Caching
- **TanStack Query** for client-side server state caching
- **Upstash Redis** for server-side caching (session data, typing events, presence)
  - Free tier: 10,000 requests/day, 256MB
  - Perfect for ephemeral presence/typing data
- **Next.js fetch cache / unstable_cache** for server component data
- **Verdict: Upstash Redis (free tier) + TanStack Query.** Redis handles real-time ephemeral state, TQ handles UI state.

### WebSocket Handling
- **Socket.io** on a standalone Express/Node server (separate from Next.js)
- Socket.io Client on frontend — handles reconnection, event namespacing, acknowledgments
- **Why separate from Next.js?** Next.js serverless functions don't support persistent WebSocket connections well. A standalone Node server deployed on Railway is the right call.

### Deployment
| Service | Free Tier | Best For |
|---------|-----------|----------|
| **Vercel** | Generous (hobby) | Next.js frontend |
| **Railway** | $5 free credit/month | Socket.io server |
| **Neon** | 10GB free | PostgreSQL |
| **Upstash** | 10k req/day | Redis |
| **Cloudflare R2** | 10GB free | File storage |
| **Cloudflare Workers** | 100k req/day | Edge functions |

**Total infrastructure cost: $0/month for portfolio/demo scale.**

Architecture: Vercel (frontend) + Railway (WS server) + Neon (DB) + Upstash (Redis) + Cloudflare R2 (storage).

### Analytics & Monitoring
- **Vercel Analytics** — free, built-in, zero config
- **Sentry** — free tier (5k errors/month), error tracking for both Next.js and Node server
- **Pino** logger on Node server (structured JSON logging)
- **Verdict: Vercel Analytics + Sentry free tier.** Zero cost, looks professional.

### Testing
- **Vitest** — Jest replacement, Vite-native, fast
- **React Testing Library** — component tests
- **Playwright** — E2E (replaces Cypress, better performance, free)
- **MSW (Mock Service Worker)** — mock API/WebSocket in tests
- **Verdict: Vitest + RTL + Playwright.** Full coverage without cost.

### Animations
- **Framer Motion** — the industry standard for React animations. ~35KB gzipped. Impressive motion design.
- **CSS transitions** — for simple hover/active states
- **tw-animate** or custom Tailwind animation utilities for simple cases
- **Verdict: Framer Motion for key UI transitions (panel slides, message appear, reactions), CSS for micro-interactions.**

### Virtualization
- **TanStack Virtual (react-virtual)** — lightweight, headless, works perfectly with custom chat layout
- Used for: message list, sidebar chat list, emoji grid, contact list
- **Verdict: TanStack Virtual.** Same ecosystem as TanStack Query, excellent DX.

### Form Handling
- **React Hook Form** — the standard. Uncontrolled inputs, excellent performance, TypeScript-first.
- **Verdict: React Hook Form.**

### Validation
- **Zod** — TypeScript-first schema validation. Define schemas once, use on client and server (tRPC integration is native).
- **Verdict: Zod.** Non-negotiable in a TypeScript stack.

### Emoji Picker
- **emoji-mart** — the standard emoji picker, virtualized, supports skins, search, categories
- **Verdict: emoji-mart.**

### Notifications
- **Web Push API** with `web-push` npm package — free, native browser push
- **Verdict: Web Push API.** Demonstrates understanding of browser APIs.

---

## Final Recommended Stack

```
Frontend:
  Framework:        Next.js 14+ (App Router)
  Language:         TypeScript 5+
  Styling:          Tailwind CSS + shadcn/ui
  State:            Zustand (UI) + TanStack Query (server state)
  Forms:            React Hook Form + Zod
  Animations:       Framer Motion
  Virtualization:   TanStack Virtual
  Emoji:            emoji-mart

Backend:
  API:              tRPC (over Next.js API routes)
  Realtime:         Socket.io (standalone Node/Express server)
  Auth:             NextAuth v5 (Auth.js)
  ORM:              Prisma
  Validation:       Zod (shared with frontend)

Infrastructure:
  Database:         Neon (PostgreSQL, 10GB free)
  Cache/Presence:   Upstash Redis (free tier)
  Storage:          UploadThing (MVP) → Cloudflare R2 (scale)
  Deployment:       Vercel (frontend) + Railway (WS server)
  Monitoring:       Sentry (free tier) + Vercel Analytics

Testing:
  Unit/Integration: Vitest + React Testing Library
  E2E:              Playwright
  API Mocking:      MSW
```

---

# PART 3 — SYSTEM DESIGN & ARCHITECTURE {#part-3}

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         CLIENT (Browser)                            │
│                                                                     │
│  ┌──────────────────┐    ┌─────────────────┐   ┌────────────────┐ │
│  │  Next.js App     │    │  Zustand Store  │   │ Socket.io      │ │
│  │  (React RSC +    │◄──►│  (UI State)     │   │ Client         │ │
│  │   Client Comp.)  │    └─────────────────┘   └───────┬────────┘ │
│  │                  │    ┌─────────────────┐           │          │
│  │  tRPC Client     │◄──►│  TanStack Query │           │          │
│  └───────┬──────────┘    │  (Server Cache) │           │          │
│          │               └─────────────────┘           │          │
└──────────┼─────────────────────────────────────────────┼──────────┘
           │ HTTPS (tRPC)                                 │ WSS
           ▼                                              ▼
┌─────────────────────────┐              ┌───────────────────────────┐
│   Vercel (Next.js)      │              │   Railway (Node.js)       │
│                         │              │                           │
│  tRPC API Routes        │◄────────────►│   Socket.io Server        │
│  NextAuth Endpoints     │   Internal   │   Presence Manager        │
│  Next.js Image CDN      │   REST/HTTP  │   Typing Manager          │
│  Server Components      │              │   Room Manager            │
└──────────┬──────────────┘              └────────────┬──────────────┘
           │                                          │
    ┌──────┼──────────────────────────────────────────┼──────┐
    │      ▼                      ▼                   ▼      │
    │  ┌──────────┐         ┌──────────┐        ┌──────────┐ │
    │  │  Neon    │         │ Upstash  │        │    R2    │ │
    │  │ Postgres │         │  Redis   │        │ Storage  │ │
    │  └──────────┘         └──────────┘        └──────────┘ │
    │                    Infrastructure                       │
    └─────────────────────────────────────────────────────────┘
```

## Frontend Architecture

```
app/
├── (auth)/               ← Auth group (no sidebar layout)
│   ├── login/
│   └── register/
├── (main)/               ← Main app group (with sidebar layout)
│   ├── layout.tsx        ← Root layout with sidebar (Server Component)
│   ├── page.tsx          ← Landing/empty state
│   └── chat/
│       └── [chatId]/
│           └── page.tsx  ← Chat window
└── api/
    ├── auth/             ← NextAuth handlers
    └── trpc/             ← tRPC handler
```

**Component hierarchy:**
```
<RootLayout>               ← Server Component (session check)
  <ThemeProvider>          ← Client Component
    <TRPCProvider>         ← Client Component
      <SocketProvider>     ← Client Component (Socket.io init)
        <AppLayout>        ← Client Component
          <Sidebar>
            <SidebarHeader />
            <SearchBar />
            <ChatList />       ← Virtualized
          <ChatWindow>
            <ChatHeader />
            <MessageList />    ← Virtualized
            <Composer />
```

## WebSocket Architecture

The Socket.io server uses **rooms** (one room per chat ID) and **namespaces**:

```
Namespaces:
  /chat     ← message events
  /presence ← online/offline, typing

Rooms:
  chat:{chatId}     ← all members of a chat
  user:{userId}     ← user-specific notifications

Events (Client → Server):
  join_chat(chatId)
  leave_chat(chatId)
  send_message(chatId, content, type)
  typing_start(chatId)
  typing_stop(chatId)
  mark_read(chatId, lastMessageId)

Events (Server → Client):
  new_message(message)
  message_status_update(messageId, status)
  user_typing(chatId, userId, isTyping)
  presence_update(userId, status)
  message_deleted(messageId, chatId)
  reaction_added(messageId, reaction, userId)
```

**Authentication for WebSocket:**
```typescript
// Socket.io middleware on server
io.use(async (socket, next) => {
  const token = socket.handshake.auth.token; // JWT from NextAuth
  try {
    const session = await verifyJWT(token);
    socket.data.userId = session.userId;
    next();
  } catch (err) {
    next(new Error('Unauthorized'));
  }
});
```

## Database Architecture

See Part 4 for schema. Key architectural decisions:

- **Messages table:** Append-only. Never UPDATE a message's content in place (use `deleted_at`, `edited_at` + `edited_content`).
- **message_status table:** One row per (message, user) pair. Denormalized delivery/read state.
- **Presence:** NOT stored in PostgreSQL. Stored only in Redis with TTL (volatile).
- **Typing:** NOT stored anywhere. Pure real-time Redis pub/sub → Socket.io fan-out.

## Caching Strategy

```
Layer 1: TanStack Query (browser memory)
  - chatList:            5 min stale, background refetch
  - messages:{chatId}:   2 min stale, refetch on window focus
  - userProfile:         10 min stale

Layer 2: Next.js fetch cache (RSC)
  - Static content, user profiles (30s revalidation)

Layer 3: Upstash Redis
  - presence:{userId}:        TTL 60s (refreshed on heartbeat)
  - typing:{chatId}:{userId}: TTL 5s (auto-expire stops indicator)
  - session data:             TTL 24h
  - rate limits:              sliding window counters
```

## Optimistic UI Strategy

```typescript
// Example: sending a message optimistically
const sendMessage = useMutation(api.messages.send, {
  // 1. Before the request fires, update the cache immediately
  onMutate: async (newMessage) => {
    await queryClient.cancelQueries(['messages', chatId]);
    const previousMessages = queryClient.getQueryData(['messages', chatId]);
    
    // Insert optimistic message with temp ID and 'sending' status
    queryClient.setQueryData(['messages', chatId], (old) => ({
      ...old,
      pages: old.pages.map((page, i) =>
        i === 0
          ? { ...page, messages: [optimisticMessage, ...page.messages] }
          : page
      ),
    }));
    
    return { previousMessages }; // context for rollback
  },
  
  // 2. If server succeeds, replace temp message with real one
  onSuccess: (data, variables, context) => {
    queryClient.setQueryData(['messages', chatId], replaceOptimisticMessage(data));
  },
  
  // 3. If server fails, rollback and show error
  onError: (err, variables, context) => {
    queryClient.setQueryData(['messages', chatId], context.previousMessages);
    toast.error('Message failed to send. Tap to retry.');
    // Mark optimistic message as 'failed' status
  },
});
```

## Message Flow: Sender to Receiver

```
User types "Hello" and presses Enter
           │
           ▼
1. Optimistic insert into TanStack Query cache (status: 'sending')
   → Message appears in UI immediately
           │
           ▼
2. socket.emit('send_message', { chatId, content, type: 'text', tempId })
           │
           ▼
3. Socket.io server receives event
   a. Validates user is member of chatId
   b. Inserts message into PostgreSQL
   c. Creates message_status rows for all recipients (status: 'delivered')
   d. Emits 'new_message' to room chat:{chatId} (all members)
   e. Sends ack back to sender with real message ID
           │
           ▼
4. Sender receives ack:
   - Replace temp message with real message ID
   - Update status: 'sending' → 'sent' (single tick)
           │
           ▼
5. Recipient's socket receives 'new_message':
   - Appended to TanStack Query cache
   - If chat is open: emit 'mark_read' immediately
   - If chat is closed: increment unread counter, show notification
           │
           ▼
6. Recipient opens chat → 'mark_read' emitted
   - Server updates message_status to 'read'
   - Server emits 'message_status_update' to sender
           │
           ▼
7. Sender receives 'message_status_update':
   - Ticks turn blue (read receipt)
```

## Reconnection Strategy

Socket.io handles reconnection automatically, but you need to handle **message sync** after reconnect:

```typescript
socket.on('connect', async () => {
  // On reconnect, fetch messages we missed while disconnected
  const lastKnownMessageId = getLastMessageIdFromCache(chatId);
  socket.emit('sync_messages', { chatId, afterId: lastKnownMessageId });
});

socket.on('reconnect', () => {
  // Rejoin all chat rooms the user is a member of
  activeChats.forEach(chatId => socket.emit('join_chat', chatId));
});
```

## Pagination Strategy: Cursor-Based (Not Offset)

**Why cursor-based?** Offset pagination breaks when new messages arrive: "LIMIT 20 OFFSET 40" skips a message if 2 new messages arrived between page 1 and page 2.

```sql
-- Load messages before a cursor (scrolling up for history)
SELECT * FROM messages
WHERE chat_id = $1
  AND created_at < $2   -- cursor: timestamp of oldest loaded message
ORDER BY created_at DESC
LIMIT 30;

-- Load messages after a cursor (jumping to unread)
SELECT * FROM messages
WHERE chat_id = $1
  AND created_at > $2
ORDER BY created_at ASC
LIMIT 30;
```

The cursor is the `created_at` timestamp (or `(created_at, id)` composite for sub-second accuracy).

## Media Upload Flow

```
1. User selects image in composer
   → Client-side: generate preview URL via URL.createObjectURL()
   → Show preview immediately in composer

2. Press send
   → Client calls UploadThing uploadFiles()
   → Shows upload progress bar in the optimistic message bubble

3. UploadThing uploads directly from browser to R2
   → Returns public URL

4. Client sends message with attachment URL via socket/tRPC
   → Server stores message with attachment metadata

5. Recipients receive message with CDN URL
   → next/image handles optimization/lazy loading
```

## Presence System Design

```
User opens app:
  1. Socket.io connection established
  2. Server sets Redis key: presence:{userId} = 'online' (TTL: 60s)
  3. Server emits 'presence_update' to all user's chat rooms

Heartbeat (every 30s):
  1. Client emits 'heartbeat'
  2. Server refreshes Redis TTL to 60s

User closes tab / disconnects:
  1. Socket.io fires disconnect event
  2. Server deletes Redis key presence:{userId}
  3. Server records last_seen_at in PostgreSQL users table
  4. Server emits 'presence_update' (offline) to chat rooms

When user requests "last seen":
  1. Check Redis: if key exists → 'Online'
  2. If not → query PostgreSQL users.last_seen_at → format as relative time
```

## Read Receipt System

```
Schema: message_status (message_id, user_id, status, updated_at)

Flow:
  1. Message sent → status rows created for all recipients with status='delivered'
  2. Recipient opens chat → client emits mark_read(chatId, lastMessageId)
  3. Server: UPDATE message_status SET status='read' WHERE message_id IN (
       SELECT id FROM messages WHERE chat_id = $chatId AND id <= $lastMessageId
     ) AND user_id = $recipientId
  4. Server emits message_status_update to sender's socket

Performance optimization:
  - "Mark read" is batched — one call marks ALL unread messages in the chat
  - Don't emit individual status updates per message — emit chatId + lastReadMessageId
  - Sender infers all messages up to that point are read
```

## Retry & Failure Handling

```typescript
// Failed message state machine
type MessageStatus = 
  | 'sending'    // Optimistic, waiting for server
  | 'sent'       // Server acked (single tick)
  | 'delivered'  // Recipient received (double grey)
  | 'read'       // Recipient read (double blue)
  | 'failed';    // Network error, can retry

// Failed messages show a red warning icon
// Tapping retry: re-emit the socket event with same content
// After 3 retries: show "Couldn't send. Check your connection."
```

## Rate Limiting

Using Upstash Redis with sliding window algorithm:

```typescript
// Per user: max 60 messages per minute
// Per IP: max 100 API requests per minute
// File uploads: max 10 per minute

import { Ratelimit } from "@upstash/ratelimit";
const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(60, "1 m"),
});
```

---

# PART 4 — DATABASE DESIGN {#part-4}

## Prisma Schema (Production-Grade)

```prisma
// schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL") // For Neon: direct connection for migrations
}

// ─────────────────────────────────────────────────────────
// USERS
// ─────────────────────────────────────────────────────────
model User {
  id            String    @id @default(cuid())
  email         String    @unique
  name          String
  username      String?   @unique
  avatarUrl     String?
  about         String?   @default("Hey there! I am using WhatsApp.")
  phoneNumber   String?   @unique
  
  // Presence
  lastSeenAt    DateTime?
  isOnline      Boolean   @default(false) // Soft cache — source of truth is Redis
  
  // Privacy settings
  lastSeenVisibility  VisibilitySetting @default(EVERYONE)
  profilePhotoVisible VisibilitySetting @default(EVERYONE)
  aboutVisible        VisibilitySetting @default(EVERYONE)
  
  // Soft delete
  deletedAt     DateTime?
  
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  // Relations
  accounts      Account[]
  sessions      Session[]
  chatMemberships ChatMember[]
  sentMessages  Message[]    @relation("MessageSender")
  messageStatuses MessageStatus[]
  reactions     Reaction[]
  notifications Notification[]
  
  @@index([email])
  @@index([username])
  @@index([lastSeenAt])
}

enum VisibilitySetting {
  EVERYONE
  CONTACTS
  NOBODY
}

// ─────────────────────────────────────────────────────────
// AUTH (NextAuth.js compatible)
// ─────────────────────────────────────────────────────────
model Account {
  id                String  @id @default(cuid())
  userId            String
  type              String
  provider          String
  providerAccountId String
  refresh_token     String? @db.Text
  access_token      String? @db.Text
  expires_at        Int?
  token_type        String?
  scope             String?
  id_token          String? @db.Text
  session_state     String?
  
  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  @@unique([provider, providerAccountId])
  @@index([userId])
}

model Session {
  id           String   @id @default(cuid())
  sessionToken String   @unique
  userId       String
  expires      DateTime
  
  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  @@index([userId])
}

model VerificationToken {
  identifier String
  token      String   @unique
  expires    DateTime
  
  @@unique([identifier, token])
}

// ─────────────────────────────────────────────────────────
// CHATS
// ─────────────────────────────────────────────────────────
model Chat {
  id          String   @id @default(cuid())
  type        ChatType @default(DIRECT)
  
  // Group chat fields (null for direct chats)
  name        String?
  description String?
  avatarUrl   String?
  
  // Last message cache (denormalized for sidebar list performance)
  lastMessageId      String?   @unique
  lastMessageAt      DateTime?
  lastMessagePreview String?   // truncated text or "📷 Photo"
  
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  deletedAt   DateTime?
  
  // Relations
  members     ChatMember[]
  messages    Message[]
  lastMessage Message?    @relation("LastMessage", fields: [lastMessageId], references: [id])
  
  @@index([lastMessageAt DESC]) // For sidebar ordering
  @@index([type])
}

enum ChatType {
  DIRECT
  GROUP
}

model ChatMember {
  id     String @id @default(cuid())
  chatId String
  userId String
  
  role   MemberRole @default(MEMBER)
  
  // Unread count (denormalized — incremented on new message, reset on read)
  unreadCount    Int       @default(0)
  lastReadAt     DateTime?
  lastReadMsgId  String?
  
  // Chat-specific settings
  isMuted        Boolean  @default(false)
  muteUntil      DateTime?
  isPinned       Boolean  @default(false)
  pinnedAt       DateTime?
  isArchived     Boolean  @default(false)
  
  // When user joined (for group message history access)
  joinedAt       DateTime @default(now())
  leftAt         DateTime?
  
  chat Chat @relation(fields: [chatId], references: [id], onDelete: Cascade)
  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  @@unique([chatId, userId])
  @@index([userId, isPinned, isArchived, lastReadAt]) // Sidebar query optimization
  @@index([chatId])
}

enum MemberRole {
  MEMBER
  ADMIN
  OWNER
}

// ─────────────────────────────────────────────────────────
// MESSAGES
// ─────────────────────────────────────────────────────────
model Message {
  id       String      @id @default(cuid())
  chatId   String
  senderId String
  
  type     MessageType @default(TEXT)
  content  String?     @db.Text  // Text content or caption for media
  
  // Reply threading
  replyToId String?
  replyTo   Message?  @relation("ReplyTo", fields: [replyToId], references: [id])
  replies   Message[] @relation("ReplyTo")
  
  // Forwarded from
  forwardedFromId     String?
  forwardedFromChatId String?
  
  // Edit history
  isEdited     Boolean   @default(false)
  editedAt     DateTime?
  editedContent String?  @db.Text
  
  // Soft delete
  deletedAt      DateTime?
  deletedForAll  Boolean   @default(false)
  
  // System messages ("Alice added Bob", "Chat created")
  isSystem      Boolean  @default(false)
  systemAction  String?
  
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
  
  // Full-text search vector (auto-populated via trigger)
  searchVector  Unsupported("tsvector")?
  
  // Relations
  chat       Chat         @relation(fields: [chatId], references: [id])
  sender     User         @relation("MessageSender", fields: [senderId], references: [id])
  attachments Attachment[]
  statuses   MessageStatus[]
  reactions  Reaction[]
  chatAsLast Chat?        @relation("LastMessage")
  
  @@index([chatId, createdAt DESC])    // Message list query
  @@index([senderId])
  @@index([chatId, senderId, createdAt]) // Delivery status queries
  // Full-text search index
  @@index([searchVector], type: Gin)  // GIN index for tsvector
}

enum MessageType {
  TEXT
  IMAGE
  VIDEO
  AUDIO
  DOCUMENT
  STICKER
  LOCATION
  CONTACT_CARD
  SYSTEM
}

// ─────────────────────────────────────────────────────────
// MESSAGE STATUS (Delivery / Read receipts)
// ─────────────────────────────────────────────────────────
model MessageStatus {
  id         String        @id @default(cuid())
  messageId  String
  userId     String        // The recipient
  
  status     DeliveryStatus @default(DELIVERED)
  deliveredAt DateTime?
  readAt      DateTime?
  
  message Message @relation(fields: [messageId], references: [id], onDelete: Cascade)
  user    User    @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  @@unique([messageId, userId])
  @@index([messageId])
  @@index([userId, status]) // "How many unread for this user" queries
}

enum DeliveryStatus {
  SENT       // Server received
  DELIVERED  // Client device received
  READ       // User opened and saw it
}

// ─────────────────────────────────────────────────────────
// ATTACHMENTS
// ─────────────────────────────────────────────────────────
model Attachment {
  id         String         @id @default(cuid())
  messageId  String
  
  type       AttachmentType
  url        String         // CDN URL
  key        String         // Storage key (for deletion)
  
  // File metadata
  filename   String?
  mimeType   String
  size       Int            // bytes
  
  // Image/video specific
  width      Int?
  height     Int?
  duration   Int?           // seconds (audio/video)
  thumbnailUrl String?      // Video thumbnail
  blurhash   String?        // Blur placeholder
  
  createdAt  DateTime @default(now())
  
  message Message @relation(fields: [messageId], references: [id], onDelete: Cascade)
  
  @@index([messageId])
}

enum AttachmentType {
  IMAGE
  VIDEO
  AUDIO
  DOCUMENT
  STICKER
}

// ─────────────────────────────────────────────────────────
// REACTIONS
// ─────────────────────────────────────────────────────────
model Reaction {
  id        String   @id @default(cuid())
  messageId String
  userId    String
  emoji     String   // Unicode emoji character
  
  createdAt DateTime @default(now())
  
  message Message @relation(fields: [messageId], references: [id], onDelete: Cascade)
  user    User    @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  @@unique([messageId, userId, emoji]) // One of each emoji per user per message
  @@index([messageId])
}

// ─────────────────────────────────────────────────────────
// NOTIFICATIONS
// ─────────────────────────────────────────────────────────
model Notification {
  id       String           @id @default(cuid())
  userId   String
  type     NotificationType
  
  // Polymorphic reference
  chatId    String?
  messageId String?
  actorId   String?  // Who triggered the notification
  
  content  String?
  isRead   Boolean  @default(false)
  readAt   DateTime?
  
  createdAt DateTime @default(now())
  
  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  @@index([userId, isRead, createdAt DESC])
}

enum NotificationType {
  NEW_MESSAGE
  GROUP_INVITE
  MENTION
  REACTION
}

// ─────────────────────────────────────────────────────────
// PUSH NOTIFICATION SUBSCRIPTIONS
// ─────────────────────────────────────────────────────────
model PushSubscription {
  id       String @id @default(cuid())
  userId   String
  endpoint String @unique
  p256dh   String
  auth     String
  
  createdAt DateTime @default(now())
  
  @@index([userId])
}
```

## Soft Deletes Strategy

- **Messages:** `deletedAt` timestamp + `deletedForAll` boolean
  - "Delete for me": sets `deletedAt`, message hidden only for that user
  - "Delete for everyone": sets `deletedForAll = true`, shown as "This message was deleted" placeholder for all
- **Users:** `deletedAt` — cascades to anonymize data, but messages remain (shown as "Deleted Account")
- **Chats:** `deletedAt` on `Chat` + `leftAt` on `ChatMember` for tracking group leaves

## Unread Count Optimization

The unread count is **denormalized** in `ChatMember.unreadCount`:

```sql
-- On new message arriving:
UPDATE chat_members
SET unread_count = unread_count + 1
WHERE chat_id = $chatId AND user_id != $senderId;

-- On user opening chat (mark as read):
UPDATE chat_members
SET unread_count = 0, last_read_at = NOW(), last_read_msg_id = $lastMsgId
WHERE chat_id = $chatId AND user_id = $userId;
```

This makes the sidebar query O(1) — no COUNT(*) needed.

## Message Query Optimization

```sql
-- Sidebar: get all chats for user with unread counts
-- Uses composite index: (userId, isPinned, isArchived)
SELECT c.*, cm.unread_count, cm.is_pinned, cm.is_muted
FROM chat_members cm
JOIN chats c ON c.id = cm.chat_id
WHERE cm.user_id = $userId
  AND cm.is_archived = false
  AND cm.left_at IS NULL
ORDER BY cm.is_pinned DESC, c.last_message_at DESC;

-- Message history: cursor-based pagination
-- Uses index: (chat_id, created_at DESC)
SELECT m.*, a.*, u.name, u.avatar_url
FROM messages m
LEFT JOIN attachments a ON a.message_id = m.id
JOIN users u ON u.id = m.sender_id
WHERE m.chat_id = $chatId
  AND m.created_at < $cursor
  AND m.deleted_for_all = false
ORDER BY m.created_at DESC
LIMIT 30;
```

## PostgreSQL Full-Text Search Setup

```sql
-- Add tsvector column and trigger
ALTER TABLE messages ADD COLUMN search_vector tsvector;

CREATE INDEX messages_search_idx ON messages USING GIN(search_vector);

CREATE FUNCTION messages_search_update() RETURNS trigger AS $$
BEGIN
  NEW.search_vector := to_tsvector('english', COALESCE(NEW.content, ''));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER messages_search_trigger
BEFORE INSERT OR UPDATE ON messages
FOR EACH ROW EXECUTE FUNCTION messages_search_update();

-- Search query
SELECT m.*, c.id as chat_id
FROM messages m
JOIN chat_members cm ON cm.chat_id = m.chat_id AND cm.user_id = $userId
WHERE m.search_vector @@ plainto_tsquery('english', $query)
ORDER BY ts_rank(m.search_vector, plainto_tsquery('english', $query)) DESC
LIMIT 20;
```

---

# PART 5 — FOLDER STRUCTURE {#part-5}

```
whatsapp-clone/
├── apps/
│   ├── web/                        ← Next.js frontend
│   │   ├── app/
│   │   │   ├── (auth)/
│   │   │   │   ├── login/
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── register/
│   │   │   │   │   └── page.tsx
│   │   │   │   └── layout.tsx
│   │   │   ├── (main)/
│   │   │   │   ├── layout.tsx          ← Main app shell (RSC)
│   │   │   │   ├── page.tsx            ← Empty state / welcome
│   │   │   │   └── chat/
│   │   │   │       └── [chatId]/
│   │   │   │           ├── page.tsx
│   │   │   │           └── loading.tsx ← Skeleton
│   │   │   ├── api/
│   │   │   │   ├── auth/
│   │   │   │   │   └── [...nextauth]/route.ts
│   │   │   │   ├── trpc/
│   │   │   │   │   └── [trpc]/route.ts
│   │   │   │   └── upload/route.ts
│   │   │   ├── globals.css
│   │   │   ├── layout.tsx              ← Root layout (theme, providers)
│   │   │   └── not-found.tsx
│   │   │
│   │   ├── src/
│   │   │   ├── components/
│   │   │   │   ├── ui/                 ← shadcn/ui primitives
│   │   │   │   │   ├── button.tsx
│   │   │   │   │   ├── dialog.tsx
│   │   │   │   │   ├── dropdown-menu.tsx
│   │   │   │   │   └── ... (shadcn components)
│   │   │   │   │
│   │   │   │   ├── chat/               ← Chat feature components
│   │   │   │   │   ├── ChatWindow.tsx
│   │   │   │   │   ├── ChatHeader.tsx
│   │   │   │   │   ├── MessageList.tsx
│   │   │   │   │   ├── MessageBubble.tsx
│   │   │   │   │   ├── MessageBubbleGroup.tsx
│   │   │   │   │   ├── DateSeparator.tsx
│   │   │   │   │   ├── UnreadSeparator.tsx
│   │   │   │   │   ├── TypingIndicator.tsx
│   │   │   │   │   ├── MessageStatusTicks.tsx
│   │   │   │   │   ├── MessageReactions.tsx
│   │   │   │   │   ├── MessageContextMenu.tsx
│   │   │   │   │   ├── ReplyPreview.tsx
│   │   │   │   │   ├── ScrollToBottomFab.tsx
│   │   │   │   │   └── EmptyChat.tsx
│   │   │   │   │
│   │   │   │   ├── composer/           ← Message input area
│   │   │   │   │   ├── Composer.tsx
│   │   │   │   │   ├── ComposerInput.tsx
│   │   │   │   │   ├── AttachmentButton.tsx
│   │   │   │   │   ├── EmojiPickerButton.tsx
│   │   │   │   │   ├── VoiceRecordButton.tsx
│   │   │   │   │   ├── AttachmentPreview.tsx
│   │   │   │   │   └── SendButton.tsx
│   │   │   │   │
│   │   │   │   ├── sidebar/            ← Sidebar feature components
│   │   │   │   │   ├── Sidebar.tsx
│   │   │   │   │   ├── SidebarHeader.tsx
│   │   │   │   │   ├── ChatList.tsx
│   │   │   │   │   ├── ChatListItem.tsx
│   │   │   │   │   ├── SearchBar.tsx
│   │   │   │   │   ├── SearchResults.tsx
│   │   │   │   │   ├── NewChatPanel.tsx
│   │   │   │   │   └── ProfilePanel.tsx
│   │   │   │   │
│   │   │   │   ├── media/              ← Media components
│   │   │   │   │   ├── MediaPreviewModal.tsx
│   │   │   │   │   ├── ImageMessage.tsx
│   │   │   │   │   ├── VideoMessage.tsx
│   │   │   │   │   ├── AudioMessage.tsx
│   │   │   │   │   ├── DocumentMessage.tsx
│   │   │   │   │   └── MediaGallery.tsx
│   │   │   │   │
│   │   │   │   └── common/             ← Shared components
│   │   │   │       ├── Avatar.tsx
│   │   │   │       ├── OnlineIndicator.tsx
│   │   │   │       ├── LoadingSpinner.tsx
│   │   │   │       ├── Skeleton.tsx
│   │   │   │       ├── Toast.tsx
│   │   │   │       └── ErrorBoundary.tsx
│   │   │   │
│   │   │   ├── hooks/
│   │   │   │   ├── useSocket.ts        ← Socket.io connection
│   │   │   │   ├── useMessages.ts      ← TanStack Query + pagination
│   │   │   │   ├── useChatList.ts      ← Sidebar chat list
│   │   │   │   ├── useTypingIndicator.ts
│   │   │   │   ├── usePresence.ts
│   │   │   │   ├── useOptimisticMessage.ts
│   │   │   │   ├── useMediaUpload.ts
│   │   │   │   ├── useVirtualScroll.ts
│   │   │   │   ├── useKeyboardShortcuts.ts
│   │   │   │   ├── useUnreadCount.ts
│   │   │   │   ├── useScrollToBottom.ts
│   │   │   │   └── useInfiniteMessages.ts
│   │   │   │
│   │   │   ├── stores/                 ← Zustand stores
│   │   │   │   ├── uiStore.ts          ← Active chat, modals, panels
│   │   │   │   ├── socketStore.ts      ← Socket state, connection status
│   │   │   │   ├── typingStore.ts      ← Who is typing per chat
│   │   │   │   ├── presenceStore.ts    ← Online status per user
│   │   │   │   └── themeStore.ts       ← Dark/light mode
│   │   │   │
│   │   │   ├── lib/
│   │   │   │   ├── trpc/
│   │   │   │   │   ├── client.ts       ← tRPC client setup
│   │   │   │   │   └── provider.tsx    ← TanStack Query + tRPC provider
│   │   │   │   ├── socket/
│   │   │   │   │   ├── socket-client.ts ← Socket.io instance singleton
│   │   │   │   │   └── socket-events.ts ← Event type definitions
│   │   │   │   ├── auth.ts             ← NextAuth config
│   │   │   │   ├── db.ts               ← Prisma client singleton
│   │   │   │   ├── redis.ts            ← Upstash client
│   │   │   │   ├── upload.ts           ← UploadThing config
│   │   │   │   ├── utils.ts            ← cn(), formatters, helpers
│   │   │   │   └── validations.ts      ← Shared Zod schemas
│   │   │   │
│   │   │   ├── server/
│   │   │   │   └── trpc/
│   │   │   │       ├── router/
│   │   │   │       │   ├── _app.ts     ← Root tRPC router
│   │   │   │       │   ├── auth.ts
│   │   │   │       │   ├── chats.ts
│   │   │   │       │   ├── messages.ts
│   │   │   │       │   ├── users.ts
│   │   │   │       │   ├── search.ts
│   │   │   │       │   └── notifications.ts
│   │   │   │       ├── context.ts      ← tRPC context (session, prisma)
│   │   │   │       ├── middleware.ts   ← Auth middleware, rate limiting
│   │   │   │       └── trpc.ts         ← tRPC init
│   │   │   │
│   │   │   └── types/
│   │   │       ├── chat.ts
│   │   │       ├── message.ts
│   │   │       ├── user.ts
│   │   │       ├── socket.ts
│   │   │       └── index.ts
│   │   │
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   ├── migrations/
│   │   │   └── seed.ts
│   │   │
│   │   ├── public/
│   │   │   ├── icons/
│   │   │   └── sounds/                ← notification.mp3
│   │   │
│   │   ├── tests/
│   │   │   ├── unit/
│   │   │   ├── integration/
│   │   │   └── e2e/
│   │   │
│   │   ├── .env.example
│   │   ├── next.config.ts
│   │   ├── tailwind.config.ts
│   │   └── package.json
│   │
│   └── ws-server/                  ← Standalone Socket.io server
│       ├── src/
│       │   ├── index.ts            ← Server entry point
│       │   ├── socket/
│       │   │   ├── handlers/
│       │   │   │   ├── message.handler.ts
│       │   │   │   ├── presence.handler.ts
│       │   │   │   ├── typing.handler.ts
│       │   │   │   └── room.handler.ts
│       │   │   ├── middleware/
│       │   │   │   ├── auth.middleware.ts
│       │   │   │   └── ratelimit.middleware.ts
│       │   │   └── socket-server.ts  ← Socket.io server init
│       │   ├── services/
│       │   │   ├── message.service.ts
│       │   │   ├── presence.service.ts
│       │   │   └── notification.service.ts
│       │   ├── lib/
│       │   │   ├── db.ts
│       │   │   ├── redis.ts
│       │   │   └── logger.ts
│       │   └── types/
│       │
│       ├── .env.example
│       └── package.json
│
├── packages/                       ← Shared packages (monorepo)
│   ├── types/                      ← Shared TypeScript types
│   │   ├── src/
│   │   │   ├── socket-events.ts    ← Socket event types (shared)
│   │   │   ├── message.ts
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   └── validations/                ← Shared Zod schemas
│       ├── src/
│       │   ├── message.schema.ts
│       │   ├── user.schema.ts
│       │   └── index.ts
│       └── package.json
│
├── turbo.json                      ← Turborepo config
├── package.json                    ← Workspace root
└── README.md
```

**Note:** The monorepo structure using **Turborepo** is the right call here. It's free, maintained by Vercel, and looks impressive. Shared `types` and `validations` packages ensure full type safety from DB to WebSocket to client.

---

# PART 6 — UI/UX IMPLEMENTATION STRATEGY {#part-6}

## Sidebar Implementation

```tsx
// Sidebar uses a panel system with Framer Motion
// Each "panel" slides in from the right, replacing the chat list

type SidebarPanel = 'chats' | 'search' | 'new-chat' | 'profile' | 'settings';

// State: uiStore.sidebarPanel
// Transition: AnimatePresence + motion.div with x: 0 → x: -100% for exit
```

**Chat list item structure:**
```tsx
function ChatListItem({ chat, isActive }: { chat: ChatListItem, isActive: boolean }) {
  // Key optimization: memo this component to prevent re-renders
  // Only re-render when chat.lastMessageAt, chat.unreadCount, or isActive changes
  return (
    <motion.div
      whileHover={{ backgroundColor: 'var(--hover-bg)' }}
      className={cn("flex items-center gap-3 px-3 py-2 cursor-pointer", 
        isActive && "bg-[var(--selected-bg)]")}
    >
      <div className="relative flex-shrink-0">
        <Avatar src={chat.avatarUrl} name={chat.name} size={49} />
        {chat.isOnline && <OnlineIndicator />}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-baseline">
          <span className="font-medium text-sm truncate">{chat.name}</span>
          <span className={cn("text-xs flex-shrink-0 ml-1",
            chat.unreadCount > 0 ? "text-[var(--green)]" : "text-[var(--text-secondary)]"
          )}>
            {formatTimestamp(chat.lastMessageAt)}
          </span>
        </div>
        <div className="flex justify-between items-center mt-0.5">
          <div className="flex items-center gap-1 min-w-0">
            {chat.lastMessageSenderId === currentUserId && (
              <MessageStatusTicks status={chat.lastMessageStatus} />
            )}
            <span className="text-sm text-[var(--text-secondary)] truncate">
              {chat.lastMessagePreview}
            </span>
          </div>
          {chat.unreadCount > 0 && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="bg-[var(--green)] text-white text-xs rounded-full h-5 min-w-5 px-1 flex items-center justify-center"
            >
              {chat.unreadCount > 99 ? '99+' : chat.unreadCount}
            </motion.span>
          )}
        </div>
      </div>
    </motion.div>
  );
}
```

## MessageList: Virtualized Implementation

```tsx
import { useVirtualizer } from '@tanstack/react-virtual';

function MessageList({ chatId }: { chatId: string }) {
  const parentRef = useRef<HTMLDivElement>(null);
  const { messages, fetchNextPage, hasNextPage } = useInfiniteMessages(chatId);
  
  // Flatten all pages into single array (reversed: oldest first)
  const allMessages = useMemo(() => 
    messages.pages.flatMap(p => p.messages).reverse(), 
    [messages.pages]
  );
  
  // Group messages for bubble grouping logic
  const groupedMessages = useMemo(() => groupMessages(allMessages), [allMessages]);
  
  const virtualizer = useVirtualizer({
    count: groupedMessages.length,
    getScrollElement: () => parentRef.current,
    estimateSize: (i) => estimateMessageHeight(groupedMessages[i]),
    // Overscan: render 5 items above/below viewport for smooth scroll
    overscan: 5,
    // Stick to bottom behavior
    initialOffset: Number.MAX_SAFE_INTEGER,
  });

  // Scroll to bottom on new messages (only if already at bottom)
  useEffect(() => {
    if (isAtBottom) {
      virtualizer.scrollToIndex(groupedMessages.length - 1, { behavior: 'smooth' });
    }
  }, [allMessages.length]);

  // Trigger pagination when scrolled to top
  const onScroll = useCallback(() => {
    if (parentRef.current?.scrollTop === 0 && hasNextPage) {
      fetchNextPage();
    }
  }, [hasNextPage, fetchNextPage]);

  return (
    <div ref={parentRef} className="flex-1 overflow-y-auto" onScroll={onScroll}>
      <div style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
        {virtualizer.getVirtualItems().map(virtualItem => (
          <div
            key={virtualItem.key}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              transform: `translateY(${virtualItem.start}px)`,
            }}
            ref={virtualizer.measureElement}
            data-index={virtualItem.index}
          >
            <MessageRow item={groupedMessages[virtualItem.index]} />
          </div>
        ))}
      </div>
    </div>
  );
}
```

## Message Bubble Grouping Algorithm

```typescript
type MessageGroup = {
  type: 'message';
  message: Message;
  isFirst: boolean;  // Show avatar, rounded corners
  isLast: boolean;   // Show tail
} | {
  type: 'date-separator';
  date: Date;
} | {
  type: 'unread-separator';
  count: number;
};

function groupMessages(messages: Message[]): MessageGroup[] {
  const result: MessageGroup[] = [];
  const GROUP_TIME_THRESHOLD = 5 * 60 * 1000; // 5 minutes
  
  for (let i = 0; i < messages.length; i++) {
    const msg = messages[i];
    const prev = messages[i - 1];
    const next = messages[i + 1];
    
    // Add date separator if day changed
    if (!prev || !isSameDay(prev.createdAt, msg.createdAt)) {
      result.push({ type: 'date-separator', date: msg.createdAt });
    }
    
    // Determine grouping
    const sameSenderAsPrev = prev?.senderId === msg.senderId 
      && (msg.createdAt.getTime() - prev.createdAt.getTime()) < GROUP_TIME_THRESHOLD;
    const sameSenderAsNext = next?.senderId === msg.senderId
      && (next?.createdAt.getTime() - msg.createdAt.getTime()) < GROUP_TIME_THRESHOLD;
    
    result.push({
      type: 'message',
      message: msg,
      isFirst: !sameSenderAsPrev,
      isLast: !sameSenderAsNext,
    });
  }
  
  return result;
}
```

## Typing Indicator

```typescript
// useTypingIndicator hook — both sending and receiving

export function useTypingIndicator(chatId: string) {
  const socket = useSocket();
  const setTyping = useTypingStore(s => s.setTyping);
  const typingUsers = useTypingStore(s => s.getTypingUsers(chatId));
  
  // Sending: throttle typing_start, auto-stop after 5s
  const typingTimeoutRef = useRef<NodeJS.Timeout>();
  
  const onInputChange = useCallback(() => {
    socket.emit('typing_start', { chatId });
    
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('typing_stop', { chatId });
    }, 5000);
  }, [chatId, socket]);
  
  const onInputBlur = useCallback(() => {
    clearTimeout(typingTimeoutRef.current);
    socket.emit('typing_stop', { chatId });
  }, [chatId, socket]);
  
  // Receiving: update Zustand store
  useEffect(() => {
    socket.on('user_typing', ({ chatId: cId, userId, isTyping }) => {
      setTyping(cId, userId, isTyping);
    });
  }, [socket, setTyping]);
  
  return { typingUsers, onInputChange, onInputBlur };
}
```

## Composer Implementation

```tsx
function Composer({ chatId }: { chatId: string }) {
  const [content, setContent] = useState('');
  const [attachments, setAttachments] = useState<File[]>([]);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const { mutate: sendMessage } = useSendMessage(chatId);
  const { onInputChange, onInputBlur } = useTypingIndicator(chatId);
  
  const handleSend = () => {
    if (!content.trim() && !attachments.length) return;
    sendMessage({ content, attachments, replyToId: replyTo?.id });
    setContent('');
    setAttachments([]);
    setReplyTo(null);
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };
  
  return (
    <div className="flex-shrink-0 bg-[var(--composer-bg)] px-4 py-3">
      {replyTo && <ReplyPreview message={replyTo} onCancel={() => setReplyTo(null)} />}
      {attachments.length > 0 && <AttachmentPreview files={attachments} onRemove={...} />}
      <div className="flex items-center gap-2">
        <EmojiPickerButton onSelect={(emoji) => setContent(c => c + emoji)} />
        <AttachmentButton onFilesSelected={setAttachments} />
        <div className="flex-1">
          <textarea
            value={content}
            onChange={(e) => { setContent(e.target.value); onInputChange(); }}
            onBlur={onInputBlur}
            onKeyDown={handleKeyDown}
            placeholder="Type a message"
            rows={1}
            className="w-full resize-none bg-transparent outline-none text-sm"
            style={{ maxHeight: 120 }} // Auto-grows up to 120px
          />
        </div>
        <SendButton onClick={handleSend} hasContent={!!content.trim() || !!attachments.length} />
      </div>
    </div>
  );
}
```

## Animation Library Recommendations

```typescript
// Framer Motion usage patterns for this app:

// 1. Sidebar panel transition
<AnimatePresence mode="wait">
  <motion.div
    key={activePanel}
    initial={{ x: '100%', opacity: 0 }}
    animate={{ x: 0, opacity: 1 }}
    exit={{ x: '-100%', opacity: 0 }}
    transition={{ type: 'tween', duration: 0.2 }}
  >
    {renderPanel(activePanel)}
  </motion.div>
</AnimatePresence>

// 2. New message appear
<motion.div
  initial={{ opacity: 0, y: 8, scale: 0.97 }}
  animate={{ opacity: 1, y: 0, scale: 1 }}
  transition={{ duration: 0.15, ease: 'easeOut' }}
>
  <MessageBubble />
</motion.div>

// 3. Reaction emoji bounce
<motion.span
  initial={{ scale: 0 }}
  animate={{ scale: 1 }}
  transition={{ type: 'spring', stiffness: 500, damping: 15 }}
>
  {emoji}
</motion.span>

// 4. Mobile panel slide (chat opens)
<motion.div
  initial={{ x: '100%' }}
  animate={{ x: 0 }}
  transition={{ type: 'spring', stiffness: 400, damping: 40 }}
>
  <ChatWindow />
</motion.div>
```

## Loading Skeleton Strategy

```tsx
// Message skeleton — mimics real message shape
function MessageSkeleton({ isMine = false }: { isMine?: boolean }) {
  return (
    <div className={cn("flex px-4 py-1", isMine ? "justify-end" : "justify-start")}>
      {!isMine && <div className="w-8 h-8 rounded-full bg-[var(--skeleton-bg)] mr-2 mt-1 animate-pulse" />}
      <div className={cn("rounded-lg animate-pulse bg-[var(--skeleton-bg)]",
        isMine ? "rounded-br-none" : "rounded-bl-none"
      )} style={{ width: `${Math.random() * 150 + 80}px`, height: 40 }} />
    </div>
  );
}

// Render 8 skeletons with alternating mine/theirs pattern
function MessageListSkeleton() {
  const pattern = [false, true, true, false, true, false, false, true];
  return (
    <div className="flex flex-col py-4">
      {pattern.map((isMine, i) => <MessageSkeleton key={i} isMine={isMine} />)}
    </div>
  );
}
```

---

# PART 7 — PERFORMANCE ENGINEERING {#part-7}

## Virtualization Strategy

Chat lists and message lists **must** be virtualized. The browser cannot handle 10,000 DOM nodes.

```typescript
// TanStack Virtual: dynamic sizing (messages have variable height)
const virtualizer = useVirtualizer({
  count: items.length,
  getScrollElement: () => containerRef.current,
  estimateSize: () => 60,        // Initial estimate (px)
  measureElement: (el) => el.getBoundingClientRect().height, // Measure actual
  overscan: 5,
});
```

**Key insight:** Use `measureElement` (auto-measure after render) rather than fixed `estimateSize`. The initial estimate is just for scroll thumb sizing; actual layout uses measured values.

## React Rendering Optimization

```typescript
// 1. Memoize message bubbles — MOST IMPORTANT
const MessageBubble = memo(({ message }: { message: Message }) => {
  // Only re-renders when message object changes (e.g., status update)
}, (prev, next) => {
  return prev.message.id === next.message.id &&
         prev.message.status === next.message.status &&
         prev.message.reactions?.length === next.message.reactions?.length;
});

// 2. Memoize chat list items
const ChatListItem = memo(({ chat }: ...) => {}, 
  (prev, next) => prev.chat.updatedAt === next.chat.updatedAt
);

// 3. Stable callbacks in hooks
const handleSend = useCallback(() => { ... }, [chatId]);

// 4. Avoid creating objects/arrays in render
// BAD:
<MessageBubble style={{ color: 'red' }} /> // New object every render

// GOOD:
const style = useMemo(() => ({ color: 'red' }), []);
<MessageBubble style={style} />

// 5. Use Zustand selectors to prevent unnecessary re-renders
// BAD:
const store = useUIStore(); // Subscribes to entire store

// GOOD:
const activeChatId = useUIStore(s => s.activeChatId); // Only re-renders on activeChatId change
```

## WebSocket Optimization

```typescript
// 1. Batch status updates — don't emit per-message, emit per-chat
socket.emit('mark_read', { chatId, lastMessageId }); // Marks ALL up to this ID

// 2. Throttle presence heartbeats
const heartbeat = setInterval(() => socket.emit('heartbeat'), 30_000);

// 3. Throttle typing events
const emitTyping = throttle(() => socket.emit('typing_start', { chatId }), 3000);

// 4. Use socket.io acknowledgments for guaranteed delivery (not fire-and-forget)
socket.emit('send_message', payload, (ack) => {
  if (ack.success) updateMessageStatus(ack.messageId, 'sent');
  else markMessageFailed(payload.tempId);
});

// 5. Cleanup on unmount — avoid event listener leaks
useEffect(() => {
  socket.on('new_message', handleNewMessage);
  return () => socket.off('new_message', handleNewMessage);
}, []);
```

## Image Optimization

```tsx
// 1. next/image for all images
<Image
  src={message.imageUrl}
  alt="Message image"
  width={300}
  height={200}
  placeholder="blur"
  blurDataURL={message.blurhash} // Generate at upload time
  loading="lazy"
  className="rounded-lg cursor-pointer"
  onClick={() => openMediaPreview(message.imageUrl)}
/>

// 2. Generate blurhash on upload (Node.js)
import { encode } from 'blurhash';
const blurhash = encode(imageData, width, height, 4, 4);
// Store in Attachment.blurhash column

// 3. Responsive images — avoid full-size on mobile
<Image
  src={url}
  sizes="(max-width: 768px) 250px, 350px"
  fill={false}
  width={350}
  height={250}
/>
```

## Code Splitting Strategy

```typescript
// Lazy load heavy components
const EmojiPicker = dynamic(() => import('@/components/composer/EmojiPicker'), {
  loading: () => <LoadingSpinner size="sm" />,
  ssr: false, // Client-only
});

const MediaPreviewModal = dynamic(() => import('@/components/media/MediaPreviewModal'), {
  ssr: false,
});

const MediaGallery = dynamic(() => import('@/components/media/MediaGallery'), {
  ssr: false,
});

// Route-level code splitting is automatic with Next.js App Router
// Each page.tsx is a separate bundle
```

## Optimistic Rendering Pattern

The complete optimistic message flow:

```typescript
function useSendMessage(chatId: string) {
  const queryClient = useQueryClient();
  const socket = useSocket();
  
  return useMutation({
    mutationFn: (payload: SendMessagePayload) => {
      return new Promise((resolve, reject) => {
        // Use socket acknowledgment for confirmation
        socket.timeout(5000).emit('send_message', payload, (err, ack) => {
          if (err || !ack.success) reject(err || new Error(ack.error));
          else resolve(ack);
        });
      });
    },
    
    onMutate: (payload) => {
      // Create optimistic message
      const tempId = `temp-${Date.now()}`;
      const optimisticMsg: Message = {
        id: tempId,
        chatId,
        senderId: currentUser.id,
        content: payload.content,
        status: 'sending',
        createdAt: new Date(),
        // ...
      };
      
      // Add to cache
      queryClient.setQueryData(messageKeys.list(chatId), addMessage(optimisticMsg));
      
      return { tempId };
    },
    
    onSuccess: (ack, payload, context) => {
      // Replace temp with real
      queryClient.setQueryData(
        messageKeys.list(chatId), 
        replaceMessage(context.tempId, ack.message)
      );
    },
    
    onError: (error, payload, context) => {
      // Mark as failed (don't remove — allow retry)
      queryClient.setQueryData(
        messageKeys.list(chatId),
        markMessageFailed(context.tempId)
      );
    },
  });
}
```

## Server Components vs Client Components

```
Strategy:
├── Server Components (default, no 'use client'):
│   ├── app/(main)/layout.tsx         ← Initial session check, layout shell
│   ├── app/(main)/chat/[chatId]/page.tsx ← Initial data fetch
│   └── components/sidebar/SidebarServer.tsx ← Initial chat list (first paint)
│
└── Client Components ('use client'):
    ├── All interactive components (Composer, ChatList, MessageList)
    ├── All Framer Motion components
    ├── Socket.io Provider
    └── Zustand providers

Rule: Leaf nodes are client. Layout shells are server.
```

## Common Chat App Performance Mistakes

1. **Not virtualizing message lists** → App freezes with 500+ messages
2. **Re-fetching entire chat list on every message** → Sidebar flickers constantly
3. **Creating new message objects on every socket event** → React rerenders everything
4. **Not debouncing scroll handlers** → Main thread jank
5. **Loading all chat history at once** → First load is 30+ seconds
6. **Not memoizing message bubbles** → 200 messages re-render when 1 changes
7. **Inline socket event handlers** → New handler registered on every render, memory leak
8. **not using `key` on virtual items** → React can't diff correctly
9. **Syncing presence via PostgreSQL** → Database thrashing, use Redis
10. **Not using WebP for uploaded images** → 3x larger files than needed

---

# PART 8 — SECURITY & PRODUCTION READINESS {#part-8}

## Authentication Security

```typescript
// NextAuth config (auth.ts)
export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(db),
  session: { strategy: 'jwt', maxAge: 30 * 24 * 60 * 60 }, // 30 days
  providers: [
    Google({ ... }),
    Credentials({
      async authorize(credentials) {
        // ALWAYS hash passwords with bcrypt (cost factor 12+)
        const user = await db.user.findUnique({ where: { email: credentials.email } });
        if (!user || !await bcrypt.compare(credentials.password, user.passwordHash)) {
          return null; // Never reveal which is wrong (timing-safe comparison)
        }
        return user;
      }
    })
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) token.userId = user.id;
      return token;
    },
    session({ session, token }) {
      session.user.id = token.userId;
      return session;
    }
  }
});
```

## WebSocket Security

```typescript
// Socket.io auth middleware
io.use(async (socket, next) => {
  const token = socket.handshake.auth.token;
  
  if (!token) return next(new Error('No token'));
  
  try {
    // Verify JWT issued by NextAuth
    const payload = await jwtVerify(token, new TextEncoder().encode(process.env.NEXTAUTH_SECRET));
    socket.data.userId = payload.payload.sub;
    next();
  } catch {
    next(new Error('Invalid token'));
  }
});

// Validate chat membership on every message event
async function validateChatMembership(userId: string, chatId: string): Promise<boolean> {
  const member = await db.chatMember.findUnique({
    where: { chatId_userId: { chatId, userId } },
    select: { leftAt: true }
  });
  return !!member && !member.leftAt;
}
```

## Rate Limiting

```typescript
// Tiered rate limits using Upstash Redis
const messageLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(60, '1 m'),   // 60 messages per minute
  prefix: 'rl:msg',
});

const apiLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(100, '1 m'),  // 100 API calls per minute
  prefix: 'rl:api',
});

const uploadLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.fixedWindow(10, '1 m'),     // 10 uploads per minute
  prefix: 'rl:upload',
});

// tRPC middleware
const rateLimitMiddleware = t.middleware(async ({ ctx, next }) => {
  const { success } = await apiLimiter.limit(ctx.session.user.id);
  if (!success) throw new TRPCError({ code: 'TOO_MANY_REQUESTS' });
  return next();
});
```

## File Upload Validation

```typescript
// Server-side validation (in UploadThing config or upload endpoint)
const ALLOWED_MIME_TYPES = [
  'image/jpeg', 'image/png', 'image/webp', 'image/gif',
  'video/mp4', 'video/webm',
  'audio/mpeg', 'audio/ogg', 'audio/webm',
  'application/pdf',
];

const MAX_FILE_SIZES = {
  image: 10 * 1024 * 1024,   // 10MB
  video: 100 * 1024 * 1024,  // 100MB
  audio: 20 * 1024 * 1024,   // 20MB
  document: 50 * 1024 * 1024, // 50MB
};

// CRITICAL: Never trust client-provided MIME type
// Verify using file-type library (reads magic bytes)
import { fileTypeFromBuffer } from 'file-type';
const fileType = await fileTypeFromBuffer(buffer);
if (!ALLOWED_MIME_TYPES.includes(fileType?.mime)) {
  throw new Error('Invalid file type');
}
```

## XSS Protection

```typescript
// 1. Never use dangerouslySetInnerHTML for message content
// BAD:
<div dangerouslySetInnerHTML={{ __html: message.content }} />

// GOOD: Render as text, parse markdown/links safely
import DOMPurify from 'dompurify'; // Client-side sanitization
import { parseLinks } from '@/lib/utils'; // Custom link parser

function MessageText({ content }: { content: string }) {
  // Parse markdown links, emoji, mentions — but never raw HTML
  const parsed = parseLinks(content); // Returns React elements, never HTML strings
  return <span>{parsed}</span>;
}

// 2. Content Security Policy (next.config.ts)
const headers = [
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-eval'", // Next.js needs unsafe-eval in dev
      "img-src 'self' data: https://your-r2-domain.com",
      "connect-src 'self' wss://your-socket-server.railway.app",
    ].join('; ')
  }
];
```

## Message Sanitization

```typescript
// Sanitize on INPUT before storing to DB
import { z } from 'zod';

const messageSchema = z.object({
  content: z.string()
    .max(4096, 'Message too long')
    .transform(str => str.trim())
    // Strip null bytes, control characters
    .transform(str => str.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')),
  chatId: z.string().cuid(),
  type: z.enum(['TEXT', 'IMAGE', 'DOCUMENT']),
});
```

## Environment Variable Management

```bash
# .env.example (commit this)
DATABASE_URL=postgresql://...
DIRECT_URL=postgresql://...  # For Neon migrations
NEXTAUTH_SECRET=            # Generate: openssl rand -base64 32
NEXTAUTH_URL=http://localhost:3000
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
UPLOADTHING_SECRET=
UPLOADTHING_APP_ID=
SOCKET_SERVER_URL=http://localhost:4000
SOCKET_SERVER_SECRET=       # Shared secret for Next.js ↔ Socket server communication
WEB_PUSH_PUBLIC_KEY=
WEB_PUSH_PRIVATE_KEY=
WEB_PUSH_EMAIL=

# NEVER commit .env or .env.local
# Use Vercel Environment Variables UI for production
```

## Authorization Strategy (tRPC procedure guards)

```typescript
// Layered authorization checks
const protectedProcedure = publicProcedure
  .use(isAuthenticated)   // Must be logged in
  .use(rateLimitUser);    // Rate limited

const chatProcedure = protectedProcedure
  .input(z.object({ chatId: z.string() }))
  .use(async ({ ctx, input, next }) => {
    // Verify user is a member of this chat
    const member = await ctx.db.chatMember.findUnique({
      where: { chatId_userId: { chatId: input.chatId, userId: ctx.session.user.id } }
    });
    if (!member || member.leftAt) {
      throw new TRPCError({ code: 'FORBIDDEN' });
    }
    return next({ ctx: { ...ctx, chatMember: member } });
  });

// Usage:
const sendMessage = chatProcedure
  .input(messageSchema)
  .mutation(async ({ ctx, input }) => {
    // ctx.chatMember is guaranteed to exist here
    // ...
  });
```

---

# PART 9 — DEVELOPMENT ROADMAP {#part-9}

## Phase 1: Foundation (Week 1–2) — Core Infrastructure
**Goal:** Working auth, database, basic layout shell

### Tasks:
- [ ] Initialize Turborepo monorepo with Next.js app + ws-server
- [ ] Configure TypeScript strict mode, ESLint, Prettier
- [ ] Set up Neon database + Prisma schema (users, chats, messages tables only)
- [ ] Implement NextAuth v5 with Google + Email/Password
- [ ] Create basic app layout (sidebar shell + chat area shell)
- [ ] Set up Tailwind + shadcn/ui
- [ ] Implement dark/light mode with CSS custom properties
- [ ] Set up tRPC with basic `users` and `chats` routers
- [ ] Deploy Next.js to Vercel (configure env vars)

**Complexity:** Medium  
**Avoid:** Don't build real-time yet. Get the foundation solid.  
**Testing:** Verify auth flow end-to-end (register → login → session → logout)

## Phase 2: Real-Time Core (Week 2–3) — The Heart of the App
**Goal:** Real messages flowing between two users in real-time

### Tasks:
- [ ] Set up Socket.io server (ws-server) with Express
- [ ] Implement JWT auth middleware for Socket.io
- [ ] Implement chat rooms (join/leave logic)
- [ ] Implement `send_message` event → store in DB → fan-out to room
- [ ] Implement `new_message` event handler on frontend
- [ ] Add TanStack Query for messages (infinite scroll setup)
- [ ] Optimistic message insert (sending state)
- [ ] Message delivery ack (sent state)
- [ ] Deploy ws-server to Railway

**Complexity:** High  
**Key milestone:** Open two browser tabs, send message in one, appears in other within 100ms  
**Testing:** Manual + write a Playwright test for the full send/receive flow

## Phase 3: Chat UI Polish (Week 3–4) — Look Like WhatsApp
**Goal:** Message bubbles, grouping, sidebar, full visual fidelity

### Tasks:
- [ ] Message bubble component (in/out, tails, grouping)
- [ ] Date separators, unread separator
- [ ] Sidebar chat list with last message preview + timestamp
- [ ] Unread count badges
- [ ] Online/offline presence (Redis-backed)
- [ ] Typing indicators (both sending and receiving)
- [ ] Scroll-to-bottom FAB
- [ ] Message history pagination (cursor-based)
- [ ] Infinite scroll on message list
- [ ] Message delivery status ticks (single/double grey/blue)
- [ ] Read receipts (mark as read on chat open)

**Complexity:** Medium-High  
**Focus:** UI correctness and polish. This is what screenshots will show.

## Phase 4: Attachments & Media (Week 4–5)
**Goal:** Image sending, preview, full media experience

### Tasks:
- [ ] UploadThing integration (file upload to R2)
- [ ] Image message type (upload progress, preview, CDN display)
- [ ] Blurhash placeholder generation
- [ ] Full-screen media preview modal
- [ ] Document file messages (icon, filename, download)
- [ ] Audio message recording (MediaRecorder API)
- [ ] Attachment size/type validation
- [ ] File picker UI in composer

**Complexity:** Medium  
**Testing:** Test with various file types and sizes

## Phase 5: Group Chats + Advanced Features (Week 5–6)
**Goal:** Group functionality, emoji, reactions, search

### Tasks:
- [ ] Group chat creation flow
- [ ] Group member management (add/remove, admin)
- [ ] Emoji picker integration (emoji-mart)
- [ ] Message reactions (long-press → picker, display reaction counts)
- [ ] Reply-to message (quoted reply in composer)
- [ ] Message delete (for me / for everyone)
- [ ] In-chat search (Ctrl+F, highlight matches)
- [ ] Message forwarding
- [ ] Contact search / new chat flow

**Complexity:** Medium

## Phase 6: Advanced UX + Performance (Week 6–7)
**Goal:** Virtual scroll, push notifications, keyboard shortcuts, PWA

### Tasks:
- [ ] TanStack Virtual for message list (replace regular scroll)
- [ ] TanStack Virtual for sidebar chat list
- [ ] Keyboard shortcuts implementation
- [ ] Web Push notifications (service worker setup)
- [ ] PWA manifest (installable)
- [ ] Global search (cross-chat message search)
- [ ] Mobile responsive polish (panel transitions)
- [ ] Offline detection + queue failed messages

**Complexity:** High

## Phase 7: Testing + Production Polish (Week 7–8)
**Goal:** Test coverage, error handling, production readiness

### Tasks:
- [ ] Vitest unit tests (utils, hooks, message grouping algorithm)
- [ ] React Testing Library component tests (MessageBubble, ChatListItem)
- [ ] Playwright E2E tests (auth, send message, file upload)
- [ ] Error boundaries for all major features
- [ ] Sentry integration (both Vercel and Railway)
- [ ] Rate limiting on all tRPC procedures
- [ ] Input validation/sanitization audit
- [ ] Performance audit (Lighthouse)
- [ ] SEO meta tags / Open Graph
- [ ] Demo data seed script

**Complexity:** Medium-High  
**This phase makes the difference between a toy and a portfolio piece.**

---

# PART 10 — CURSOR AI WORKFLOW {#part-10}

## The Correct Cursor Mental Model

Cursor is a **junior engineer who types very fast**. Your job is to be the **architect and reviewer**. The biggest mistake is treating Cursor like a senior who can design your architecture for you. The workflow is:

1. **You design** the architecture, data shapes, and component APIs
2. **Cursor implements** the body of functions, boilerplate, and patterns you define
3. **You review** every output before accepting it

## Structuring Cursor Prompts

**The Four Elements of a Good Cursor Prompt:**
1. **Context:** What exists, what's already built
2. **Task:** Exactly what to build (specific, not vague)
3. **Constraints:** What to use/not use, patterns to follow
4. **Output format:** File path, function signature, return type

### Example Prompts That Work

**BAD:**
```
"Build the message component"
```

**GOOD:**
```
"Create /src/components/chat/MessageBubble.tsx

Context: We have a Message type defined in /src/types/message.ts. 
The component is used inside MessageList.tsx which is virtualized 
using TanStack Virtual. isFirst and isLast come from the 
groupMessages() algorithm in /src/lib/messageGrouping.ts.

Task: Implement MessageBubble component that:
- Renders outgoing (right) and incoming (left) bubbles
- Uses CSS variables: --bubble-out, --bubble-in, --text-primary
- Shows tail (using CSS ::after pseudo-element) only when isLast=true
- First message in group shows avatar (incoming) or no avatar (outgoing)
- Shows MessageStatusTicks component (already exists at /src/components/chat/MessageStatusTicks.tsx)
- Wraps content in a max-w-[65%] container
- Handles type TEXT, IMAGE, DOCUMENT

Constraints:
- Use Tailwind only, no inline styles except CSS variables
- memo() the component with custom comparator
- No animations (handled by parent MessageList)
- Do NOT fetch data, receives all props

Return: Complete TSX file with proper TypeScript types"
```

### Prompt Templates by Use Case

**For a new hook:**
```
"Create /src/hooks/useTypingIndicator.ts

This hook manages typing indicator state for a chat.

It needs:
- Input: chatId: string
- Uses: useSocket() from /src/lib/socket/socket-client.ts
- Uses: useTypingStore from /src/stores/typingStore.ts

Behavior:
1. On call to onInputChange(): emit 'typing_start' to socket (max once per 3s using throttle from lodash)
2. Set 5s timeout to auto-emit 'typing_stop' if no further input
3. On onInputBlur(): clear timeout, emit 'typing_stop'
4. Listen to 'user_typing' socket events, update typingStore

Returns: { typingUsers: User[], onInputChange: () => void, onInputBlur: () => void }

Cleanup: Remove socket listeners on unmount, clear timeouts"
```

**For a tRPC procedure:**
```
"Add to /src/server/trpc/router/messages.ts

Add 'getMessages' procedure:
- Input: { chatId: string, cursor?: string, limit?: number (default 30) }
- Protected (must use protectedProcedure)
- Validate user is member of chatId (throw FORBIDDEN if not)
- Query: cursor-based pagination on messages table
  - Where: chat_id = chatId AND created_at < cursor (if cursor provided)
  - Order: created_at DESC, limit + 1 (for hasMore detection)
  - Include: sender (id, name, avatarUrl), attachments
  - Exclude: deletedForAll = true messages (show placeholder instead)
- Return: { messages: Message[], nextCursor: string | null, hasMore: boolean }

Use the existing db and ctx.session.user.id"
```

## Avoiding AI Spaghetti Code

### Rules File (.cursorrules or cursor.rules.json)

Create a `.cursorrules` file at the project root:

```
# WhatsApp Clone — Cursor Rules

## Architecture
- This is a Next.js 14 App Router project with tRPC, Prisma, Socket.io, Zustand
- All server mutations go through tRPC procedures OR socket.io events
- NEVER fetch data directly in components — use hooks or tRPC
- NEVER import server-only code (prisma, redis) in client components
- NEVER use React useState for server state — use TanStack Query

## File Conventions
- Components: PascalCase.tsx
- Hooks: camelCase.ts starting with 'use'
- Stores: camelCase.ts ending with 'Store' 
- Utilities: camelCase.ts
- Types: PascalCase.ts

## Styling
- Use Tailwind utility classes only
- Use CSS variables for theme colors (--bg-primary, --text-primary, etc.)
- Never use inline styles for colors/spacing (use CSS vars + Tailwind)
- cn() utility from /src/lib/utils.ts for conditional classes

## TypeScript
- Strict mode is ON — no 'any' types
- Use Zod for all input validation
- All tRPC inputs MUST have Zod schemas
- All socket event payloads must use types from /packages/types

## Performance
- memo() ALL list item components (ChatListItem, MessageBubble)
- Use useCallback for event handlers passed as props
- Never create objects/arrays inline in JSX props
- All lists with >20 items MUST be virtualized

## Security
- NEVER trust client-provided data without validation
- ALWAYS check chatMember membership before any chat operation
- NEVER put secrets in client components
- Sanitize message content before storing

## Component Patterns
- Presentational components should be pure (no data fetching)
- Container components (hooks + data) + Presentational (UI only)
- Keep components under 200 lines — split if larger
```

## Maintaining Architecture Consistency

**Before starting each Cursor session:**
1. Review the folder structure — confirm where new file goes
2. Read the existing similar file for patterns to follow
3. Open relevant type definitions in the editor (Cursor sees open files as context)
4. Write a brief comment at top of the new file describing its responsibility

**Use Cursor's `@file` references:**
```
"Implement the ChatListItem component. 

@/src/types/chat.ts — use the ChatListItem type from here
@/src/components/chat/MessageStatusTicks.tsx — import this component
@/src/lib/utils.ts — use the cn() function and formatTimestamp()
@/src/stores/uiStore.ts — use useUIStore to get activeChatId"
```

## Reviewing AI-Generated Code Checklist

Before accepting any Cursor output:

```
□ Does it follow the existing patterns in adjacent files?
□ Are all TypeScript types correct (no 'any', no casts)?
□ Are there any missing cleanup effects (socket off, interval clear)?
□ Are there any missing error handling cases?
□ Are any new dependencies imported that aren't in package.json?
□ Are any server-only modules imported in a client component?
□ Does it handle loading and error states?
□ Are event handlers wrapped in useCallback?
□ Is the component memoized if it's in a list?
□ Does it handle edge cases (empty state, null values)?
```

## Building Incrementally with AI

**The Right Increment Size:** One file or one logical unit at a time. Never ask Cursor to build "the entire sidebar" — ask it to build `SidebarHeader.tsx`, then `ChatListItem.tsx`, then `ChatList.tsx`.

**The Review Loop:**
```
Prompt → Review → Run → Fix issues manually → 
commit ("feat: add ChatListItem component") → next increment
```

**Never accept:** Multiple files at once, unless they're trivial (e.g., index.ts re-exports).

---

# PART 11 — RESUME & PORTFOLIO POSITIONING {#part-11}

## Resume Bullet Points (Copy-Ready)

```
WhatsApp Web Clone — Production-Grade Real-Time Chat Application
• Engineered full-stack real-time messaging platform using Next.js 14 (App Router), tRPC, 
  Socket.io, and PostgreSQL (Neon), serving sub-100ms message delivery via WebSocket rooms
• Implemented optimistic UI with automatic rollback for message sending, achieving 
  perceived-instant UX using TanStack Query's onMutate/onError lifecycle
• Designed cursor-based pagination for infinite message history, supporting 10,000+ 
  messages with zero performance degradation via TanStack Virtual virtualization
• Built real-time presence and typing indicator systems using Redis (Upstash) with 
  TTL-based expiration — zero database writes for ephemeral state
• Implemented message delivery state machine (sending → sent → delivered → read) 
  with fan-out architecture for group chat read receipts
• Architected Turborepo monorepo with shared TypeScript packages for end-to-end 
  type safety across Next.js, Socket.io server, and Prisma ORM
```

## GitHub README Structure

```markdown
# 💬 ChatApp — WhatsApp Web Clone

> Production-grade real-time messaging app built as a portfolio project.
> Focuses on engineering correctness, not just visual fidelity.

## ✨ Live Demo
[chat-app.vercel.app](https://...) | [Demo Video (2min)](https://...)

## 🏗 Architecture Overview
[Architecture diagram image]

## 🔑 Key Engineering Decisions

### Why tRPC over REST/GraphQL?
[2-3 sentences on type safety story]

### Cursor-based pagination for messages
[2-3 sentences on why offset breaks with real-time inserts]

### Redis for presence, PostgreSQL for persistence
[2-3 sentences on ephemeral vs durable state]

### Optimistic UI with rollback
[Code snippet showing the pattern]

## 🚀 Tech Stack
[Table with links and brief justifications]

## 📁 Project Structure
[Abbreviated folder tree]

## 🏃 Running Locally
[Clear setup instructions — must work on first try]

## 🧪 Testing
[How to run tests, what's covered]

## 🚧 Known Limitations & Future Work
[Be honest — shows maturity]
- E2E encryption (Signal Protocol) — described in architecture but not implemented
- Scale beyond 1k concurrent users requires Socket.io cluster + Redis adapter
- Voice/video calls require TURN server infrastructure

## 📐 Database Schema
[schema.prisma embedded or linked]
```

## Features to Showcase (Ranked by Interviewer Impact)

1. **Optimistic UI with rollback** — Shows senior-level thinking
2. **Cursor-based pagination** — Shows you understand database internals
3. **Redis for ephemeral state** — Shows architecture judgment
4. **tRPC end-to-end types** — Shows TypeScript mastery
5. **Virtual scroll (TanStack Virtual)** — Shows performance awareness
6. **Read receipts system** — Shows distributed systems thinking
7. **Turborepo monorepo** — Shows modern tooling knowledge
8. **Playwright E2E test suite** — Shows engineering discipline

## Demo Strategy

**Record a 2-minute demo video (Loom):**
1. Open two incognito windows side by side
2. Log in as two different users
3. Send a message — show it appears instantly (optimistic)
4. Show delivery ticks change (sending → sent → delivered → read)
5. Start typing in window 2 — show typing indicator in window 1
6. Send an image
7. Show mobile responsive view (toggle DevTools)
8. Toggle dark mode

**Screenshots for GitHub/Portfolio:**
- Split-screen showing real-time messages
- Mobile view in dark mode
- Media preview modal
- Typing indicator animation (GIF)
- Sidebar with multiple chats

## LinkedIn Post Strategy

```
"I just shipped a production-grade WhatsApp Web clone. Here's what I learned 
that most tutorials don't teach:

1. Offset pagination breaks in real-time apps (cursor-based is the fix)
2. Optimistic UI needs a rollback strategy — or users lose messages
3. Redis is the right place for presence data, not PostgreSQL
4. Virtualizing list components isn't optional at scale

Tech: Next.js 14, tRPC, Socket.io, PostgreSQL, Redis, Turborepo

Demo: [link] | GitHub: [link]"
```

## Metrics to Mention

- **Message delivery latency:** < 100ms (measure this with console.time in demo)
- **Messages rendered:** 10,000+ with virtual scroll, no jank
- **Test coverage:** ~80% on business logic, Playwright E2E for critical paths
- **Lighthouse score:** 95+ Performance (optimize for this)
- **Initial page load:** < 2s (measure with Vercel Analytics)
- **Bundle size:** < 200KB initial JS (Next.js code splitting)

---

# PART 12 — FINAL OUTPUT {#part-12}

## 1. Final Recommended Stack

```yaml
Frontend:
  Next.js 14 (App Router) + TypeScript 5
  Tailwind CSS + shadcn/ui
  Zustand + TanStack Query
  Framer Motion + TanStack Virtual
  React Hook Form + Zod

Backend:
  tRPC (Next.js API Routes)
  Socket.io (Railway-hosted Node.js server)
  NextAuth v5 (Auth.js)
  Prisma ORM

Infrastructure (All Free Tier):
  Neon (PostgreSQL, 10GB)
  Upstash Redis (10k req/day)
  Cloudflare R2 (10GB, $0 egress)
  Vercel (Next.js hosting)
  Railway (Socket.io server, $5 credit/month)

Quality:
  Vitest + React Testing Library
  Playwright (E2E)
  Sentry (error tracking)
  Vercel Analytics
```

**Monthly cost at demo scale: $0**  
**Monthly cost at 100 concurrent users: ~$5 (Railway pro)**  
**Monthly cost at 1,000 concurrent users: ~$25 (Railway + Neon pro)**

## 2. Final Architecture Summary

```
Browser ──HTTPS──► Vercel (Next.js + tRPC)
        ──WSS────► Railway (Socket.io)
                       │
              ┌────────┼────────┐
              ▼        ▼        ▼
            Neon    Upstash   Cloudflare
          Postgres   Redis      R2
```

**Key invariants:**
- All persistent data in PostgreSQL
- All ephemeral data (presence, typing) in Redis
- All files in R2/UploadThing
- All real-time events through Socket.io
- All HTTP API calls through tRPC
- All auth through NextAuth

## 3. Final Folder Structure

See Part 5 for complete structure. Key directories:
```
apps/web/src/
  components/{chat,composer,sidebar,media,common}/
  hooks/
  stores/
  lib/{trpc,socket,auth,db}/
  server/trpc/router/
  types/
apps/ws-server/src/
  socket/handlers/
  services/
packages/{types,validations}/
```

## 4. MVP Scope (6 weeks, solo developer)

**In MVP:**
- 1-on-1 messaging (real-time)
- Message delivery states (4 states)
- Typing indicators
- Online presence
- Image attachments
- Message history (paginated)
- Dark/light mode
- Mobile responsive
- Auth (Google + Email)

**Not in MVP:**
- Group chats
- Message reactions
- Audio messages
- Push notifications
- Search
- Virtual scroll (regular scroll is fine for MVP)

## 5. Advanced Feature Scope (Add after MVP)

- Group chats (Phase 5)
- Emoji reactions (Phase 5)
- Reply-to messages (Phase 5)
- Global message search (Phase 6)
- Virtual scroll (Phase 6)
- Push notifications (Phase 6)
- PWA / installable (Phase 6)
- Voice messages (Phase 4)

## 6. Deployment Plan

```
Development:
  localhost:3000 (Next.js)
  localhost:4000 (Socket.io)
  Neon dev branch
  Local Upstash Redis (or mock)

Staging (optional but recommended):
  Vercel preview deployments (auto on PR)
  Railway dev environment

Production:
  Vercel (main branch auto-deploy)
  Railway (Socket.io server)
  Neon production branch
  Upstash production instance
  Cloudflare R2 bucket
  Sentry project
```

## 7. Production Checklist

```
Security:
  □ NEXTAUTH_SECRET is cryptographically random (32+ bytes)
  □ All env vars in Vercel dashboard, NOT in code
  □ Rate limiting on all mutations
  □ File upload type/size validation
  □ Input sanitization on all user content
  □ CORS configured on Socket.io server
  □ WebSocket auth middleware active

Performance:
  □ Lighthouse score > 90
  □ Message list virtualized
  □ All images through next/image
  □ Heavy components lazily loaded
  □ No prop drilling (Zustand for shared state)
  □ Prisma queries have explain-analyze reviewed

Reliability:
  □ Error boundaries wrap all major features
  □ Sentry capturing errors in production
  □ Socket reconnection tested (kill server, bring back)
  □ Failed message retry UI works
  □ Database connection pooling configured (PgBouncer on Neon)

Testing:
  □ Critical user paths have Playwright tests
  □ Business logic (groupMessages, formatTimestamp) has unit tests
  □ tRPC procedures tested with test DB

Documentation:
  □ README has working setup instructions (test on fresh machine)
  □ .env.example is complete
  □ Architecture diagram in README
  □ Demo video linked
```

## 8. "If I Were Building This Today" Recommendations

1. **Start with the data model** — Get the Prisma schema right before writing any UI. It's cheaper to change schema than UI.

2. **Build the real-time core first** — A beautiful UI is worthless if messages don't arrive reliably. Nail the Socket.io ↔ Next.js ↔ database flow on Day 1 of Phase 2.

3. **Use tRPC's createCallerFactory for testing** — It lets you test your tRPC procedures directly without HTTP overhead.

4. **Seed script from Day 1** — Create a `prisma/seed.ts` that creates 2 test users and a chat between them. Running `npx prisma db seed` should give you a working demo in 10 seconds.

5. **Demo data with realistic content** — Use realistic messages with timestamps spread over days. Shows off date separators, message grouping, unread counts correctly.

6. **Deploy early (Week 1)** — Deploy to Vercel + Railway on day 1. Real deployments reveal issues that localhost hides.

7. **Use Cursor for boilerplate, write business logic yourself** — The message grouping algorithm, cursor pagination, optimistic update logic — write these yourself. They're what gets discussed in interviews.

8. **Record yourself building it** — Even a rough time-lapse for LinkedIn is worth doing.

## 9. Biggest Engineering Mistakes to Avoid

1. **Polling instead of WebSocket** — `setInterval(() => fetchMessages(), 1000)` is not real-time. It's expensive, slow, and embarrassing if spotted.

2. **Storing presence in PostgreSQL** — UPDATE users SET is_online = true every 30 seconds will melt your free tier.

3. **No virtual scroll** — Demonstrating the app with 50 messages and not realizing it breaks with 500 is a common demo failure.

4. **Offset pagination** — `LIMIT 30 OFFSET 60` skips/duplicates messages in real-time apps. Always cursor-based.

5. **Monolithic Socket.io handler** — One 500-line event handler file. Split into `handlers/message.handler.ts`, `handlers/presence.handler.ts`.

6. **No message deduplication** — Socket disconnects and reconnects can deliver the same message twice. Use idempotency keys (tempId from client).

7. **Re-rendering the entire chat list on every message** — This is the #1 performance killer. Zustand selector granularity + memo prevents this.

8. **Not handling the "send during reconnect" case** — Messages sent during a brief disconnect should be queued and replayed on reconnect.

9. **Raw `.env` in Docker or CI** — Secrets accidentally committed to Git are a real risk. Use `.env.example` pattern from Day 1.

10. **Building features before testing the basics** — Don't build emoji reactions before verifying that messages reliably send and receive across network interruptions.

## 10. Best Practices from Real-World Chat Applications

| Practice | Why It Matters |
|----------|---------------|
| **Cursor-based pagination** | Slack, Discord, WhatsApp all use this. Offset breaks with real-time inserts. |
| **Optimistic UI** | Discord inserts messages instantly client-side. Users hate latency. |
| **Ephemeral state in Redis** | Slack's presence system uses Redis. Don't write to DB for typing events. |
| **Message idempotency** | Any reliable system must handle duplicate delivery. Use tempId. |
| **Denormalized unread counts** | Facebook Messenger uses denormalized counters. COUNT(*) per chat doesn't scale. |
| **Fan-out on write** | New message → update all relevant caches/rooms immediately. |
| **Progressive image loading** | WhatsApp shows blurhash while image loads. Never show broken images. |
| **Soft deletes** | Never hard-delete messages. Always use deleted_at. Legal/recovery reasons. |
| **Append-only message design** | Messages are never UPDATEd in place. Edit creates a new version. |
| **Rate limiting at the edge** | All major chat apps rate-limit at multiple layers (per user, per IP, per action). |

---

## Closing Engineering Note

The difference between a beginner portfolio project and a senior portfolio project is **not** the feature count — it's the **engineering decisions** and the ability to explain the tradeoffs behind each one.

When a recruiter or interviewer looks at this project, they should see:

- "This person understood why cursor pagination exists, not just how to implement it."
- "This person made a deliberate decision to put presence in Redis, not Postgres."
- "This person wrote an optimistic update that handles the failure case."
- "This person's database schema has proper indexes."

The code is the evidence. The README tells the story. Make both excellent.

---

*Generated: WhatsApp Clone Blueprint v1.0 | Stack: Next.js 14 + tRPC + Socket.io + Prisma + Neon + Redis*
*Total infrastructure cost at demo scale: $0/month*
