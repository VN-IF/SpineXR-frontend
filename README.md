# SpineXR Frontend

Next.js frontend for the SpineXR clinical decision support system — spine X-ray analysis with AI-assisted confidence scoring.

## Prerequisites

| Tool    | Version  |
|---------|----------|
| Node.js | 18.17+   |
| npm     | 9+       |
| Backend | Running on `:8000` (see `spinexr-backend` README) |

## Installation

```bash
git clone <repo>
cd spinexr-frontend
npm install
cp .env.example .env.local
```

Edit `.env.local` and set your backend URL.

## Environment Variables

| Variable              | Required | Description                                   |
|-----------------------|----------|-----------------------------------------------|
| `NEXT_PUBLIC_API_URL` | yes      | Backend base URL, e.g. `http://localhost:8000` |

## Commands

```bash
npm run dev      # Start dev server → http://localhost:3000
npm run build    # Production build
npm run start    # Serve production build
npm run lint     # ESLint check
npx prettier --write . # Format all files
```

## Project Structure

```
src/
├── app/
│   ├── api/auth/token/route.ts   # httpOnly cookie management for refresh token
│   ├── layout.tsx                # Root layout (Inter font, global CSS, ToastContainer)
│   └── globals.css               # Tailwind v4 design tokens (@theme)
├── components/
│   └── ui/                       # Primitive components
│       ├── button.tsx
│       ├── input.tsx
│       ├── badge.tsx
│       ├── spinner.tsx
│       ├── card.tsx
│       ├── modal.tsx
│       ├── tabs.tsx
│       └── toast.tsx             # ToastContainer (mount once, driven by lib/toast.ts)
├── hooks/
│   ├── useApi.ts                 # Data-fetching hook: { data, loading, error, refetch }
│   └── useToast.ts               # useToast() → imperative toast API
├── lib/
│   ├── api/                      # Typed endpoint functions (never call fetch directly from components)
│   │   ├── auth.ts               # login(), getMe()
│   │   ├── cases.ts              # listCases(), getCase(), createCase(), updateCase(), deleteCase()
│   │   ├── uploads.ts            # requestUpload(), listUploads(), getUpload()
│   │   ├── inference.ts          # startInference(), getInference(), listInferenceRuns()
│   │   └── index.ts              # Re-exports as authApi / casesApi / uploadsApi / inferenceApi
│   ├── api.ts                    # Axios client, auth interceptors, global error handling
│   ├── auth.ts                   # Token management
│   ├── toast.ts                  # Imperative toast emitter (pub-sub, no React dependency)
│   └── utils.ts                  # cn() helper
└── types/
    └── api.ts                    # Shared TypeScript interfaces (TokenResponse, CaseOut, …)
```

## API Layer

All server calls go through `src/lib/api/`. Components import from there — never call `fetch` or `axios` directly.

```ts
import { casesApi } from '@/lib/api';

const cases = await casesApi.listCases({ page: 1, page_size: 20 });
```

For data fetching with loading state, use `useApi`:

```ts
const { data, loading, error, refetch } = useApi(() => casesApi.listCases());
```

### Global error handling (automatic, no per-call code needed)

| Condition | Behaviour |
|---|---|
| Network error | Toast: "No network connection" |
| 5xx | Toast: "Server error, please try again" |
| 403 | Toast: "You do not have permission to perform this action" |
| 401 | Silent token refresh → replay request; redirect to `/login` on failure |
| Other (4xx) | Thrown to the caller — handle per component |

## Toast System

```ts
import { useToast } from '@/hooks/useToast';

const toast = useToast();
toast.success('Saved');
toast.error('Something went wrong');
toast.warning('Unsaved changes');
toast.info('Processing…');
```

- Bottom-right, auto-dismiss after 4 s, manually closeable
- Max 3 visible at once (oldest dropped)
- `role="alert"` / `aria-live="polite"`

## Token Security Model

- **Access token** — stored in module memory + `sessionStorage` (survives tab reload, not cross-tab). Never in `localStorage`.
- **Refresh token** — stored in an `httpOnly` cookie via `/api/auth/token`. JavaScript cannot read it.
- On 401, the Axios interceptor silently refreshes the access token and replays queued requests. If refresh fails, the user is redirected to `/login`.
