# BoardLink

Week 1 MERN stack repository initialization, Express.js API foundation, MongoDB connectivity, security configuration, linting, automated testing, and developer workflow infrastructure for **BoardLink**.

---

## Project Overview

This repository establishes the **Week 1 development foundation** for BoardLink. The currently implemented scope covers:

- Repository initialization and `main` / `develop` branch workflow
- Frontend application (`boardlink-frontend@0.1.0`): React `19.3.1`, Vite `8.4.4`, Tailwind CSS `4.3.5`, JavaScript ES Modules, `env.js` validation, `systemApi.js` Fetch service, ESLint `10.17.0` Flat Config, and responsive **Development Environment Status UI**
- Modular Express.js ES Module API skeleton (`createApp` factory + `server.js` lifecycle)
- MongoDB connectivity via Mongoose (`boardlink` database) with fail-fast startup and graceful shutdown
- Centralized environment configuration and validation (`NODE_ENV`, `PORT`, `MONGODB_URI`, `CORS_ORIGIN`)
- Environment-driven CORS allowlist and Helmet HTTP security headers
- Strict backend ESLint 9 Flat Config + `eslint-plugin-security` static analysis
- Vitest + Supertest automated unit/integration testing and V8 code coverage
- Docker development configuration (`Dockerfile.dev`, `.dockerignore`, `docker-compose.yml`, and Compose npm scripts)
- Root delegating npm scripts (`30` scripts) for reproducible backend, frontend, QA, and Docker workflows

> Docker development configuration has been implemented and Compose syntax validation has passed. Container runtime verification is currently blocked by a Windows host virtualization issue affecting WSL 2 and Docker Desktop. The application has been successfully verified using the local Node.js and MongoDB development environment.

---

## Current Project Status

| Area | Status | Details |
| --- | --- | --- |
| Backend Foundation & API | **Completed locally** | Express skeleton, `/api/health`, `/api/ready`, MongoDB connection, env validation, CORS & Helmet |
| Security Linting & Automated QA | **Completed locally** | `0` ESLint errors/warnings (`15` security rules); `137/137` Vitest/Supertest tests; V8 thresholds met |
| Root Developer Workflow | **Completed locally** | `30` scripts in root [`package.json`](package.json) (`17` backend + `9` frontend/full-stack + `4` Docker Compose) |
| Initial Backend Verification | **Completed locally** | Independent Phase 14 backend QA passed ([`docs/initial-verification.md`](docs/initial-verification.md)) |
| Frontend Foundation & Status UI | **Completed & Verified** | React `19.3.1` + Vite `8.4.4` + Tailwind CSS `4.3.5` ([`docs/frontend-setup.md`](docs/frontend-setup.md)); live UI, browser CORS & refresh verified |
| Docker Development Setup | **Config Validated / Runtime Blocked** | `docker-compose.yml`, `Dockerfile.dev`, `.dockerignore` & scripts pass `docker compose config --quiet`; container runtime blocked by Windows host virtualization |
| GitHub Push & Pull Request #1 | **Submitted (`develop` → `main`)** | Pushed `main` baseline & `develop` commits to GitHub; Pull Request #1 created (open, not merged) |

See [`docs/week-1-status.md`](docs/week-1-status.md) for the complete requirement traceability matrix and 15-phase progress tracker, [`docs/frontend-setup.md`](docs/frontend-setup.md) for Phase 3 frontend setup, [`docs/frontend-handoff.md`](docs/frontend-handoff.md) for Copilot handoff contracts, and [`docs/initial-verification.md`](docs/initial-verification.md) for Phase 14 backend QA results.

---

## Technology Stack

| Component | Package / Technology | Version / Status |
| --- | --- | --- |
| Runtime | Node.js | `>=20.0.0` (backend) / `>=20.19.0` (Vite 8 frontend); tested on `v24.14.1` |
| Package Manager | npm | `>=10.0.0` required (tested on `11.11.0`) |
| Frontend Framework | React (`react`, `react-dom`) + Vite (`vite`) | `19.3.1` + `8.4.4` (`@vitejs/plugin-react@6.3.1`) *(replaces ambiguous `React JS 14` requirement)* |
| Frontend Styling & Lint | Tailwind CSS (`tailwindcss`, `@tailwindcss/vite`) + ESLint | Tailwind `4.3.5` + ESLint `10.17.0` (`eslint-plugin-react-hooks@7.1.1`, `react-refresh@0.5.8`) |
| Web Framework | Express.js (`express`) | `5.3.0` |
| Database & ODM | MongoDB / Mongoose (`mongoose`) | MongoDB `8.3.2` / `mongoose@9.13.5` |
| Environment Config | `dotenv` + custom validators | `18.0.10` (backend) + `import.meta.env` validator (frontend) |
| CORS & Security Headers | `cors` / `helmet` | `2.8.6` / `9.0.0` |
| Dev Auto-Reload | `nodemon` | `3.1.14` (backend devDependency) |
| Backend Linting & Security | `eslint`, `@eslint/js`, `eslint-plugin-security`, `globals` | `9.39.5` / `9.39.5` / `4.2.1` / `17.15.0` |
| Testing & Coverage | `vitest`, `supertest`, `@vitest/coverage-v8` | `5.1.2` / `7.3.2` / `5.1.2` |
| Version Control | Git | `2.53.0.windows.2` (`main` & `develop` local branches) |
| Containers | Docker & Docker Compose (`docker-compose.yml`) | Compose syntax validated (`mongo:8.0`, Node `24-alpine`); runtime blocked on Windows host virtualization |

---

## Repository Structure

Tracked files and main directories (excluding `node_modules/`, actual `.env*` files, `coverage/`, and `.git/`):

```text
BoardLink/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── cors.js                  # Environment-driven CORS allowlist & preflight options
│   │   │   ├── db.js                    # Mongoose connectDB / disconnectDB & lifecycle listeners
│   │   │   └── env.js                   # Centralized dotenv loading & env validation
│   │   ├── controllers/
│   │   │   └── health.controller.js     # GET /api/health and GET /api/ready handlers
│   │   ├── middleware/
│   │   │   ├── error.middleware.js      # Centralized 4-arg error handler (400/403/413/500)
│   │   │   ├── notFound.middleware.js   # HTTP 404 handler for unmatched routes
│   │   │   └── security.middleware.js   # Environment-aware Helmet v9 middleware
│   │   ├── models/                      # Empty on disk (not tracked by Git; reserved)
│   │   ├── routes/
│   │   │   ├── health.routes.js         # /health and /ready route definitions
│   │   │   └── index.js                 # Centralized /api router
│   │   ├── services/                    # Empty on disk (not tracked by Git; reserved)
│   │   ├── utils/
│   │   │   ├── apiResponse.js           # Standardized sendSuccess / sendError helpers
│   │   │   └── databaseReadiness.js     # Pure readyState === 1 evaluation helper
│   │   ├── app.js                       # Import-safe createApp(config) Express factory
│   │   └── server.js                    # Startup sequence, DB connect, HTTP listen, shutdown
│   ├── tests/
│   │   ├── setup/test.setup.js          # Test env isolation & mock cleanup
│   │   ├── unit/                        # 6 unit test suites (98 tests)
│   │   └── integration/                 # 7 integration test suites (39 tests)
│   ├── .dockerignore                    # Docker ignore rules (node_modules, .env*, dist)
│   ├── Dockerfile.dev                   # Backend dev container (Node 24 Alpine, port 5000)
│   ├── .env.example                     # Tracked backend environment template
│   ├── eslint.config.js                 # ESLint 9 Flat Config + eslint-plugin-security
│   ├── vitest.config.js                 # Vitest + V8 coverage configuration
│   ├── package.json                     # Independent backend manifest (boardlink-backend)
│   └── package-lock.json                # Locked backend dependency tree
├── frontend/
│   ├── public/                          # Empty static directory (untracked until populated)
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/                  # Header.jsx, Footer.jsx
│   │   │   └── status/                  # StatusCard.jsx
│   │   ├── config/env.js                # VITE_API_BASE_URL validation & normalization
│   │   ├── hooks/useSystemStatus.js     # API health & MongoDB readiness state hook
│   │   ├── pages/HomePage.jsx           # Week 1 Development Status UI
│   │   ├── services/systemApi.js        # Fetch API client for /api/health & /api/ready
│   │   ├── App.jsx                      # Application root component
│   │   ├── index.css                    # Tailwind CSS v4 entrypoint & base styles
│   │   └── main.jsx                     # React 19 StrictMode root mount
│   ├── Dockerfile.dev                   # Frontend dev container (Node 24 Alpine, port 5173)
│   ├── .env.example                     # Tracked frontend environment template
│   ├── eslint.config.js                 # ESLint 10 Flat Config (React Hooks + Refresh)
│   ├── index.html                       # Document title: BoardLink
│   ├── package.json                     # Independent frontend manifest (boardlink-frontend)
│   ├── package-lock.json                # Locked frontend dependency tree
│   └── vite.config.js                   # Vite 8 + React + Tailwind v4 plugin & strict ports
├── .github/copilot-instructions.md      # GitHub Copilot repository guidelines
├── docs/                                # Architecture, API, frontend, security, QA & onboarding guides
├── .dockerignore                        # Root Docker build exclusions
├── .env.example                         # Tracked root environment template
├── .gitignore                           # Ignores node_modules, .env*, coverage, build, logs
├── docker-compose.yml                   # Multi-container dev stack (mongodb, backend, frontend)
├── package.json                         # Root delegating npm scripts
└── README.md                            # Project overview & entry point
```

---

## Prerequisites

- **Node.js:** `>=20.19.0` (`>=20.0.0` backend; `>=20.19.0` required by Vite 8 frontend; tested on `v24.14.1`)
- **npm:** `>=10.0.0` (tested on `11.11.0`)
- **Git:** Modern Git CLI (tested on `2.53.0.windows.2`)
- **MongoDB:** Local MongoDB Community Server or an authorized compatible MongoDB instance running on `127.0.0.1:27017` (tested locally on MongoDB `8.3.2`)

---

## Quick Start

### Existing Local Workspace (Current Pre-Push Workflow)
```powershell
cd BoardLink
git switch develop
npm run install:backend
npm run install:frontend
```

Create local environment files from templates **only if they do not already exist** (never overwrite configured `.env` files):

```powershell
if (-not (Test-Path backend\.env)) { Copy-Item backend\.env.example backend\.env }
if (-not (Test-Path frontend\.env)) { Copy-Item frontend\.env.example frontend\.env }
```

Ensure local MongoDB is running (`Get-Service MongoDB` on Windows), run the full-stack quality check, and start backend and frontend in separate terminals:

```powershell
npm run check:fullstack

# Terminal 1 (Backend on http://localhost:5000)
npm run dev:backend

# Terminal 2 (Frontend on http://localhost:5173)
npm run dev:frontend
```

### GitHub Clone Workflow
```powershell
git clone https://github.com/jethavah042-hash/BoardLink.git
cd BoardLink
git switch develop
npm run install:backend
npm run install:frontend
```

### Docker Compose Commands (Config Validated; Host Runtime Blocked on This Workstation)
On a host with an operational Docker Engine and WSL 2 / virtualization active:
```powershell
docker compose config --quiet
npm run docker:up       # docker compose up --build -d (mongodb internal, backend :5000, frontend :5173)
npm run docker:ps       # docker compose ps
npm run docker:logs     # docker compose logs --follow
npm run docker:down     # docker compose down (preserves mongodb-data volume)
```
> MongoDB in [`docker-compose.yml`](docker-compose.yml) runs on the internal Compose network (`mongodb://mongodb:27017/boardlink`) without publishing host port `27017`, preventing conflicts with any local MongoDB service.

---

## API Endpoints

Base URL (local development): `http://localhost:5000/api`

| Method | Endpoint | Purpose | Success / Error Codes |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Express HTTP API liveness check | `200 OK` |
| `GET` | `/api/ready` | Dynamic MongoDB readiness (`Cache-Control: no-store`) | `200 OK` / `503 Service Unavailable` |

See [`docs/api-contracts.md`](docs/api-contracts.md) for exact JSON schemas, state mappings, CORS behavior, error contracts, and `curl` examples.

---

## Development Commands

All commands run from the repository root (`package.json`). Note that `npm run dev`, `npm start`, `npm test`, `npm run lint`, and `npm run check` preserve their **backend-only** behavior, while explicit `*:frontend` and `check:fullstack` commands operate on the frontend and combined foundation:

- **Installation:** `npm run install:backend` (`npm --prefix backend ci`), `npm run install:frontend` (`npm --prefix frontend ci`)
- **Development:** `npm run dev` / `npm run dev:backend` (Nodemon on port `5000`); `npm run dev:frontend` (Vite on port `5173`)
- **Frontend Build & Preview:** `npm run build:frontend` (`vite build`), `npm run preview:frontend` (`vite preview` on port `4173`, local build check only)
- **Standard Backend Startup:** `npm start` / `npm run start:backend` (`node src/server.js`; uses configured env without forcing `NODE_ENV=production`)
- **Linting:** `npm run lint`, `npm run lint:backend` (`--max-warnings 0`), `npm run lint:fix`, `npm run lint:frontend`, `npm run lint:frontend:fix`
- **Backend Testing & Coverage:** `npm test`, `npm run test:backend`, `npm run test:unit`, `npm run test:integration`, `npm run test:watch`, `npm run test:coverage`
- **Quality Checks:** `npm run check` (backend lint + coverage), `npm run check:fullstack` (`npm run check && npm run lint:frontend && npm run build:frontend`)
- **Docker Compose:** `npm run docker:up`, `npm run docker:down`, `npm run docker:logs`, `npm run docker:ps`
- **Security Audits:** `npm run audit:production`, `npm run audit:backend`, `npm run audit:frontend`, `npm run audit:frontend:production`

See [`docs/development-workflow.md`](docs/development-workflow.md) for full script behavior, prerequisites, and troubleshooting.

---

## Testing and Quality

- **Backend Automated Suite (`npm test`):** `13` files (`6` unit, `7` integration), **`137` passed**, `0` failed, `0` skipped.
- **V8 Coverage (`npm run test:coverage`):** Statements **`94.07%`** (≥85%), Branches **`86.09%`** (≥80%), Functions **`96.29%`** (≥85%), Lines **`94.03%`** (≥85%).
- **Strict ESLint (`npm run lint` & `npm run lint:frontend`):** Exit `0`, `0` errors, `0` warnings (`15` backend `eslint-plugin-security` rules + React Hooks / Fast Refresh rules active).
- **Frontend Production Build (`npm run build:frontend`) & `npm run check:fullstack`:** Exited `0`; Vite compiled React 19 + Tailwind CSS v4 bundle cleanly.
- **Docker Compose Validation (`docker compose config --quiet`):** Exited `0` *(runtime container startup blocked on Windows host virtualization)*.
- **Database Mocking & Live Browser Checks:** Default automated tests isolate Mongoose with mocks (`db.test.js`, `readiness.api.test.js`) and never modify `boardlink`; live MongoDB (`8.3.2`) connectivity and live browser-origin CORS fetches (`http://localhost:5173` -> `http://localhost:5000/api/health` & `/api/ready`) passed with `0` console errors.

See [`docs/testing-and-qa.md`](docs/testing-and-qa.md) for detailed test matrices and [`docs/initial-verification.md`](docs/initial-verification.md) for Phase 14 verification evidence.

---

## Security

- **Environment Protection:** `backend/.env` and `.env*` are ignored by `.gitignore`; `.env.example` templates remain tracked; `env.js` validates all variables pre-startup without echoing secrets.
- **HTTP & CORS Controls:** Exact `CORS_ORIGIN` allowlist (rejects unapproved origins/wildcards with `403`, allows no-origin requests without wildcard headers, `credentials: false`, `OPTIONS` preflight `204`), Helmet v9 headers (HSTS & CSP `upgrade-insecure-requests` enabled in production, disabled for local HTTP dev), `100kb` body limits, `X-Powered-By` disabled, and production error/URI redaction.
- **Static Linting & Audits:** `eslint-plugin-security` reports `0` issues; `npm run audit:production` reports **`0` vulnerabilities**; `npm run audit:backend` reports **`2` moderate dev-only advisories** in `minimatch@10.2.6` via `nodemon@3.1.14` (`GHSA-g3hv-75wg-m249`, `GHSA-c859-jr93-m5j4`).

See [`docs/api-security.md`](docs/api-security.md) and [`docs/security-linting.md`](docs/security-linting.md) for full details and security boundaries.

---

## Documentation Index

| Document | Purpose |
| --- | --- |
| [`docs/architecture.md`](docs/architecture.md) | System architecture, Mermaid flows, request/DB lifecycles & module map |
| [`docs/api-contracts.md`](docs/api-contracts.md) | `/api/health`, `/api/ready`, CORS, error contracts & `curl` examples |
| [`docs/environment-configuration.md`](docs/environment-configuration.md) | Env variables, validation rules, defaults & URI formats |
| [`docs/api-security.md`](docs/api-security.md) | CORS policy, Helmet headers, audit findings & security limitations |
| [`docs/security-linting.md`](docs/security-linting.md) | ESLint 9 Flat Config, `eslint-plugin-security` rules & lint workflow |
| [`docs/testing-and-qa.md`](docs/testing-and-qa.md) | Vitest, Supertest, V8 coverage thresholds & QA verification results |
| [`docs/development-workflow.md`](docs/development-workflow.md) | Root npm scripts reference, onboarding flow & troubleshooting |
| [`docs/developer-onboarding.md`](docs/developer-onboarding.md) | Step-by-step setup, MongoDB checks, Git workflow & troubleshooting table |
| [`docs/frontend-setup.md`](docs/frontend-setup.md) | Phase 3 React 19, Vite 8, Tailwind CSS v4 & API client setup guide |
| [`docs/frontend-handoff.md`](docs/frontend-handoff.md) | **Ready** — Complete handoff contract, UI scope & safety rules for GitHub Copilot |
| [`docs/copilot-frontend-prompt.md`](docs/copilot-frontend-prompt.md) | Copy-paste GitHub Copilot implementation prompt for Week 1 UI |
| [`.github/copilot-instructions.md`](.github/copilot-instructions.md) | Repository-wide coding rules & boundaries read automatically by Copilot |
| [`docs/initial-verification.md`](docs/initial-verification.md) | Phase 14 independent backend verification, QA evidence & blocker register |
| [`docs/week-1-status.md`](docs/week-1-status.md) | Original Week 1 traceability matrix, 15-phase progress & blockers |

---

## Known Limitations

1. **Docker Host Runtime Limitation (Phase 10):** Docker development configuration has been implemented and Compose syntax validation has passed. Container runtime verification is currently blocked by a Windows host virtualization issue affecting WSL 2 and Docker Desktop. The application has been successfully verified using the local Node.js and MongoDB development environment.
2. **Backend Development Dependency Advisories:** `npm run audit:backend` reports `2` moderate dev-only advisories in transitive `minimatch@10.2.6` via `nodemon@3.1.14` (`npm run audit:production`, `npm run audit:frontend`, and `npm run audit:frontend:production` report `0` vulnerabilities).
3. **Platform & Scope Boundaries:** Verified on Windows only (Linux/macOS reviewed by design); authentication, authorization, RBAC, rate limiting, and TLS termination are outside Week 1 scope.
