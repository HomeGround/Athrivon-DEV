# Athrivon

Sports-coaching marketplace connecting athletes, coaches, coach assistants, and venues.
An npm-workspaces monorepo with two apps:

- **`apps/web`** — Next.js 16 (App Router) frontend: public marketing site, signup/login, and the coach dashboard.
- **`apps/api`** — NestJS REST API backed by Prisma + PostgreSQL. Supabase is used for **authentication only**; all application data lives in the app's own Postgres.

This document is a complete setup guide for a new developer on **macOS or Windows** — from an empty machine to a running app. If you get stuck, check the [Troubleshooting](#troubleshooting) section near the bottom before asking around.

---

## Table of contents

1. [Prerequisites](#1-prerequisites)
2. [Get the code](#2-get-the-code)
3. [Set up a Supabase project](#3-set-up-a-supabase-project)
4. [Configure environment variables](#4-configure-environment-variables)
5. [Start Postgres](#5-start-postgres)
6. [Install dependencies and apply migrations](#6-install-dependencies-and-apply-migrations)
7. [Run the app](#7-run-the-app)
8. [Verify it worked](#8-verify-it-worked)
9. [Running the whole stack with Docker](#running-the-whole-stack-with-docker)
10. [Project structure](#project-structure)
11. [Scripts reference](#scripts-reference)
12. [Troubleshooting](#troubleshooting)
13. [Status notes](#status-notes)

---

## 1. Prerequisites

You need four things installed before you touch the repo. Click your OS below.

### Node.js 22 or newer

This project requires **Node.js >= 22.0.0** — a hard requirement of `@supabase/supabase-js`, not just a suggestion. Something older will still mostly run, but `npm install` will print `EBADENGINE` warnings and you risk hitting a runtime API Node doesn't have.

**macOS**
- Easiest: install [Homebrew](https://brew.sh) if you don't have it, then:
  ```bash
  brew install node@22
  brew link --overwrite node@22
  ```
- Alternative (recommended if you'll ever need multiple Node versions): install [nvm](https://github.com/nvm-sh/nvm), then:
  ```bash
  nvm install 22
  nvm use 22
  ```

**Windows**
- Easiest: download the **Node.js 22.x LTS Windows installer** from [nodejs.org](https://nodejs.org) and run it (accept the defaults, including "Add to PATH").
- Alternative (recommended if you'll ever need multiple Node versions): install [nvm-windows](https://github.com/coreybutler/nvm-windows), then in PowerShell:
  ```powershell
  nvm install 22.12.0
  nvm use 22.12.0
  ```

Verify either way:
```bash
node -v   # should print v22.x.x or higher
npm -v
```

### Git

**macOS** — already installed if you have Xcode Command Line Tools (`xcode-select --install`), or `brew install git`.

**Windows** — install [Git for Windows](https://git-scm.com/download/win). This also gives you **Git Bash**, a Unix-like shell — the commands in this README are written for it. If you'd rather use PowerShell, everything works there too except `cp`/`ls`/`rm`/`cat`, which PowerShell already aliases to its own equivalents, so in practice the same commands run unchanged in both. Plain `cmd.exe` is the one shell where you'd need to substitute `copy` for `cp`.

### Docker Desktop

Used to run Postgres (required) and, optionally, the whole app stack.

**macOS** — download [Docker Desktop for Mac](https://www.docker.com/products/docker-desktop/) (choose Apple Silicon or Intel based on your machine).

**Windows** — download [Docker Desktop for Windows](https://www.docker.com/products/docker-desktop/). It requires **WSL2** — the installer offers to enable this for you; if prompted, restart Windows and let it finish. You'll need Windows 10 64-bit (Pro/Enterprise/Education, or Home with WSL2) or Windows 11.

Verify:
```bash
docker --version
docker compose version
```

### A Supabase account

Free tier is enough. You'll create a project in [step 3](#3-set-up-a-supabase-project) below. Sign up at [supabase.com](https://supabase.com) now if you don't have an account.

> No native compilers are needed for this project (no `node-gyp`/Xcode Command Line Tools/Visual Studio Build Tools required) — everything installs as prebuilt packages.

---

## 2. Get the code

```bash
git clone <this-repo-url>
cd athrivon
```

---

## 3. Set up a Supabase project

Supabase is used **only for authentication** in this app (email/password + optional Google sign-in) — none of your application data (users, coach profiles, sports, cities, etc.) lives there; that's all in your own Postgres, set up in step 5.

1. Go to [supabase.com/dashboard](https://supabase.com/dashboard) and click **New project**.
2. Pick an organization, name the project (e.g. `athrivon-dev`), and set a database password. This password is for Supabase's own internal Postgres — this app doesn't use it directly, so store it somewhere but it's not one of the values you'll paste into your `.env` files.
3. Wait for the project to finish provisioning (a minute or two).
4. Once it's ready, go to **Project Settings → API**. You'll need three values from this page:
   - **Project URL** → this is `NEXT_PUBLIC_SUPABASE_URL` / `SUPABASE_URL`
   - **anon / public** key → this is `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role / secret** key → this is `SUPABASE_SERVICE_ROLE_KEY`. **Never** put this in a `NEXT_PUBLIC_*` variable or commit it — it bypasses all access control and is used server-side only, by the API.
5. Go to **Authentication → URL Configuration** and set:
   - **Site URL**: `http://localhost:3000`
   - **Redirect URLs**: add `http://localhost:3000/auth/callback` (and, if you'll also test the Docker path in step 9, `http://localhost:4000/auth/callback`)
6. *(Optional, for faster local testing)* Go to **Authentication → Providers → Email** and turn off **Confirm email**. By default Supabase requires clicking a confirmation link before a new signup can log in; disabling this lets you sign up and immediately log in without checking an inbox. Leave it on if you want to test the real flow.
7. *(Optional)* To test "Sign in with Google," enable the **Google** provider under **Authentication → Providers** and follow Supabase's prompts to add OAuth credentials from a Google Cloud project. Skip this if you only need email/password.

Keep this browser tab open — you'll copy these three values into your `.env` files next.

---

## 4. Configure environment variables

There are **three** `.env` files in this repo, each with its own example file to copy from. None are committed (see `.gitignore`).

```bash
cp apps/web/.env.example apps/web/.env
cp apps/api/.env.example apps/api/.env
cp .env.example .env
```

*(Windows `cmd.exe` only: use `copy` instead of `cp`. PowerShell and Git Bash both support `cp` as-is.)*

Now fill each one in:

### `apps/web/.env`

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase **Project URL** from step 3 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase **anon** key from step 3 |
| `NEXT_PUBLIC_API_URL` | Leave as `http://localhost:3001` — where the NestJS API will run |

### `apps/api/.env`

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | Leave as `postgresql://athrivon:athrivon@localhost:5432/athrivon` — matches the Postgres container you'll start in step 5 |
| `SUPABASE_URL` | Same **Project URL** as above |
| `SUPABASE_SERVICE_ROLE_KEY` | Your Supabase **service_role** key from step 3 |
| `PORT` | Leave as `3001` |

### `.env` (repo root)

This one is **only read by Docker Compose** — it's not needed for local (non-Docker) development, so you can skip it for now and come back to it if you use the [Docker path](#running-the-whole-stack-with-docker) in step 9. If you do fill it in, it needs the same three Supabase values as above, plus Postgres/pgAdmin container credentials (sensible defaults are already in `.env.example`).

---

## 5. Start Postgres

The API needs a running Postgres to connect to. The easiest way is the `postgres` service from this repo's `docker-compose.yml` — it works with the default `DATABASE_URL` you just set, and doesn't require the root `.env` file to be filled in (the compose file has built-in defaults for the Postgres credentials).

```bash
docker compose up postgres -d
```

Check it's running:
```bash
docker ps
# should list a container named athrivon-postgres
```

To stop it later: `docker compose down` (or `docker compose stop postgres` to stop without deleting data).

> Prefer a Postgres you installed yourself instead of Docker? That's fine — just point `DATABASE_URL` in `apps/api/.env` at it.

---

## 6. Install dependencies and apply migrations

From the **repo root** (not inside `apps/web` or `apps/api` — this is an npm-workspaces monorepo, one install covers both apps):

```bash
npm install
```

This also automatically runs `prisma generate` for you (via `apps/api`'s `postinstall` script), which generates the Prisma Client from the schema.

Now apply the database migrations, which create every table the app needs:

```bash
npm run prisma:migrate
```

This runs `prisma migrate dev` against the Postgres container from step 5. On a fresh clone it just applies the existing migrations in `apps/api/prisma/migrations/` — you won't be prompted for anything.

---

## 7. Run the app

You need **two terminals** open, both at the repo root.

**Terminal 1 — the API:**
```bash
npm run dev:api
```
Runs on [http://localhost:3001/api](http://localhost:3001/api).

**Terminal 2 — the web app:**
```bash
npm run dev
```
Runs on [http://localhost:3000](http://localhost:3000).

---

## 8. Verify it worked

1. Open [http://localhost:3000](http://localhost:3000) — you should see the Athrivon landing page.
2. Click **Sign Up**, pick a role (try **Coach**), and create an account.
   - If you disabled email confirmation in step 3.6, you'll be logged in immediately and redirected to `/dashboard`.
   - Otherwise, check the inbox for the email you signed up with, confirm it, then log in at `/sign-up?mode=login`.
3. As a coach, go to **My Profile** (`/dashboard/profile`) and try adding a sport — the sport/city dropdowns should populate from your local API (confirms the full browser → Next.js → NestJS → Postgres chain is working).

If any of this fails, see [Troubleshooting](#troubleshooting) below.

---

## Running the whole stack with Docker

An alternative to steps 5–7 above: this builds and runs **everything** (web + api + postgres + pgAdmin) as production-parity Docker images, so you don't need a local Node install running the dev servers at all. Ports are offset from local dev so the two don't collide: web on `4000`, API on `4001`.

This path **does** need the root `.env` filled in (see step 4) — the Supabase values get baked into the web build and passed to the API container.

```bash
npm run docker
# equivalent to: docker compose up --build
```

Open [http://localhost:4000](http://localhost:4000). Stop everything with `npm run docker:down`. pgAdmin (a Postgres GUI) is available at [http://localhost:5050](http://localhost:5050), login with the `PGADMIN_DEFAULT_EMAIL` / `PGADMIN_DEFAULT_PASSWORD` from your root `.env`.

Note: running migrations against the Dockerized Postgres still uses the same `npm run prisma:migrate` command — just make sure `apps/api/.env`'s `DATABASE_URL` points at `localhost:5432` (the container's host-published port), not the internal `postgres:5432` hostname the containers use to reach each other.

---

## Project structure

### How the web app is organized (`apps/web`)

The rule of thumb: **routes are thin, features own their code, primitives are shared.**

| Directory | What lives here |
| --- | --- |
| `app/` | Next.js routes only. Pages authenticate, then compose components from `features/`. `(landing)/` is the public marketing site, `dashboard/` the signed-in area. |
| `features/<feature>/` | Everything owned by one feature: its components, types, and logic. `auth/` (signup/login), `landing/` (marketing sections), `coaches/` (public coach directory), `download/` (app-download page), `dashboard/` (shared dashboard bits). |
| `features/<role>/` | Role-specific functionality, one folder per role — currently `coach/` with `profile/` and `sessions/`. **A new role gets a new folder here** plus its routes under `app/`. |
| `components/ui/` | shadcn-based design-system primitives (Button, Dialog, Select, …). No business logic. |
| `components/layout/` | The shared page shell: header and footer. |
| `lib/api/` | The boundary to the NestJS API: `client.ts` (fetch + auth header), `types.ts` (response shapes), `catalog.ts` (public sport/city lookups), and one endpoint module per API resource. |
| `lib/auth/` | Server-side session helpers — `getCurrentUser`, `requireUser`, `requireCoachUser` (role gating for pages). |
| `lib/supabase/` | Supabase browser/server client factories. `proxy.ts` at the app root refreshes the session cookie per request. |
| `lib/constants.ts` | Static option catalogs for surfaces still on demo data (see `mocks/` below). |
| `hooks/` | Shared React hooks (`use-auth-user`, `use-save-action`). |
| `mocks/` | **All placeholder/demo data**, clearly separated from real API data. When a backend feature ships, its mock module is replaced by a `lib/api/` module and the UI stays unchanged. |

#### Adding a page for a new role

1. Add the role's routes under `app/` (guard them with a `require<Role>User` helper in `lib/auth/session.ts`).
2. Put its components and logic in `features/<role>/`.
3. Reuse `components/ui/` primitives and `lib/api/` for data access; add mock data to `mocks/` if the backend isn't ready.

### How the API is organized (`apps/api`)

Standard NestJS module-per-resource layout under `src/`: `auth/` (Supabase token guard + JIT user provisioning), `users/`, `coach-profile/`, `catalog/` (public sport/city lookup endpoints), with shared `prisma/`, `supabase/`, and `common/` modules. The Prisma schema and migrations live in `prisma/`.

---

## Scripts reference

Run these from the **repo root**.

| Command | Description |
| --- | --- |
| `npm install` | Install all dependencies for both apps (also runs `prisma generate`) |
| `npm run dev` | Start the web dev server (`localhost:3000`) |
| `npm run dev:api` | Start the API dev server (`localhost:3001`) |
| `npm run build` | Production build of both apps |
| `npm run start` / `npm run start:api` | Run a production build (after `npm run build`) |
| `npm run lint` | ESLint for both apps |
| `npm run type-check` | TypeScript checks for both apps |
| `npm run prisma:migrate` | Apply pending migrations (prompts to create a new one if the schema changed) |
| `npm run prisma:generate` | Regenerate the Prisma Client without touching migrations |
| `npm run db:studio` | Open [Prisma Studio](https://www.prisma.io/studio) — a browser GUI for your Postgres data |
| `npm run docker` / `npm run docker:down` | Full stack via Docker Compose (see above) |

---

## Troubleshooting

**`npm install` prints `npm warn EBADENGINE` mentioning `@supabase/supabase-js`**
Your Node.js version is older than 22. Re-check `node -v` and revisit [Prerequisites](#1-prerequisites).

**`prisma migrate dev` fails with `Can't reach database server at localhost:5432`**
Postgres isn't running. Run `docker ps` — if `athrivon-postgres` isn't listed, start it with `docker compose up postgres -d` (see [step 5](#5-start-postgres)).

**A port is already in use (3000, 3001, or 5432)**
Something else on your machine is using it.
- macOS/Linux: `lsof -i :3000` to find the process, then `kill <PID>`.
- Windows (PowerShell): `netstat -ano | findstr :3000` to find the PID, then `taskkill /PID <pid> /F`.

**Sign up / log in fails, or you get "Invalid or expired token" from the API**
Almost always one of:
- The anon key and service role key got swapped between `apps/web/.env` and `apps/api/.env` — the web app needs the **anon** key, the API needs the **service_role** key.
- The Supabase project's **Site URL** / **Redirect URLs** (Authentication → URL Configuration) don't include `http://localhost:3000` / `http://localhost:3000/auth/callback`.

**Prisma Client seems out of date after pulling new commits (e.g. "Property X does not exist")**
Run `npm run prisma:generate`, and if there are new migration files, `npm run prisma:migrate`.

**Git shows `warning: LF will be replaced by CRLF` on Windows**
Harmless — this is Git for Windows' default line-ending handling and doesn't affect the app.

**Docker build is slow or fails on Windows**
Make sure Docker Desktop is using the **WSL2** backend (Settings → General → "Use the WSL 2 based engine"), not the legacy Hyper-V backend.

---

## Status notes

- Fully DB-backed: signup/login (email + Google OAuth), user provisioning, the entire coach profile (sports, experience, certifications, achievements, media, addresses), and the platform-wide sport/city catalogs.
- Demo-only (data in `apps/web/mocks/`): the public coach directory and availability pages, the sessions calendar, testimonials, and venues-near-you. See `docs/evaluation-sessions-plan.md` for the planned real data model behind sessions.
