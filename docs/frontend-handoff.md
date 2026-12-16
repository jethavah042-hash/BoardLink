# BoardLink – Frontend Handoff & Integration Contract

**Status: Draft — Backend integration contract prepared; frontend implementation not yet authorized.**

*(This document prepares the Week 1 handoff contract ahead of Phase 15. Phase 3 frontend initialization and Phase 15 final handoff remain pending mentor confirmation of the frontend framework.)*

---

## 1. Development Responsibility Separation

- **Antigravity (Backend & Infrastructure):** Repository initialization, Express API skeleton, MongoDB connection (`boardlink`), centralized environment validation, CORS & Helmet security, ESLint + `eslint-plugin-security`, Vitest + Supertest QA, root npm workflow, Docker setup (pending Docker Desktop), and final Week 1 verification/PR preparation.
- **GitHub Copilot (Frontend UI — Upcoming):** Frontend UI and UX, React components, Tailwind CSS styling, responsive layouts, API integration, and loading/error/refresh states inside `frontend/` once Phase 3 framework setup is approved and initialized.

---

## 2. Frontend Framework Status

- **Original Company Requirement:** `React JS 14`
- **Current Status:** **Blocked / Awaiting mentor clarification** (to confirm whether `React JS 14` intends Next.js 14 or React 18/19 + Vite).
- `frontend/` currently contains **0 files**. Do not initialize `frontend/package.json` or frontend source files until mentor confirmation is received and Phase 3 is explicitly approved.

---

## 3. Backend Integration Contract

- **Backend API Base URL:** `http://localhost:5000/api`
- **Provisional Frontend Development Origin:** `http://localhost:5173` *(provisional Vite default; subject to Phase 3 confirmation)*
- **Environment Variable Convention (Provisional):**
  - If a Vite-based frontend is confirmed: `VITE_API_BASE_URL=http://localhost:5000/api`
  - If a different framework (e.g., Next.js 14) is confirmed, its supported public env variable convention (`NEXT_PUBLIC_API_BASE_URL`) must be reviewed and updated before Phase 3.

### Endpoints Available for Integration

1. **`GET /api/health`** (Liveness)
   - `200 OK`: `{"success":true,"message":"BoardLink API is running","status":"healthy"}`
2. **`GET /api/ready`** (Database Readiness, `Cache-Control: no-store`)
   - `200 OK`: `{"success":true,"status":"ready","database":"connected"}`
   - `503 Service Unavailable`: `{"success":false,"status":"not_ready","database":"disconnected"}`

### CORS & HTTP Client Requirements
- The active frontend origin (e.g., `http://localhost:5173`) **must** be listed in backend `CORS_ORIGIN` (`backend/.env`).
- **Credentials Disabled:** `credentials: false` — do **not** enable `credentials: 'include'` or `withCredentials: true`.
- **Allowed Methods:** `GET`, `HEAD`, `POST`, `PUT`, `PATCH`, `DELETE`, `OPTIONS`
- **Allowed Headers:** `Content-Type`, `Authorization`
- **Request Handling Best Practices:** Use `AbortController` timeouts/cancellation on component unmount, read API URLs from environment config (never hardcoded production URLs), and gracefully handle network errors (`TypeError` / connection refused) alongside HTTP `503` and opaque browser CORS failures (`403`).

---

## 4. Proposed Week 1 Minimal Frontend Scope

*(Proposed technical verification interface — not an original company-mandated business feature; no dashboards, auth screens, boards, or tasks in Week 1):*

- BoardLink heading & Week 1 development environment overview
- API health status card (`GET /api/health`)
- MongoDB readiness status indicator (`GET /api/ready`)
- Loading state, error banner, and manual Refresh action
- Clean responsive Tailwind CSS layout

---

## 5. Mandatory Status Display Rules

- Show **API Healthy** only when `GET /api/health` returns `200` with `success: true` and `status: "healthy"`.
- Show **Database Connected / Ready** only when `GET /api/ready` returns `200` with `success: true` and `database: "connected"`.
- **Never** display HTTP `503` as database connected.
- **Never** display a network/connection failure as a confirmed database failure (distinguish "API Unreachable" from "Database Disconnected").
- **Never** display Docker status as verified unless confirmed by a verified source.
- **Never** hardcode fake success indicators, hardcoded production URLs, or MongoDB credentials in frontend code or frontend environment variables.

---

## 6. Frontend Safety Boundaries (GitHub Copilot Must Not)

- Modify or rewrite `backend/` source code without approval.
- Change existing `/api/health` or `/api/ready` API contracts.
- Disable CORS, Helmet, or environment validation middleware.
- Introduce unnecessary backend dependencies or npm workspace hoisting.
- Commit `.env` files or secrets.
- Create unapproved business modules (auth, boards, tasks, users) during Week 1.
- Push changes to GitHub or create PRs without authorization.

---

## 7. Handoff Readiness Checklist

- [x] Backend API contracts documented ([`docs/api-contracts.md`](api-contracts.md))
- [x] Environment configuration & validation documented ([`docs/environment-configuration.md`](environment-configuration.md))
- [x] CORS & Helmet security middleware implemented and documented ([`docs/api-security.md`](api-security.md))
- [x] Automated backend unit & integration tests passing (`137/137`, [`docs/testing-and-qa.md`](testing-and-qa.md))
- [x] Root development workflow ready ([`docs/development-workflow.md`](development-workflow.md))
- [ ] Mentor confirmation of frontend framework (`React JS 14` clarification)
- [ ] Phase 3 frontend framework & Tailwind CSS initialization
- [ ] Phase 10 Docker Desktop setup & container verification
- [ ] GitHub Copilot Week 1 frontend UI implementation
- [ ] Final full-stack & browser integration verification (Phase 14–15)
