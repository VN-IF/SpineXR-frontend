# SpineXR Frontend

Next.js 16 (App Router) · React 19 · TypeScript strict · Tailwind v4

## Before writing any Next.js code

This is **Next.js 16** — APIs and conventions differ significantly from earlier versions. Read the relevant guide in `node_modules/next/dist/docs/` before writing code. Heed deprecation notices.

## Key conventions

**Tailwind v4**
- Config lives in `@theme { }` inside `src/app/globals.css` — do NOT create `tailwind.config.ts`.

**Auth / tokens**
- Access token: module-level memory + `sessionStorage` key `spinexr_at`. JWT-shaped (BE issues `{sub, role, type, iat, exp}` claims).
- Refresh token: httpOnly cookie `spinexr_rt` via the `/api/auth/token` Route Handler (POST/GET/DELETE). Opaque random hex on the BE side — not a JWT, cannot be decoded.
- Role cookie: non-httpOnly cookie `spinexr_role` mirrored from the access token's `role` claim. Set automatically by `setAccessToken()` in `src/lib/auth.ts`. **It is a routing convenience for the proxy, not a security boundary** — the BE remains authoritative and returns 403 on mismatch. The 403 interceptor in `src/lib/api.ts` redirects to `/dashboard` when an admin endpoint rejects, which covers role drift mid-session.
- `cookies()` from `next/headers` is async — always `await cookies()`.

**Route guards (`src/proxy.ts`)**
- Protected paths require the `spinexr_rt` refresh cookie.
- `/admin/*` additionally requires `spinexr_role=admin`. Non-admins are redirected to `/dashboard` at the edge so admin pages don't render or ship JS.
- `/login`, `/forgot-password`, `/reset-password`, `/accept-invite` are public.

**State management**
- Global state lives in Zustand stores under `src/stores/`. Do NOT use React Context for application state — Context is reserved for infrastructure providers (e.g. `MSWProvider`).
- Each store exports a `use{Domain}Store` hook. Consumer components must NOT import the store directly — wrap it in a public hook at `src/hooks/use{Domain}.ts` to hide implementation details (Zustand selectors, internal actions, store identity).
- Use `useShallow` from `zustand/react/shallow` whenever a selector returns a new object/array — Zustand v5 will infinite-loop otherwise.
- Auth-infrastructure code (`AuthBootstrap`, etc.) is the one exception and may import `useAuthStore` directly, since it needs access to internal actions (`bootstrap`, `setState`).

**Headless UI v2**
- `Dialog` uses `DialogBackdrop` (not `Dialog.Overlay`).
- Tabs: use named exports `TabGroup`, `TabList`, `TabPanel`, `TabPanels`.

**Dates**
- All user-facing dates are **DD/MM/YYYY** (24h). Locale locked to `en-GB`. Timezone follows the user's browser — never hardcode one.
- In JSX, render dates via `<FormattedDate iso={...} />` / `<FormattedDateTime iso={...} />` from `src/components/ui/formatted-date.tsx`. These are Client Components that format after hydration so the user's local timezone is used (Server Components would pick up the server's TZ).
- The pure helpers `formatDate` / `formatDateTime` in `src/lib/date.ts` should only be called from Client Components. Do NOT call `toLocaleDateString`, `toLocaleString`, or `new Intl.DateTimeFormat` elsewhere.
- For datepickers: do NOT use `<input type="date">` — the displayed format is controlled by the browser/OS locale and cannot be forced to DD/MM/YYYY. Pick a headless library (e.g. `react-day-picker` with `date-fns/locale` → `enGB`), wrap it as `<DatePicker />` in `src/components/ui/date-picker.tsx`, and import only that wrapper elsewhere.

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
    (auth)/             # Route group — shared layout for /login, /forgot-password
    api/auth/token/     # Refresh-token Route Handler
  components/ui/        # Shared UI primitives
  hooks/                # Public React hooks (useAuth, useApi, useToast)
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
  stores/               # Zustand stores (one file per domain)
  types/api.ts          # Shared API types
  proxy.ts              # Next.js proxy (route guard via refresh-token cookie)
```

## Remember: Do not make any changes until you have 95% confidence in what you need to build. Ask me follow-up questions until you reach that confidence.
