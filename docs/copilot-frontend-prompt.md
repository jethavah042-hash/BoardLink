# GitHub Copilot Frontend Implementation Prompt – BoardLink (Week 1)

Copy and paste the prompt below directly into **GitHub Copilot** to implement the Week 1 frontend UI while preserving BoardLink's verified architecture and security contracts.

---

```text
You are working on the BoardLink repository (branch `develop`), a Week 1 MERN Stack development foundation built with React 19, Vite 8, Tailwind CSS v4, Express 5, and MongoDB/Mongoose.

Before writing any code, read and strictly follow:
1. `.github/copilot-instructions.md`
2. `docs/frontend-handoff.md`
3. `docs/api-contracts.md`

Inspect all existing frontend source files (`frontend/package.json`, `frontend/vite.config.js`, `frontend/eslint.config.js`, `frontend/index.html`, `frontend/src/index.css`, `frontend/src/main.jsx`, `frontend/src/App.jsx`, `frontend/src/config/env.js`, and `frontend/src/services/systemApi.js`) before making changes.

### Objective
Replace the minimal technical placeholder in `frontend/src/App.jsx` with a clean, professional, responsive, and accessible Week 1 Development Status interface that verifies and presents live backend and database status using the existing frontend API client.

### Mandatory Technical & Architecture Rules
1. Keep the existing stack unchanged: React `19.3.1`, Vite `8.4.4`, Tailwind CSS `4.3.5` (`@import "tailwindcss";` in `frontend/src/index.css`), and JavaScript ES Modules only (no TypeScript).
2. Do NOT install unnecessary packages (no Axios, Redux, Zustand, React Router, TanStack Query, or third-party UI component libraries).
3. Do NOT modify any file inside `backend/`, root `package.json`, or Docker files. Keep all `137` backend tests and coverage thresholds untouched.
4. Reuse the existing validated utilities:
   - `getFrontendEnv` / `getApiBaseUrl` from `frontend/src/config/env.js`
   - `getApiHealth`, `getDatabaseReadiness`, `SystemApiError`, and `DEFAULT_REQUEST_TIMEOUT_MS` from `frontend/src/services/systemApi.js`
   Do NOT create duplicate raw `fetch()` implementations and do NOT pass `credentials: 'include'`.

### Recommended Interface Scope (Week 1 Verification UI Only)
Build modular, reusable React components (for example under `frontend/src/components/layout/`, `frontend/src/components/status/`, `frontend/src/pages/`, and `frontend/src/hooks/useSystemStatus.js`) covering:
1. BoardLink header and concise Week 1 project introduction.
2. Development environment overview (React 19 + Vite + Tailwind CSS frontend, Express API, MongoDB `boardlink`, local service ports).
3. Live **Frontend Status** indicator (running cleanly in browser).
4. Live **Backend API Status** card powered by `getApiHealth()` (`GET /api/health`).
5. Live **MongoDB Readiness Status** card powered by `getDatabaseReadiness()` (`GET /api/ready`).
6. **Infrastructure / Docker Status** section accurately showing Docker runtime as pending setup / not verified (NEVER hardcode Docker as running).
7. Manual **Refresh Status** button with loading state, request cancellation (`AbortController`), stale-response protection against overlapping refreshes, and **Last Successful Verification** timestamp.
8. Minimal clean footer.

Do NOT add authentication, login/signup pages, boards, tasks, dashboards, or unapproved business features.

### Strict Status & Error Handling Rules
- Display Backend API as healthy ONLY when `getApiHealth()` resolves with `healthy === true`.
- Display MongoDB as connected ONLY when `getDatabaseReadiness()` resolves with `ready === true` (`HTTP 200`).
- Preserve `HTTP 503` readiness (`ready === false`, `status: "not_ready"`, `database: "disconnected"`) as a valid confirmed database not-ready state.
- When `SystemApiError` occurs (`NETWORK_ERROR`, `TIMEOUT_ERROR`, `ABORT_ERROR`, `INVALID_JSON`, `INVALID_RESPONSE`, `HTTP_ERROR`), show Backend API as unreachable/error and MongoDB as unknown — NEVER report MongoDB as confirmed disconnected when the backend API is unreachable.
- Do not include any secrets, database URIs, or fake status values in frontend code or `.env` files.

### Accessibility & Responsive UI Requirements
- Clean responsive layout across mobile, tablet, and desktop screen sizes using Tailwind CSS v4 utilities.
- Semantic HTML (`<header>`, `<main>`, `<section>`, `<footer>`), proper heading hierarchy, keyboard-focusable controls (`focus-visible:` rings), readable contrast, non-color-only status badges/labels, and `aria-live="polite"` updates for status refresh feedback.

### Verification & Reporting Requirements
After completing the implementation:
1. Run `npm run lint:frontend` (must pass with `0` errors and `0` warnings).
2. Run `npm run build:frontend` (must exit `0`).
3. Run `npm run check:fullstack` (must exit `0`).
4. Run `npm run dev:backend` and `npm run dev:frontend`, open `http://localhost:5173`, and verify live browser-origin `GET /api/health` and `GET /api/ready` requests in the browser where browser access is available (explicitly report any unverified browser check if unavailable).
5. Ensure no `.env`, `node_modules/`, or `dist/` artifacts are staged or tracked in Git.
6. Report actual observed file changes and command outputs, and **STOP before `git push` or Pull Request creation**.
```
