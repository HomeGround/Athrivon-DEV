# syntax=docker/dockerfile:1
#
# Built with the repo root as build context (see docker-compose.yml) so npm
# workspaces resolve correctly — this Dockerfile only produces the `web`
# image; `apps/api/Dockerfile` produces the separate `api` image.

# ---- Base ----------------------------------------------------------------
# Shared base for every stage below, pinned so every machine (and CI) resolves
# the exact same Node version regardless of what's installed on the host.
FROM node:22-alpine AS base
WORKDIR /app

# ---- Dependencies ----------------------------------------------------------
# Installed in their own stage so Docker can cache this layer and skip the
# (slow) npm install whenever only source files change. Workspace manifests
# only, for layer caching — npm needs every workspace's package.json present
# to resolve the lockfile, even though this image only ships apps/web.
FROM base AS deps
COPY package.json package-lock.json ./
COPY apps/web/package.json apps/web/package.json
COPY apps/api/package.json apps/api/package.json
# apps/api's postinstall (`prisma generate`) runs as part of this npm ci
# (npm workspaces runs every workspace's install scripts), so its schema
# needs to be present even though this image never uses Prisma itself.
COPY apps/api/prisma apps/api/prisma
RUN npm ci

# ---- Build ------------------------------------------------------------------
FROM base AS builder
# NEXT_PUBLIC_* vars are inlined into the client bundle at build time, so they
# must arrive as build args here — setting them only at container runtime
# (via docker-compose `environment:`) is too late for the browser bundle.
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL
ENV NEXT_PUBLIC_SUPABASE_ANON_KEY=$NEXT_PUBLIC_SUPABASE_ANON_KEY
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build -w apps/web

# ---- Production runner -------------------------------------------------------
# Minimal final image: only the standalone server output + static assets are
# copied in, nothing else from the build stage (no source, no dev deps).
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nextjs

COPY --from=builder /app/apps/web/public ./apps/web/public
# Next's standalone output for a workspace app is rooted at the monorepo
# root (not apps/web) — it nests the server entrypoint at apps/web/server.js
# alongside a trimmed node_modules, so it can resolve hoisted dependencies.
COPY --from=builder --chown=nextjs:nodejs /app/apps/web/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/web/.next/static ./apps/web/.next/static

USER nextjs
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

CMD ["node", "apps/web/server.js"]
