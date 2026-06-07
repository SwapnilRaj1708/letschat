## Learned User Preferences

- Treat `docs/architecture/whatsapp-clone-blueprint.md` as the source of truth; do not simplify the architecture, substitute technologies, or remove blueprint features.
- Prefer implementation over instructions: create files, wire integrations, and modify the repo directly rather than only describing steps.
- Use Prettier (with `prettier-plugin-tailwindcss`) as the project formatter; keep ESLint for linting rather than migrating to Biome unless explicitly requested.
- Open the monorepo root (`letschat`) in the editor so root Prettier and Tailwind plugin config apply across `apps/*` and `packages/*`.
- Use the Roboto font stack (`Roboto Variable`, Roboto, Helvetica Neue, Helvetica, sans-serif) for the web app UI.
- For scoped layout tweaks, change only the files explicitly named unless broader edits are requested.
- When fixing issues, verify with the relevant project commands and give concise explanations.

## Learned Workspace Facts

- Turborepo monorepo using pnpm workspaces with `apps/web` (Next.js) and `apps/ws-server` (Socket.io).
- Shared packages: `packages/db` (Prisma schema/client), `packages/types`, `packages/validations`.
- Documented engineering choices: Prisma v6, Tailwind v3.4, shared `packages/db`, socket auth via short-lived JWT signed with `SOCKET_SERVER_SECRET`.
- Auth route protection uses Auth.js v5 middleware (`auth.config.ts` `authorized` callback); redundant session checks in route layouts are optional.
- Root `pnpm dev` starts both Next.js (:3000) and ws-server (:4000); socket features require ws-server to be running.
- Code quality at repo root: Prettier 3 + tailwind plugin, ESLint 9 flat config, Husky + lint-staged.
- Database workflows from root: `pnpm db:setup` runs push, full-text search SQL, and seed; schema lives in `packages/db`.
