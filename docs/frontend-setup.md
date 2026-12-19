# BoardLink – Frontend Foundation Setup Guide

**Project:** BoardLink  
**Package:** `boardlink-frontend@0.1.0` ([`frontend/package.json`](../frontend/package.json))  
**Status:** Phase 3 Technical Foundation Completed *(UI/UX implementation reserved for GitHub Copilot)*

---

## 1. Framework Confirmation & Stack Decisions

- **Original Company Specification:** `React JS 14` *(preserved in [`docs/week-1-status.md`](week-1-status.md) for traceability)*
- **Confirmed Implementation Stack (Phase 3):**
  - **Framework:** React `19.3.1` (`react@19.3.1`, `react-dom@19.3.1`)
  - **Build Tool & Dev Server:** Vite `8.4.4` (`@vitejs/plugin-react@6.3.1`)
  - **Styling:** Tailwind CSS `4.3.5` (`@tailwindcss/vite@4.3.5`)
  - **Language & Modules:** JavaScript ES Modules (`"type": "module"`, no TypeScript)
  - **Linting:** ESLint `10.17.0` (`@eslint/js@10.0.1`, `eslint-plugin-react-hooks@7.1.1`, `eslint-plugin-react-refresh@0.5.8`, `globals@17.15.0`)
  - **Node.js Engine Requirement:** `>=20.19.0` (Vite 8 requirement; verified on `v24.14.1`)

> Note: Backend linting intentionally remains on ESLint `9.39.5` with `eslint-plugin-security@4.2.1` and was not modified during Phase 3.

---

## 2. Frontend Folder Structure

```text
frontend/
├── public/                        # Static public assets directory (empty placeholder)
├── src/
│   ├── config/
│   │   └── env.js                 # VITE_API_BASE_URL validation & normalization
│   ├── services/
│   │   └── systemApi.js           # Fetch API client for /api/health & /api/ready
│   ├── App.jsx                    # Minimal technical placeholder (to be replaced by Copilot)
│   ├── index.css                  # Tailwind CSS v4 entrypoint (@import "tailwindcss";)
│   └── main.jsx                   # React 19 StrictMode root mount
├── .env                           # Local ignored env file (never commit)
├── .env.example                   # Tracked frontend env template
├── eslint.config.js               # ESLint 10 Flat Config (browser src vs Node config)
├── index.html                     # HTML entry document (<title>BoardLink</title>)
├── package.json                   # Independent frontend manifest (boardlink-frontend)
├── package-lock.json              # Locked frontend dependency tree
└── vite.config.js                 # Vite + React + Tailwind v4 plugin & strict ports
```

Unused Vite demonstration files (counter demo, React/Vite logos, `App.css`, `.oxlintrc.json`) were removed. Directories such as `components/`, `pages/`, `layouts/`, `hooks/`, `utils/`, and `assets/` are reserved for GitHub Copilot UI development.

---

## 3. Dependency Installation

BoardLink keeps `frontend/` and `backend/` as independent npm packages with separate `package-lock.json` files and zero npm workspace hoisting.

Install locked frontend dependencies cleanly from the repository root:

```powershell
npm run install:frontend
```

- Executes `npm --prefix frontend ci`.
- Clean install verified: added `151` packages, audited `158` packages in `7s`, `0` vulnerabilities, exit `0`.
- Root directory contains no `node_modules/` and no `package-lock.json`.

---

## 4. Environment Setup & Public Bundle Security

1. Copy [`frontend/.env.example`](../frontend/.env.example) to `frontend/.env` if missing:
   ```powershell
   if (-not (Test-Path frontend\.env)) { Copy-Item frontend\.env.example frontend\.env }
   ```
2. Default configuration:
   ```dotenv
   VITE_API_BASE_URL=http://localhost:5000/api
   ```
3. **Public Visibility Warning:** All `VITE_`-prefixed variables are embedded publicly in the browser bundle. **Never** put `MONGODB_URI`, database passwords, JWT secrets, or private keys in `frontend/.env` or `frontend/.env.example`.

### Validated Configuration API (`frontend/src/config/env.js`)

- `validateApiBaseUrl(rawValue)`:
  - Requires a non-empty `http://` or `https://` URL.
  - Rejects malformed URLs, embedded credentials, query strings, and hash fragments.
  - Strips trailing slashes consistently and enforces preservation of the `/api` path.
- `getFrontendEnv(overrides?)` — reads `import.meta.env.VITE_API_BASE_URL` (never `process.env`) and returns a frozen `{ apiBaseUrl }` object.
- `getApiBaseUrl(overrides?)` — returns the normalized string (for example, `http://localhost:5000/api`).

---

## 5. System API Service Contracts (`frontend/src/services/systemApi.js`)

Implemented with the native browser Fetch API (no Axios):

- **`DEFAULT_REQUEST_TIMEOUT_MS`:** `5000`
- **`SystemApiError`:** Error subclass carrying `.code` (`NETWORK_ERROR`, `TIMEOUT_ERROR`, `ABORT_ERROR`, `INVALID_JSON`, `INVALID_RESPONSE`, `HTTP_ERROR`, `INVALID_ENDPOINT`, `INVALID_TIMEOUT`, `FETCH_UNAVAILABLE`) and `.status` (`number | null`).
- **`buildApiEndpointUrl(endpointPath, baseUrl?)`:** Joins endpoints onto the validated base URL safely without duplicating `/api` segments.
- **`getApiHealth(options?)`:**
  - Sends `GET <baseUrl>/health` with `credentials: 'omit'`, `cache: 'no-store'`, configurable `timeoutMs`, and optional `AbortSignal`.
  - Resolves on HTTP `200` with `{ ok, httpStatus, healthy, success, status, message }`.
  - Throws `SystemApiError` on network failure, timeout, cancellation, invalid JSON, unexpected schema, or non-2xx HTTP status.
- **`getDatabaseReadiness(options?)`:**
  - Sends `GET <baseUrl>/ready` with `credentials: 'omit'`, `cache: 'no-store'`, configurable `timeoutMs`, and optional `AbortSignal`.
  - Preserves **both** HTTP `200` (`ready: true, status: 'ready', database: 'connected'`) and HTTP `503` (`ok: false, httpStatus: 503, ready: false, status: 'not_ready', database: 'disconnected'`) as valid structured return values.
  - Throws `SystemApiError` on network failure (`NETWORK_ERROR` is never misrepresented as confirmed MongoDB disconnection), timeout, cancellation, invalid JSON, unexpected format, or other HTTP errors.

---

## 6. Development, Build, Preview & Linting Commands

Run all commands from the repository root (`E:\Brainy Beam\Boardlink`):

| Command | Action | Notes |
| --- | --- | --- |
| `npm run install:frontend` | Clean install (`npm --prefix frontend ci`) | Respects `frontend/package-lock.json` |
| `npm run dev:frontend` | Starts Vite dev server (`http://localhost:5173`) | Uses `strictPort: true` (fails rather than silently switching ports) |
| `npm run build:frontend` | Runs `vite build` | Outputs compiled assets to gitignored `frontend/dist/` |
| `npm run preview:frontend` | Runs `vite preview` (`http://localhost:4173`) | For local build verification only — **not** a production server |
| `npm run lint:frontend` | Runs `eslint . --max-warnings 0` | Strict ESLint 10 Flat Config |
| `npm run lint:frontend:fix` | Runs `eslint . --fix` | Auto-fixes safe lint issues |
| `npm run audit:frontend` | Full `npm --prefix frontend audit` | Currently `0` vulnerabilities |
| `npm run audit:frontend:production` | Prod-only `npm --prefix frontend audit --omit=dev` | Currently `0` vulnerabilities |
| `npm run check:fullstack` | Runs `npm run check && npm run lint:frontend && npm run build:frontend` | Verifies backend check + frontend lint & build (excludes browser/Docker checks) |

### Running Backend & Frontend Together Locally

Start each service in its own terminal from the repository root:

```powershell
# Terminal 1 – Backend API (port 5000 + MongoDB)
npm run dev:backend

# Terminal 2 – Frontend Vite Dev Server (port 5173)
npm run dev:frontend
```

---

## 7. Backend CORS & Origin Requirements

- Backend `backend/.env` configures exact origin allowlist matching (`CORS_ORIGIN=http://localhost:5173`).
- `http://localhost:5173` and `http://127.0.0.1:5173` are **distinct HTTP origins**; if accessing the frontend via `127.0.0.1`, list both comma-separated origins in `CORS_ORIGIN`.
- No Vite dev proxy is configured; cross-origin requests exercise actual CORS headers (`credentials: false` on backend, `credentials: 'omit'` on frontend).
- Vite `preview` runs on `http://localhost:4173` and is intended for local static build inspection rather than adding preview ports to production CORS configs unless explicitly needed.

---

## 8. Phase 3 Verification Results & Known Limitations

| Check | Result | Notes |
| --- | --- | --- |
| `npm run install:frontend` | **Passed** | `151` packages added, exit `0` |
| `npm run lint:frontend` | **Passed** | `0` errors, `0` warnings |
| `npm run build:frontend` | **Passed** | `dist/index.html` (`0.39 kB`), `dist/assets/index-HFbebBWG.css` (`5.60 kB`, Tailwind v4.3.5 utilities verified), `dist/assets/index-xo-e9qlQ.js` (`219.35 kB`), built in `146ms` |
| Env & `systemApi` isolated checks | **Passed** | `27` Node assertions (`node --input-type=module`) covering valid/invalid URLs, normalization, `200`/`503` handling, `NETWORK_ERROR`, `TIMEOUT_ERROR`, `ABORT_ERROR`, `INVALID_JSON`, `INVALID_RESPONSE` |
| `npm run dev:frontend` | **Passed** | Started on `http://localhost:5173/` (`Vite v8.4.4`, `1185 ms`), served HTML `200` |
| Browser placeholder rendering | **Passed** | `webview_browser` confirmed title `BoardLink`, rendered placeholder text, Tailwind `<style>` v4.3.5 + layout alignment, `0` console errors, `12/12` network module requests `200` |
| Live HTTP & CORS (`curl.exe`) | **Passed** | `/api/health` (`200`), `/api/ready` (`200`), `Origin: http://localhost:5173` -> `Access-Control-Allow-Origin: http://localhost:5173`, `Vary: Origin` |
| `npm run preview:frontend` | **Passed** | `http://localhost:4173/` HTML `200` + compiled JS/CSS assets `200` |
| `npm run check:fullstack` | **Passed** | Backend (`0` lint, `137/137` tests, V8 coverage) + frontend lint + frontend build exit `0` |
| Frontend security audits | **Passed** | `audit:frontend` `0` vulns; `audit:frontend:production` `0` vulns |
| Live browser-origin `fetch()` CORS | **NOT RUN** | `webview_browser` blocks arbitrary guest-page `page.evaluate`, and placeholder UI intentionally avoids API fetch controls until Copilot UI implementation |
| Persistent frontend test framework | **Deferred** | No Vitest/RTL frontend suite installed in Phase 3; isolated Node assertions verified `env.js` and `systemApi.js` |

### Remaining Pending Milestones

- **GitHub Copilot UI/UX Implementation:** Build the actual design system, responsive layouts, reusable components, and Week 1 health/readiness status UI inside `frontend/src/`.
- **Docker Desktop & Phase 10:** Docker Desktop is not yet installed; frontend `Dockerfile.dev` and `docker-compose.yml` remain pending Phase 10.
