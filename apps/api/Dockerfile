# syntax=docker/dockerfile:1
#
# Built with the repo root as build context (see docker-compose.yml) so npm
# workspaces resolve correctly — this Dockerfile only produces the `api`
# image; `apps/web/Dockerfile` produces the separate `web` image.

# ---- Base ----------------------------------------------------------------
FROM node:22-alpine AS base
WORKDIR /app

# ---- Dependencies ----------------------------------------------------------
# Workspace manifests only, for layer caching — npm needs every workspace's
# package.json present to resolve the lockfile, even though this image only
# ships apps/api.
FROM base AS deps
COPY package.json package-lock.json ./
COPY apps/web/package.json apps/web/package.json
COPY apps/api/package.json apps/api/package.json
COPY apps/api/prisma apps/api/prisma
RUN npm ci

# ---- Build ------------------------------------------------------------------
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build -w apps/api

# ---- Production runner -------------------------------------------------------
# Minimal final image: only the compiled dist output + the (hoisted, npm
# workspaces) node_modules are copied in, nothing else from the build stage.
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

RUN addgroup --system --gid 1001 nestjs \
  && adduser --system --uid 1001 nestjs

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/apps/api/prisma ./apps/api/prisma
COPY --from=builder /app/apps/api/package.json ./apps/api/package.json

USER nestjs
EXPOSE 3001
ENV PORT=3001

# Applies any migrations in apps/api/prisma/migrations that haven't been run
# against this DATABASE_URL yet, then starts the server — so a new dev's
# `docker compose up --build` is the only setup command needed; the Postgres
# container's healthcheck (see docker-compose.yml) is what keeps this from
# running before the database is actually ready to accept connections.
CMD ["sh", "-c", "node_modules/.bin/prisma migrate deploy --schema=apps/api/prisma/schema.prisma && node apps/api/dist/main.js"]
