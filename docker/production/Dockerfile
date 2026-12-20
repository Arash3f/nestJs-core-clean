# Production image: multi-stage build, prod-only node_modules, non-root runtime.
# Build from the repo root:  docker build -f docker/production/Dockerfile -t nest-core-clean .
# Needs BuildKit (the default builder) for the pnpm store cache mount.

ARG NODE_IMAGE=node:22-bookworm-slim
ARG PNPM_VERSION=10.33.0

# ---- base: OS packages every stage needs ----
FROM ${NODE_IMAGE} AS base
WORKDIR /app

# openssl: Prisma schema engine (`migrate deploy`); ca-certificates: outbound TLS
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

# ---- deps: node_modules (dev + prod) ----
FROM base AS deps
ARG PNPM_VERSION

ENV PNPM_HOME="/pnpm" \
  PATH="/pnpm:$PATH" \
  # Survive flaky registry links
  PNPM_FETCH_RETRIES=8 \
  PNPM_FETCH_RETRY_MINTIMEOUT=20000 \
  PNPM_FETCH_RETRY_MAXTIMEOUT=180000

RUN corepack enable && corepack prepare pnpm@${PNPM_VERSION} --activate

# Only the manifests here — changing src must NOT invalidate the install layer
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

# The store lives in a BuildKit cache mount, so a rebuilt layer does not re-download it
RUN --mount=type=cache,id=nest-core-clean-pnpm-store,target=/pnpm/store \
  pnpm install --frozen-lockfile --ignore-scripts --store-dir /pnpm/store

# ---- build: Prisma client + dist, then drop dev dependencies ----
FROM deps AS build

COPY prisma ./prisma
COPY prisma.config.ts nest-cli.json tsconfig.json tsconfig.build.json ./
COPY src ./src

# prisma.config.ts requires DATABASE_CONNECTION_URL; `generate` never connects to it
ENV DATABASE_CONNECTION_URL="postgresql://build:build@127.0.0.1:5432/build"
# prune must ignore scripts: the "prepare" script runs husky, which --prod removes
RUN pnpm exec prisma generate \
  && pnpm exec nest build \
  && pnpm prune --prod --ignore-scripts

# ---- runner ----
FROM base AS runner

RUN groupadd --system --gid 1001 nodejs \
  && useradd --system --uid 1001 --gid nodejs nestjs

ENV NODE_ENV=production

COPY --from=build --chown=nestjs:nodejs /app/package.json /app/prisma.config.ts ./
COPY --from=build --chown=nestjs:nodejs /app/node_modules ./node_modules
COPY --from=build --chown=nestjs:nodejs /app/dist ./dist
COPY --from=build --chown=nestjs:nodejs /app/src/infrastructure/orm/prisma ./src/infrastructure/orm/prisma
COPY --chown=nestjs:nodejs docker/production/docker-entrypoint.sh ./

RUN sed -i 's/\r$//' docker-entrypoint.sh && chmod +x docker-entrypoint.sh

USER nestjs

# Must match SERVER_PORT in the app env file
EXPOSE 3000

ENTRYPOINT ["./docker-entrypoint.sh"]
