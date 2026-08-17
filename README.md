# Athrivon

Sports-coaching marketplace connecting athletes, coaches, coach assistants, and venues.
An npm-workspaces monorepo with two apps:

- **`apps/web`** — Next.js 16 (App Router) frontend: public marketing site, signup/login, and the coach dashboard.
- **`apps/api`** — NestJS REST API backed by Prisma + PostgreSQL. Supabase is used for **authentication only**; all application data lives in the app's own Postgres.

## Local development

Requires Node.js >= 22.0.0 (required by `@supabase/supabase-js`) and a running Postgres (easiest: `docker compose up postgres`).

```bash
npm install
cp apps/web/.env.example apps/web/.env   # fill in Supabase keys
cp apps/api/.env.example apps/api/.env   # fill in Supabase keys + DATABASE_URL
npm run prisma:migrate                   # apply DB migrations
npm run dev:api                          # NestJS on http://localhost:3001/api
npm run dev                              # Next.js on http://localhost:3000
```

## Running with Docker

Runs the full stack (web + api + postgres + pgAdmin) as production-parity images.
Ports are offset so they don't collide with local dev: web on `4000`, api on `4001`.

```bash
npm run docker
# or: docker compose up --build
```

Open [http://localhost:4000](http://localhost:4000). Stop with `npm run docker:down`.
pgAdmin is at [http://localhost:5050](http://localhost:5050).

## How the web app is organized (`apps/web`)

The rule of thumb: **routes are thin, features own their code, primitives are shared.**

| Directory | What lives here |
| --- | --- |
| `app/` | Next.js routes only. Pages authenticate, then compose components from `features/`. `(landing)/` is the public marketing site, `dashboard/` the signed-in area. |
| `features/<feature>/` | Everything owned by one feature: its components, types, and logic. `auth/` (signup/login), `landing/` (marketing sections), `coaches/` (public coach directory), `download/` (app-download page), `dashboard/` (shared dashboard bits). |
| `features/<role>/` | Role-specific functionality, one folder per role — currently `coach/` with `profile/` and `sessions/`. **A new role gets a new folder here** plus its routes under `app/`. |
| `components/ui/` | shadcn-based design-system primitives (Button, Dialog, Select, …). No business logic. |
| `components/layout/` | The shared page shell: header and footer. |
| `lib/api/` | The boundary to the NestJS API: `client.ts` (fetch + auth header), `types.ts` (response shapes), and one endpoint module per API resource. |
| `lib/auth/` | Server-side session helpers — `getCurrentUser`, `requireUser`, `requireCoachUser` (role gating for pages). |
| `lib/supabase/` | Supabase browser/server client factories. `proxy.ts` at the app root refreshes the session cookie per request. |
| `lib/constants.ts` | Platform-wide option catalogs (sports, cities). |
| `hooks/` | Shared React hooks (`use-auth-user`, `use-save-action`). |
| `mocks/` | **All placeholder/demo data**, clearly separated from real API data. When a backend feature ships, its mock module is replaced by a `lib/api/` module and the UI stays unchanged. |

### Adding a page for a new role

1. Add the role's routes under `app/` (guard them with a `require<Role>User` helper in `lib/auth/session.ts`).
2. Put its components and logic in `features/<role>/`.
3. Reuse `components/ui/` primitives and `lib/api/` for data access; add mock data to `mocks/` if the backend isn't ready.

## How the API is organized (`apps/api`)

Standard NestJS module-per-resource layout under `src/`: `auth/` (Supabase token guard + JIT user provisioning), `users/`, `coach-profile/`, with shared `prisma/`, `supabase/`, and `common/` modules. The Prisma schema and migrations live in `prisma/`.

## Scripts (run from the repo root)

| Command | Description |
| --- | --- |
| `npm run dev` / `npm run dev:api` | Start web / API dev servers |
| `npm run build` | Production build of both apps |
| `npm run lint` | ESLint for both apps |
| `npm run type-check` | TypeScript checks for both apps |
| `npm run prisma:migrate` | Apply/create DB migrations |
| `npm run db:studio` | Prisma Studio |
| `npm run docker` / `npm run docker:down` | Full stack via Docker Compose |

## Status notes

- Fully DB-backed: signup/login (email + Google OAuth), user provisioning, and the entire coach profile (sports, experience, certifications, achievements, media, addresses).
- Demo-only (data in `apps/web/mocks/`): the public coach directory and availability pages, the sessions calendar, testimonials, and venues-near-you. See `docs/evaluation-sessions-plan.md` for the planned real data model behind sessions.
