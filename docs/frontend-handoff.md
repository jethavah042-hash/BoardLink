# BoardLink – Frontend Handoff & Integration Contract

**Status: Technical Foundation Ready (Phase 3 Completed) — UI/UX implementation awaits formal Phase 15 handoff to GitHub Copilot.**

*(Phase 3 initialized the React 19 + Vite 8 + Tailwind CSS v4 frontend foundation, environment validator, Fetch API service, ESLint configuration, and minimal technical placeholder. Phase 15 formal handoff and GitHub Copilot UI implementation remain pending.)*

---

## 1. Development Responsibility Separation

- **Antigravity (Backend & Infrastructure):** Repository initialization, Express API skeleton, MongoDB connection (`boardlink`), centralized environment validation, CORS & Helmet security, ESLint + `eslint-plugin-security`, Vitest + Supertest QA, Phase 3 React 19 + Vite + Tailwind CSS technical foundation, root npm workflow, Docker setup (pending Docker Desktop), and final Week 1 verification/PR preparation.
- **GitHub Copilot (Frontend UI — Upcoming Phase 15+):** Actual UI/UX design, design system, color palette, typography, responsive layouts, reusable React components (`components/`, `pages/`, `layouts/`), page structure, API status presentation (`/api/health` and `/api/ready`), loading/error/refresh states, accessibility, and user interactions inside `frontend/src/`.

---

## 2. Confirmed Frontend Foundation Stack (Phase 3)

- **Original Company Requirement:** `React JS 14` *(preserved in [`docs/week-1-status.md`](week-1-status.md) for traceability)*
- **Confirmed & Initialized Stack:**
  - **React / React DOM:** `19.3.1` (`StrictMode` root mount in [`frontend/src/main.jsx`](../frontend/src/main.jsx))
  - **Bundler & Dev Server:** Vite `8.4.4` + `@vitejs/plugin-react@6.3.1` ([`frontend/vite.config.js`](../frontend/vite.config.js), strict port `5173`, strict preview port `4173`)
  - **Styling Framework:** Tailwind CSS `4.3.5` + `@tailwindcss/vite@4.3.5` (`@import "tailwindcss";` in [`frontend/src/index.css`](../frontend/src/index.css) — no Tailwind v3 config)
  - **Language:** JavaScript ES Modules (`"type": "module"`, no TypeScript)
  - **Linting:** ESLint `10.17.0` Flat Config + `eslint-plugin-react-hooks@7.1.1` + `eslint-plugin-react-refresh@0.5.8` ([`frontend/eslint.config.js`](../frontend/eslint.config.js))
  - **Current Placeholder UI:** Minimal `BoardLink` / `"Frontend development environment initialized"` screen in [`frontend/src/App.jsx`](../frontend/src/App.jsx)

---

## 3. Initialized Frontend Modules & API Contracts

- **Directory Structure:** `frontend/public/` (empty), `frontend/src/config/env.js`, `frontend/src/services/systemApi.js`, `frontend/src/App.jsx`, `frontend/src/main.jsx`, `frontend/src/index.css`, `frontend/index.html` (`<title>BoardLink</title>`), `frontend/.env.example`.
- **Environment Configuration ([`frontend/src/config/env.js`](../frontend/src/config/env.js)):**
  - `VITE_API_BASE_URL=http://localhost:5000/api` (`frontend/.env.example` / ignored `frontend/.env`)
  - Exports `validateApiBaseUrl(rawValue)`, `getFrontendEnv(overrides?)`, and `getApiBaseUrl(overrides?)`.
  - Requires valid `http://` or `https://` ending cleanly at `/api`, rejects embedded credentials/queries/fragments, normalizes trailing slashes, and never accesses `process.env`.
- **System API Service ([`frontend/src/services/systemApi.js`](../frontend/src/services/systemApi.js)):**
  - Native Fetch API client (`credentials: 'omit'`, `cache: 'no-store'`, `AbortSignal` support, `DEFAULT_REQUEST_TIMEOUT_MS = 5000`, `SystemApiError` error codes).
  - Exports `buildApiEndpointUrl`, `getApiHealth(options?)`, and `getDatabaseReadiness(options?)`.
  - Preserves `GET /api/ready` HTTP `503` as `{ ok: false, httpStatus: 503, ready: false, status: 'not_ready', database: 'disconnected' }` rather than throwing.
- **Development, Build & Lint Requirements (Must Pass After Copilot Edits):**
  - `npm run dev:backend` (`:5000`) + `npm run dev:frontend` (`:5173`)
  - `npm run lint:frontend` (`0` errors, `0` warnings)
  - `npm run build:frontend` (`vite build` succeeds cleanly)
  - `npm run check:fullstack` (backend QA + frontend lint + frontend build)

> See [`docs/frontend-setup.md`](frontend-setup.md) and [`docs/api-contracts.md`](api-contracts.md) for full details.

---

## 4. Backend Integration & CORS Contract

- **Backend API Base URL:** `http://localhost:5000/api`
- **Frontend Development Origin:** `http://localhost:5173` *(note: `localhost` and `127.0.0.1` are distinct CORS origins)*
- **CORS Policy:** Exact origin match (`CORS_ORIGIN=http://localhost:5173`), **`credentials: false`** (never pass `credentials: 'include'` or `withCredentials: true`), allowed methods `GET,HEAD,POST,PUT,PATCH,DELETE,OPTIONS`, allowed headers `Content-Type,Authorization`.
- **Pending Verification Note:** Live HTTP-level CORS (`200` + `Access-Control-Allow-Origin: http://localhost:5173`) and `webview_browser` rendering (`0` console errors, `12/12` network `200`s) passed; real browser-origin `fetch()` calls against `/api/health` and `/api/ready` remain pending until interactive UI components consume `systemApi.js` (or full browser E2E verification).

### Endpoints Available for Integration

1. **`GET /api/health`** (Liveness)
   - `200 OK`: `{"success":true,"message":"BoardLink API is running","status":"healthy"}`
2. **`GET /api/ready`** (Database Readiness, `Cache-Control: no-store`)
   - `200 OK`: `{"success":true,"status":"ready","database":"connected"}`
   - `503 Service Unavailable`: `{"success":false,"status":"not_ready","database":"disconnected"}`

### Request Handling Rules
- Reuse `getApiHealth()` and `getDatabaseReadiness()` from `frontend/src/services/systemApi.js`, passing component `AbortController.signal` on unmount.
- Distinguish `SystemApiError` (`code === 'NETWORK_ERROR'` / `'TIMEOUT_ERROR'` / `'HTTP_ERROR'`) from `getDatabaseReadiness()` HTTP `503` (`not_ready` / `disconnected`).

---

## 5. Proposed Week 1 Minimal Frontend Scope

*(Proposed technical verification interface — replaces `App.jsx` placeholder; no dashboards, auth screens, boards, or tasks in Week 1):*

- Design system, color palette, typography, responsive layout, and reusable React components
- BoardLink heading & Week 1 development environment overview
- API health status presentation (`GET /api/health`)
- MongoDB readiness status indicator (`GET /api/ready`)
- Loading state, error/offline banner, accessibility semantics, and manual Refresh interaction

---

## 6. Mandatory Status Display Rules

- Show **API Healthy** only when `GET /api/health` returns `200` with `success: true` and `status: "healthy"`.
- Show **Database Connected / Ready** only when `GET /api/ready` returns `200` with `success: true` and `database: "connected"`.
- **Never** display HTTP `503` as database connected.
- **Never** display a network/connection failure as a confirmed database failure (distinguish "API Unreachable" from "Database Disconnected").
- **Never** display Docker status as verified unless confirmed by a verified source.
- **Never** hardcode fake success indicators, hardcoded production URLs, or MongoDB credentials in frontend code or frontend environment variables.

---

## 7. Frontend Safety Boundaries (GitHub Copilot Must Not)

- Modify or rewrite `backend/` source code without approval.
- Change existing `/api/health` or `/api/ready` API contracts.
- Disable CORS, Helmet, or environment validation middleware.
- Introduce unnecessary backend dependencies or npm workspace hoisting.
- Commit `.env` files or secrets.
- Create unapproved business modules (auth, boards, tasks, users) during Week 1.
- Push changes to GitHub or create PRs without authorization.

---

## 8. Handoff Readiness Checklist

- [x] Backend API contracts documented ([`docs/api-contracts.md`](api-contracts.md))
- [x] Environment configuration & validation documented ([`docs/environment-configuration.md`](environment-configuration.md))
- [x] CORS & Helmet security middleware implemented and documented ([`docs/api-security.md`](api-security.md))
- [x] Automated backend unit & integration tests passing (`137/137`, [`docs/testing-and-qa.md`](testing-and-qa.md))
- [x] Root development workflow ready ([`docs/development-workflow.md`](development-workflow.md))
- [x] Frontend framework confirmed (`React 19 + Vite` replacing ambiguous `React JS 14`)
- [x] Phase 3 frontend framework, Tailwind CSS v4, `env.js` & `systemApi.js` initialized ([`docs/frontend-setup.md`](frontend-setup.md))
- [ ] Phase 10 Docker Desktop setup & container verification
- [ ] Phase 15 formal handoff & GitHub Copilot Week 1 frontend UI implementation
- [ ] Final full-stack & browser-origin API verification (Phase 14–15)
