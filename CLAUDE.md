# SpineXR Frontend

Next.js 16 (App Router) · React 19 · TypeScript strict · Tailwind v4

## Before writing any Next.js code

This is **Next.js 16** — APIs and conventions differ significantly from earlier versions. Read the relevant guide in `node_modules/next/dist/docs/` before writing code. Heed deprecation notices.

## Key conventions

**Tailwind v4**
- Config lives in `@theme { }` inside `src/app/globals.css` — do NOT create `tailwind.config.ts`.

**Auth / tokens**
- Access token: module-level memory + `sessionStorage` key `spinexr_at`.
- Refresh token: httpOnly cookie via the `/api/auth/token` Route Handler (POST/GET/DELETE).
- `cookies()` from `next/headers` is async — always `await cookies()`.

**Headless UI v2**
- `Dialog` uses `DialogBackdrop` (not `Dialog.Overlay`).
- Tabs: use named exports `TabGroup`, `TabList`, `TabPanel`, `TabPanels`.

**ESLint**
- Flat config only (`eslint.config.mjs`) — no `.eslintrc.json`.

## MSW (Mock Service Worker)

The backend is mocked in development — all Axios calls are intercepted by MSW.

**Never touch `src/lib/api.ts` or any file under `src/lib/api/` when working with mocks.**

**Entry points**
- `src/mocks/browser.ts` — `setupWorker` with all handlers (browser only)
- `src/mocks/index.ts` — re-exports combined `handlers` array
- `src/mocks/MSWProvider.tsx` — Client Component; gates render until worker is ready; included in root layout

**Fixtures** (`src/mocks/fixtures/`)
- `users.ts` — 1 doctor (`doctor@spinexr.com` / `password123`) + 1 admin
- `cases.ts` — 8 seeded cases (`PT-001` … `PT-008`)
- `uploads.ts` — 2–3 uploads per case (`lumbar_ap.jpg`, `cervical_lat.jpg`, etc.)
- `inference.ts` — pre-completed runs + `SPINE_PATHOLOGY_RESULTS` YOLO bbox sets

**Handlers** (`src/mocks/handlers/`)
- `auth.ts` — `POST /v1/auth/login`, `GET /v1/auth/me`, `POST /v1/auth/refresh`
- `cases.ts` — full CRUD on `/v1/cases` with in-memory store; supports `page` / `page_size`
- `uploads.ts` — `POST /v1/uploads/presign`, `GET /v1/cases/:caseId/uploads`, `GET /v1/uploads/:id`
- `inference.ts` — `POST /v1/uploads/:uploadId/inference` (returns `pending`); `GET /v1/inference/:runId` simulates polling: call 1 → `running`, call 2+ → `completed` with YOLO detections

**Polling simulation** uses a module-level `Map<runId, callCount>` inside `handlers/inference.ts`.

**Worker init** — MSW only loads when `NODE_ENV === 'development'`. `MSWProvider` deduplicates the `worker.start()` call via a module-level `Promise` singleton.

## Project structure

```
src/
  app/                  # App Router pages, layouts, Route Handlers
    api/auth/token/     # Refresh-token Route Handler
  components/ui/        # Shared UI primitives
  hooks/                # React hooks (useApi, useToast)
  lib/
    api/                # Domain API clients (auth, cases, inference, uploads)
    auth.ts             # Token helpers
    utils.ts            # cn() and other utilities
  mocks/
    fixtures/           # Seeded data (users, cases, uploads, inference)
    handlers/           # MSW request handlers per domain
    browser.ts          # setupWorker entry point
    index.ts            # combined handlers export
    MSWProvider.tsx     # Client Component — initialises worker before render
  types/api.ts          # Shared API types
```

## Remember: Do not make any changes until you have 95% confidence in what you need to build. Ask me follow-up questions until you reach that confidence.