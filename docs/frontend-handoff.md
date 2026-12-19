# BoardLink – Frontend Handoff & Integration Contract

**Status: Ready for GitHub Copilot UI Implementation (Phase 15 Handoff Completed).**

*(Antigravity has frozen the backend and frontend technical foundations on branch `develop`. GitHub Copilot UI/UX implementation, Docker Desktop Phase 10, final browser/full-stack QA, remote push, and PR #1 remain pending.)*

---

## 1. Project Overview

**BoardLink** (Week 1) establishes the MERN repository structure, Express 5 API foundation, MongoDB (`boardlink`) connectivity, fail-fast environment validation, CORS & Helmet hardening, ESLint security/quality linting, Vitest + Supertest automated tests (`137/137`), root delegating npm scripts (`26` scripts), and a React 19 + Vite 8 + Tailwind CSS v4 frontend technical foundation.

- **Antigravity Ownership (Completed for Foundation):** Backend API, MongoDB setup, environment validation, CORS/Helmet security, backend & frontend tooling configuration, `env.js`, `systemApi.js`, and technical documentation.
- **GitHub Copilot Ownership (Upcoming):** UI/UX design system, color palette, typography, responsive layout, reusable React components, accessible status/error/loading presentation, and replacement of the minimal placeholder in [`frontend/src/App.jsx`](../frontend/src/App.jsx).

---

## 2. Confirmed Frontend Technology Stack

- **Original Company Requirement:** `React JS 14` *(preserved in [`docs/week-1-status.md`](week-1-status.md) for traceability)*
- **Confirmed Stack (Phase 3):**
  - **React / React DOM:** `19.3.1` (`StrictMode` root mount in [`frontend/src/main.jsx`](../frontend/src/main.jsx))
  - **Build Tool & Dev Server:** Vite `8.4.4` + `@vitejs/plugin-react@6.3.1` ([`frontend/vite.config.js`](../frontend/vite.config.js), `server.port: 5173`, `strictPort: true`; `preview.port: 4173`, `strictPort: true`)
  - **Styling:** Tailwind CSS `4.3.5` + `@tailwindcss/vite@4.3.5` (`@import "tailwindcss";` in [`frontend/src/index.css`](../frontend/src/index.css) — Tailwind v4 only)
  - **Language:** JavaScript ES Modules (`"type": "module"`, no TypeScript)
  - **Linting:** ESLint `10.17.0` Flat Config (`@eslint/js@10.0.1`, `eslint-plugin-react-hooks@7.1.1`, `eslint-plugin-react-refresh@0.5.8`, `globals@17.15.0` in [`frontend/eslint.config.js`](../frontend/eslint.config.js))
  - **Current Placeholder UI:** Minimal `BoardLink` / `"Frontend development environment initialized"` screen in [`frontend/src/App.jsx`](../frontend/src/App.jsx) (`<title>BoardLink</title>` in [`frontend/index.html`](../frontend/index.html))

---

## 3. Current Frontend Folder Structure

```text
frontend/
├── public/                        # Empty static directory
├── src/
│   ├── config/
│   │   └── env.js                 # Validated VITE_API_BASE_URL reader
│   ├── services/
│   │   └── systemApi.js           # Native Fetch client for /api/health & /api/ready
│   ├── App.jsx                    # Minimal technical placeholder (replace in UI task)
│   ├── index.css                  # Tailwind CSS v4 entrypoint (@import "tailwindcss";)
│   └── main.jsx                   # React 19 StrictMode root mount
├── .env                           # Local ignored env file (never commit)
├── .env.example                   # Tracked template (VITE_API_BASE_URL=http://localhost:5000/api)
├── eslint.config.js               # ESLint 10 Flat Config (browser src vs Node configs)
├── index.html                     # Document title: BoardLink
├── package.json                   # boardlink-frontend@0.1.0 (Node >=20.19.0)
├── package-lock.json              # Locked frontend dependency tree (151 installed packages)
└── vite.config.js                 # Vite 8 + React + Tailwind CSS v4 plugins
```

---

## 4. Backend Architecture Summary

- **Package & Runtime:** `boardlink-backend@0.1.0` (`express@5.3.0`, `mongoose@9.13.5`, `cors@2.8.6`, `helmet@9.0.0`, `dotenv@18.0.10`), port `5000`, database `boardlink` on local MongoDB `8.3.2` (`127.0.0.1:27017`).
- **Pure Factory & Lifecycle:** `createApp({ corsOrigins, nodeEnv })` in [`backend/src/app.js`](../backend/src/app.js) is separated from fail-fast startup and graceful shutdown in [`backend/src/server.js`](../backend/src/server.js).
- **Important Distinction:** API HTTP liveness (`GET /api/health`) and MongoDB database readiness (`GET /api/ready`) represent **different states** — `/api/health` returns `200` whenever Express is serving HTTP traffic, whereas `/api/ready` reflects `mongoose.connection.readyState === 1` (`200` when connected, `503` when not ready). See [`docs/architecture.md`](architecture.md) for system diagrams.

---

## 5. Environment Configuration

- **Backend (`backend/.env` / [`backend/.env.example`](../backend/.env.example)):** `NODE_ENV=development`, `PORT=5000`, `MONGODB_URI=mongodb://127.0.0.1:27017/boardlink`, `CORS_ORIGIN=http://localhost:5173`.
- **Frontend (`frontend/.env` / [`frontend/.env.example`](../frontend/.env.example)):** `VITE_API_BASE_URL=http://localhost:5000/api`.
- **Verified Rules in [`frontend/src/config/env.js`](../frontend/src/config/env.js):**
  - Requires a valid `http://` or `https://` URL preserving the `/api` path.
  - Rejects missing/empty values, malformed URLs, embedded credentials, query parameters, and `#` fragments; strips trailing slashes consistently.
  - Uses `import.meta.env?.VITE_API_BASE_URL` (never `process.env`, no hardcoded production fallback).
  - *Security Reminder:* All `VITE_*` variables are visible in public browser bundles.

---

## 6. API Endpoint Contracts

Full contract specification in [`docs/api-contracts.md`](api-contracts.md):

1. **`GET http://localhost:5000/api/health`** (Liveness)
   - **`200 OK`:** `{"success":true,"message":"BoardLink API is running","status":"healthy"}`
2. **`GET http://localhost:5000/api/ready`** (Database Readiness; sends `Cache-Control: no-store`)
   - **`200 OK` (Connected):** `{"success":true,"status":"ready","database":"connected"}`
   - **`503 Service Unavailable` (Not Ready):** `{"success":false,"status":"not_ready","database":"disconnected"}`
3. **Standard Errors:** `403 Forbidden` (CORS policy error), `404 Not Found` (`Route not found`), `400 Bad Request` (`Invalid JSON payload`), `413 Payload Too Large` (`>100kb`), `500 Internal Server Error`. Note that browser CORS blocks (`403`) typically reject `fetch()` with a `TypeError` (`NETWORK_ERROR`) in JavaScript.

---

## 7. API Service Function Contracts (Verified Exports)

GitHub Copilot **must reuse** [`frontend/src/config/env.js`](../frontend/src/config/env.js) and [`frontend/src/services/systemApi.js`](../frontend/src/services/systemApi.js) rather than duplicating `fetch()` wrappers.

### [`frontend/src/config/env.js`](../frontend/src/config/env.js) Exports
- `validateApiBaseUrl(rawValue: unknown): string`
- `getFrontendEnv(overrides?: { VITE_API_BASE_URL?: unknown }): Readonly<{ apiBaseUrl: string }>`
- `getApiBaseUrl(overrides?: { VITE_API_BASE_URL?: unknown }): string`

### [`frontend/src/services/systemApi.js`](../frontend/src/services/systemApi.js) Exports
- `DEFAULT_REQUEST_TIMEOUT_MS = 5000`
- `SystemApiError` (`extends Error`; fields: `.name = 'SystemApiError'`, `.code: string`, `.status: number | null`)
  - Implemented `.code` values: `'NETWORK_ERROR'`, `'INVALID_JSON'`, `'INVALID_RESPONSE'`, `'HTTP_ERROR'`, `'ABORT_ERROR'`, `'TIMEOUT_ERROR'`, `'INVALID_ENDPOINT'`, `'INVALID_TIMEOUT'`, `'FETCH_UNAVAILABLE'`, `'SYSTEM_API_ERROR'`.
- `buildApiEndpointUrl(endpointPath: string, baseUrl?: string): string` — safely joins paths without duplicating `/api`.
- `getApiHealth(options?: { signal?: AbortSignal, timeoutMs?: number, baseUrl?: string, fetchImpl?: typeof fetch }): Promise<{ ok: boolean, httpStatus: number, healthy: boolean, success: boolean, status: string, message: string }>`
- `getDatabaseReadiness(options?: { signal?: AbortSignal, timeoutMs?: number, baseUrl?: string, fetchImpl?: typeof fetch }): Promise<{ ok: boolean, httpStatus: number, ready: boolean, success: boolean, status: string, database: string }>`
  - **Preserves HTTP `503`:** Resolves cleanly with `{ ok: false, httpStatus: 503, ready: false, success: false, status: 'not_ready', database: 'disconnected' }` without throwing.
  - Sends `method: 'GET'`, `credentials: 'omit'`, `cache: 'no-store'`, cleans up internal timeouts and `AbortSignal` listeners in `finally`.

---

## 8. Development & Verification Commands

All commands execute from repository root (`E:\Brainy Beam\Boardlink`):

| Command | Behavior | Scope Clarification |
| --- | --- | --- |
| `npm run dev:backend` | Starts Express backend + Nodemon on port `5000` | Backend terminal (Terminal 1) |
| `npm run dev:frontend` | Starts Vite dev server on port `5173` (`strictPort`) | Frontend terminal (Terminal 2) |
| `npm run lint:frontend` | Runs `eslint . --max-warnings 0` on `frontend/` | Must pass with `0` errors / `0` warnings |
| `npm run build:frontend` | Runs `vite build` into gitignored `frontend/dist/` | Must exit `0` |
| `npm run preview:frontend` | Serves built `frontend/dist/` on `http://localhost:4173` | Local build verification only (not production server) |
| `npm run check` | `npm run lint && npm run test:coverage` | Backend lint + `137` Vitest tests + V8 thresholds |
| `npm run check:fullstack` | `npm run check && npm run lint:frontend && npm run build:frontend` | **Does NOT independently run browser E2E or Docker checks** |

---

## 9. Proposed Frontend UI Scope (Week 1 Verification View Only)

*(Proposed demonstration interface replacing the `App.jsx` placeholder — not a company-approved business feature; no auth, boards, tasks, or user roles in Week 1):*

1. BoardLink header
2. Project introduction
3. Development environment overview (React 19, Vite, Tailwind CSS, Express API, MongoDB `boardlink`)
4. Frontend status indicator
5. Backend API health status card (`GET /api/health`)
6. MongoDB readiness status card (`GET /api/ready`)
7. Infrastructure / Docker status card (pending / not verified)
8. Refresh status action button
9. Last successful verification timestamp
10. Minimal footer

---

## 10. Proposed Component Structure (Recommendation Only)

GitHub Copilot may adapt this structure cleanly while preserving `env.js` and `systemApi.js` contracts *(none of these layout/page/hook files exist yet in Phase 15)*:

```text
frontend/src/
├── components/
│   ├── layout/
│   │   ├── Header.jsx
│   │   └── Footer.jsx
│   └── status/
│       ├── StatusCard.jsx
│       ├── StatusIndicator.jsx
│       └── RefreshButton.jsx
├── pages/
│   └── HomePage.jsx
├── hooks/
│   └── useSystemStatus.js
├── config/
│   └── env.js
├── services/
│   └── systemApi.js
├── App.jsx
├── main.jsx
└── index.css
```

---

## 11. Loading, Error Handling & Mandatory Status Display Rules

- **Frontend:** Show running status based on active client render.
- **Backend API (`/api/health`):** Show **Healthy** *only* after a valid `{ ok: true, healthy: true }` response; show **Unavailable / Unknown** on `NETWORK_ERROR`, `TIMEOUT_ERROR`, `INVALID_JSON`, `INVALID_RESPONSE`, or unexpected `HTTP_ERROR`.
- **MongoDB (`/api/ready`):** Show **Connected / Ready** *only* when `ready === true` (`200`); show **Not Ready / Disconnected** *only* when confirmed by an actual `503` (`ready === false`, `database: 'disconnected'`); show **Unknown / Unverified** whenever the backend cannot be reached (`NETWORK_ERROR`, `TIMEOUT_ERROR`). **Never** claim MongoDB is disconnected solely because the backend is unreachable.
- **Docker Infrastructure:** Show **Pending Setup / Not Verified** until Phase 10 Docker Desktop runtime verification is completed. Never hardcode Docker as running.
- **Refresh & Lifecycle Behavior:** Support manual refresh, track loading states independently from initial error state, abort in-flight requests on unmount or newer refresh clicks, ignore stale responses, and avoid unnecessary background auto-polling loops.

---

## 12. Responsive Design & Accessibility Requirements

- **Responsive Design:** Clean Tailwind CSS v4 layout scaling smoothly from mobile (`320px+`) to tablet and desktop viewports with zero horizontal overflow and balanced grid/card spacing.
- **Accessibility:**
  - Semantic landmarks (`<header>`, `<main>`, `<section>`, `<footer>`) and proper `<h1>`–`<h3>` hierarchy.
  - Native `<button>` controls with `disabled`/`aria-busy` handling during refreshes and clear `focus-visible:` keyboard outlines.
  - Explicit text badges alongside icons/colors (never rely on color alone).
  - Accessible contrast and `aria-live="polite"` status feedback regions.

---

## 13. Frontend Testing & Browser Verification Expectations

- **Current Phase 3 Baseline:** No persistent frontend Vitest/Testing Library suite is installed yet; `env.js` and `systemApi.js` passed `27` isolated Node assertions, `npm run lint:frontend` (`0` errors/warnings), `npm run build:frontend`, `npm run preview:frontend`, and `webview_browser` placeholder rendering (`0` console errors, `12/12` HTTP `200` module responses).
- **Pending Browser Integration Verification:** Real browser-origin `fetch()` calls from `http://localhost:5173` to `http://localhost:5000/api/health` and `/api/ready` could not be executed in Phase 3 (`webview_browser` disallows guest `page.evaluate`, and the placeholder has no UI API triggers). GitHub Copilot / post-UI QA must verify:
  - Approved `Origin: http://localhost:5173` `200` responses for `/api/health` and `/api/ready` in a real browser UI session
  - Disconnected `503` UI rendering (if testable safely without breaking shared DB data) and backend-offline (`API Unreachable` / `Database Unknown`) visual verification
  - Zero browser console errors and responsive layout verification

---

## 14. Security, Audits, Git Workflow & Pending Docker

- **Security & CORS Boundaries:** Never modify `backend/src/`, `backend/tests/`, CORS allowlists, Helmet headers, or env validation; never enable `credentials: 'include'`; never store secrets or MongoDB URIs in `frontend/`; remember `http://localhost:5173` and `http://127.0.0.1:5173` are distinct origins.
- **Dependency Audits:** `audit:frontend` (`0` vulns), `audit:frontend:production` (`0` vulns), `audit:production` (`0` vulns); `audit:backend` carries `2` moderate dev-only advisories in transitive `minimatch@10.2.6` via `nodemon@3.1.14` (`GHSA-g3hv-75wg-m249`, `GHSA-c859-jr93-m5j4`, `--force` intentionally avoided).
- **Pending Docker Setup (Phase 10):** Docker Desktop and Docker Compose remain uninstalled on the workstation; no `Dockerfile.dev` or `docker-compose.yml` exist yet.
- **Git Workflow:** Active branch `develop` (`main` untouched at `edbde9e`). Do **not** commit `.env`, `node_modules/`, `dist/`, or `coverage/`. Do **not** run `git push` or create PR #1 until final full-stack QA is approved.

---

## 15. Handoff & Integration Checklists

### Copilot Implementation Checklist
- [x] Read `.github/copilot-instructions.md` and `docs/frontend-handoff.md` *(prepared for Copilot)*
- [ ] Replace placeholder in `frontend/src/App.jsx` using modular, accessible React 19 + Tailwind CSS v4 components
- [ ] Connect status cards to `getApiHealth()` and `getDatabaseReadiness()` with `AbortController` cleanup & stale-response guard
- [ ] Keep Docker card accurately labeled Pending Setup / Not Verified
- [ ] Run `npm run lint:frontend`, `npm run build:frontend`, and `npm run check:fullstack` with `0` errors

### Final Integration & Release Checklist (Post-UI & Post-Docker)
- [x] Backend foundation, tests (`137/137`), V8 coverage, ESLint, and Phase 14 backend QA completed
- [x] Phase 3 frontend foundation (`React 19`, `Vite 8`, `Tailwind CSS v4`, `env.js`, `systemApi.js`) completed
- [x] Phase 15 Copilot instructions, handoff guide, and implementation prompt ([`docs/copilot-frontend-prompt.md`](copilot-frontend-prompt.md)) completed
- [ ] GitHub Copilot Week 1 UI implemented & verified in browser (`http://localhost:5173` -> `http://localhost:5000/api`)
- [ ] Phase 10 Docker Desktop installed, Dockerfiles & `docker-compose.yml` created & verified
- [ ] Final full-stack QA approved -> `git push -u origin develop` -> Open Pull Request #1 (`develop` → `main`)

---

## 16. Handoff Limitations

1. Browser-origin `fetch()` CORS verification from `http://localhost:5173` remains pending until interactive UI or full browser E2E testing runs.
2. Persistent frontend component unit tests (e.g., React Testing Library) are not yet installed.
3. All runtime checks to date were performed on Windows; Linux/macOS and Docker container runtime execution remain pending.
