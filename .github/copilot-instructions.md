# BoardLink – GitHub Copilot Repository Instructions

## 1. Project Context & Scope
- **Project:** BoardLink (Week 1 MERN Stack Foundation on branch `develop`; `main` must stay untouched).
- **Current Stage:** Backend API (`Express 5.3.0` + `Mongoose 9.13.5` + `MongoDB 8.3.2`) and frontend technical foundation (`React 19.3.1` + `Vite 8.4.4` + `Tailwind CSS 4.3.5`) are initialized and verified.
- **Your Scope (Frontend UI/UX Only):** Replace the minimal technical placeholder in `frontend/src/App.jsx` with a clean, responsive, accessible **Week 1 Development Status UI** consuming `GET /api/health` and `GET /api/ready`.
- **Out of Scope for Week 1:** Do **not** invent or build authentication, login/registration forms, user management, boards, tasks, dashboards, RBAC, or Docker files (`Dockerfile.dev` / `docker-compose.yml`).

---

## 2. Architecture & Dependency Rules
- **Language & Modules:** JavaScript ES Modules only (`"type": "module"`). Do **not** introduce TypeScript.
- **Stack Preservation:** Preserve `react@^19.3.1`, `react-dom@^19.3.1`, `vite@^8.4.4`, and `tailwindcss@^4.3.5` (`@tailwindcss/vite`, configured via `@import "tailwindcss";` in `frontend/src/index.css` — do **not** add Tailwind v3 config or PostCSS workarounds).
- **Independent Packages:** `frontend/` and `backend/` are independent npm packages with separate lockfiles. Never introduce npm workspaces or root `node_modules`.
- **No Unnecessary Dependencies:** Do **not** install Axios, Redux, Zustand, React Router, TanStack Query, CSS component kits, or icon/UI libraries unless explicitly approved.

---

## 3. Existing Frontend Config & API Service Reuse
- Always reuse the existing validated modules rather than creating duplicate `fetch()` or env logic:
  - [`frontend/src/config/env.js`](../frontend/src/config/env.js): `validateApiBaseUrl`, `getFrontendEnv`, `getApiBaseUrl` (reads `import.meta.env.VITE_API_BASE_URL`; never use `process.env`).
  - [`frontend/src/services/systemApi.js`](../frontend/src/services/systemApi.js): `DEFAULT_REQUEST_TIMEOUT_MS`, `SystemApiError`, `buildApiEndpointUrl`, `getApiHealth`, `getDatabaseReadiness`.
- **Credentials & Caching:** `systemApi.js` sends `credentials: 'omit'` and `cache: 'no-store'`. Never pass `credentials: 'include'` or `withCredentials: true` (backend CORS sets `credentials: false`).
- **Cancellation & Concurrency:** Always pass an `AbortController.signal` to `getApiHealth({ signal })` and `getDatabaseReadiness({ signal })`, abort on unmount or superseded refreshes, and prevent stale responses from overwriting newer UI state. Avoid unapproved background polling loops.

---

## 4. Accurate Status & Error Handling Rules
- **Health vs. Readiness Are Distinct:**
  - Show **API Healthy** only when `getApiHealth()` resolves with `healthy === true` (`HTTP 200`, `success: true`, `status: "healthy"`).
  - Show **Database Connected / Ready** only when `getDatabaseReadiness()` resolves with `ready === true` (`HTTP 200`, `success: true`, `database: "connected"`).
  - Preserve **`HTTP 503`** (`ready === false`, `status: "not_ready"`, `database: "disconnected"`) as a confirmed **not-ready / disconnected** backend state.
- **Never Misrepresent Failures:**
  - When `SystemApiError` occurs with `NETWORK_ERROR`, `TIMEOUT_ERROR`, `ABORT_ERROR`, `INVALID_JSON`, `INVALID_RESPONSE`, or unexpected `HTTP_ERROR`, show API **Unreachable / Unavailable** and Database **Unknown** — **never** claim MongoDB is disconnected solely because the backend could not be reached.
  - Display Docker / container status strictly as **Pending Setup / Not Verified** — **never** hardcode Docker as running.
  - Never fabricate or hardcode fake passing status values.

---

## 5. Design, Responsiveness & Accessibility
- Implement a clean, responsive Tailwind CSS v4 layout spanning mobile, tablet, and desktop viewports.
- Use semantic HTML landmarks (`<header>`, `<main>`, `<section>`, `<footer>`), clean heading hierarchy, visible keyboard focus rings (`focus-visible:`), sufficient color contrast, descriptive status text (not color-only indicators), and accessible live announcements (`aria-live="polite"`) where status refreshes occur.

---

## 6. Security, Git & Verification Boundaries
- **Public Bundle Safety:** Every `VITE_*` variable is publicly bundled. Never place MongoDB URIs, credentials, tokens, or secrets in `frontend/` code or `frontend/.env*`.
- **Exact CORS Origin:** Local frontend runs on `http://localhost:5173` (`CORS_ORIGIN=http://localhost:5173` in `backend/.env`). Note that `localhost` and `127.0.0.1` are distinct CORS origins.
- **Backend Freeze:** Never modify `backend/` source code, backend API contracts, backend ESLint config, backend automated tests (`137` tests), or V8 coverage thresholds without explicit approval.
- **Git Hygiene:** Keep `frontend/.env`, `frontend/node_modules/`, `frontend/dist/`, and `backend/coverage/` out of Git. Never run `git push`, modify `main`, or create a pull request without explicit user authorization.
- **Required Checks After Edits:**
  - `npm run lint:frontend` (`0` errors, `0` warnings)
  - `npm run build:frontend` (succeeds cleanly)
  - `npm run check:fullstack` (verifies backend checks + frontend lint + frontend build)
