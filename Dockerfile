# ──────────────────────────────────────────────────────────────────────────────
# NEXT_PUBLIC_* vars are baked into the JS bundle at build time, so — unlike
# backend/agent — this image is built ONCE PER ENVIRONMENT (see
# .github/workflows/deploy.yml), not promoted staging → prod unchanged.
# ──────────────────────────────────────────────────────────────────────────────

# ── Stage 1: deps ─────────────────────────────────────────────────────────────
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# ── Stage 2: builder ──────────────────────────────────────────────────────────
FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_ENABLE_MSW=false
ARG NEXT_PUBLIC_DEIDENTIFY=on
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL} \
    NEXT_PUBLIC_ENABLE_MSW=${NEXT_PUBLIC_ENABLE_MSW} \
    NEXT_PUBLIC_DEIDENTIFY=${NEXT_PUBLIC_DEIDENTIFY}

RUN npm run build

# ── Stage 3: runtime ──────────────────────────────────────────────────────────
FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
# Docker sets HOSTNAME to the container ID, and Next's standalone server binds
# to it — so `localhost` (the healthcheck + any same-container probe) can't
# reach it. Pin to 0.0.0.0 so it listens on all interfaces.
ENV HOSTNAME=0.0.0.0 \
    PORT=3000
RUN addgroup --system spinexr && adduser --system --ingroup spinexr spinexr

COPY --from=builder --chown=spinexr:spinexr /app/public ./public
COPY --from=builder --chown=spinexr:spinexr /app/.next/standalone ./
COPY --from=builder --chown=spinexr:spinexr /app/.next/static ./.next/static

USER spinexr
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD node -e "\
require('http').get('http://localhost:3000', r => process.exit(r.statusCode < 500 ? 0 : 1)).on('error', () => process.exit(1))"

CMD ["node", "server.js"]
