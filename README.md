# BoardLink

Week 1 MERN stack repository initialization, Express.js API foundation, MongoDB connectivity, security configuration, linting, automated testing, and developer workflow infrastructure for **BoardLink**.

---

## Project Overview

This repository establishes the **Week 1 development foundation** for BoardLink. The currently implemented scope covers:

- Repository initialization and `main` / `develop` branch workflow
- Modular Express.js ES Module API skeleton (`createApp` factory + `server.js` lifecycle)
- MongoDB connectivity via Mongoose (`boardlink` database) with fail-fast startup and graceful shutdown
- Centralized environment configuration and validation (`NODE_ENV`, `PORT`, `MONGODB_URI`, `CORS_ORIGIN`)
- Environment-driven CORS allowlist and Helmet HTTP security headers
- Strict ESLint 9 Flat Config + `eslint-plugin-security` static analysis
- Vitest + Supertest automated unit/integration testing and V8 code coverage
- Root delegating npm scripts for reproducible installation, execution, and quality checks

> Frontend UI development is intentionally excluded from backend setup and will be implemented separately using GitHub Copilot after frontend framework confirmation.

---

## Current Project Status

| Area | Status | Details |
| --- | --- | --- |
| Backend Foundation & API | **Completed locally** | Express skeleton, `/api/health`, `/api/ready`, MongoDB connection, env validation, CORS & Helmet |
| Security Linting & Automated QA | **Completed locally** | `0` ESLint errors/warnings (`15` security rules); `137/137` Vitest/Supertest tests; V8 thresholds met |
| Root Developer Workflow | **Completed locally** | `17` delegating scripts in root [`package.json`](package.json) (backend-only scope) |
| Initial Backend Verification | **Completed locally** | Independent Phase 14 backend QA passed ([`docs/initial-verification.md`](docs/initial-verification.md)); full-stack pending |
| Frontend Framework & UI | **Blocked / Pending** | Original requirement states `React JS 14`; awaiting mentor clarification before Phase 3 & Copilot UI |
| Docker Development Setup | **Blocked / Pending** | Docker Desktop & Docker Compose not yet installed on the development machine (Phase 10) |
| GitHub Push & Pull Request #1 | **Pending** | All work committed locally on `develop`; remote push and PR #1 held until UI & final QA |

See [`docs/week-1-status.md`](docs/week-1-status.md) for the complete requirement traceability matrix and 15-phase progress tracker, and [`docs/initial-verification.md`](docs/initial-verification.md) for Phase 14 backend QA results.

---

## Technology Stack

| Component | Package / Technology | Version / Status |
| --- | --- | --- |
| Runtime | Node.js | `>=20.0.0` required (tested on `v24.14.1`) |
| Package Manager | npm | `>=10.0.0` required (tested on `11.11.0`) |
| Web Framework | Express.js (`express`) | `5.3.0` |
| Database & ODM | MongoDB / Mongoose (`mongoose`) | MongoDB `8.3.2` / `mongoose@9.13.5` |
| Environment Config | `dotenv` + custom validator | `18.0.10` |
| CORS & Security Headers | `cors` / `helmet` | `2.8.6` / `9.0.0` |
| Dev Auto-Reload | `nodemon` | `3.1.14` (devDependency) |
| Linting & Security | `eslint`, `@eslint/js`, `eslint-plugin-security`, `globals` | `9.39.5` / `9.39.5` / `4.2.1` / `17.15.0` |
| Testing & Coverage | `vitest`, `supertest`, `@vitest/coverage-v8` | `5.1.2` / `7.3.2` / `5.1.2` |
| Version Control | Git | `2.53.0.windows.2` (`main` & `develop` local branches) |
| Frontend Framework | React (`React JS 14` requirement) & Tailwind CSS | **Pending** mentor confirmation (Phase 3) |
| Containers | Docker & Docker Compose | **Pending** Docker Desktop installation (Phase 10) |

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
│   ├── .env.example                     # Tracked backend environment template
│   ├── eslint.config.js                 # ESLint 9 Flat Config + eslint-plugin-security
│   ├── vitest.config.js                 # Vitest + V8 coverage configuration
│   ├── package.json                     # Independent backend manifest (boardlink-backend)
│   └── package-lock.json                # Locked backend dependency tree
├── frontend/                            # Empty on disk (not tracked by Git; pending Phase 3)
├── docs/                                # Architecture, API, security, QA & onboarding guides
├── .env.example                         # Tracked root environment template
├── .gitignore                           # Ignores node_modules, .env*, coverage, build, logs
├── package.json                         # Root delegating npm scripts
└── README.md                            # Project overview & entry point
```

---

## Prerequisites

- **Node.js:** `>=20.0.0` (tested on `v24.14.1`)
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
```

Create `backend/.env` from `backend/.env.example` **only if it does not already exist** (do not overwrite an existing configured `.env` file):

```powershell
if (-not (Test-Path backend\.env)) { Copy-Item backend\.env.example backend\.env }
```

Ensure local MongoDB is running (`Get-Service MongoDB` on Windows), then validate and start the backend:

```powershell
npm run check
npm run dev
```

### Future GitHub Clone Workflow (Applicable After Authorized Initial Push)
```powershell
git clone https://github.com/jethavah042-hash/BoardLink.git
cd BoardLink
git switch develop
npm run install:backend
```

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

All commands run from the repository root (`package.json`) and currently operate on the **backend** only:

- **Installation:** `npm run install:backend` (`npm --prefix backend ci`)
- **Development:** `npm run dev` / `npm run dev:backend` (Nodemon on port `5000`)
- **Standard Startup:** `npm start` / `npm run start:backend` (`node src/server.js`; uses configured env without forcing `NODE_ENV=production`)
- **Linting:** `npm run lint`, `npm run lint:backend` (`--max-warnings 0`), `npm run lint:fix`
- **Testing:** `npm test`, `npm run test:backend`, `npm run test:unit`, `npm run test:integration`, `npm run test:watch`
- **Coverage:** `npm run test:coverage`
- **Quality Check:** `npm run check` (`npm run lint && npm run test:coverage`; excludes `audit:backend`)
- **Security Audits:** `npm run audit:production`, `npm run audit:backend`

See [`docs/development-workflow.md`](docs/development-workflow.md) for full script behavior, prerequisites, and troubleshooting.

---

## Testing and Quality

- **Automated Suite (`npm test`):** `13` files (`6` unit, `7` integration), **`137` passed**, `0` failed, `0` skipped.
- **V8 Coverage (`npm run test:coverage`):** Statements **`94.07%`** (≥85%), Branches **`86.09%`** (≥80%), Functions **`96.29%`** (≥85%), Lines **`94.03%`** (≥85%).
- **Strict ESLint (`npm run lint`):** Exit `0`, `0` errors, `0` warnings (`15` `eslint-plugin-security` rules active).
- **Database Mocking vs. Live Checks:** Default automated tests isolate Mongoose with mocks (`db.test.js`, `readiness.api.test.js`) and never modify `boardlink`; live MongoDB (`8.3.2`) connectivity is verified separately via `mongosh` and live smoke checks (`npm run dev`, `npm start`, `curl.exe -i`).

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
| [`docs/frontend-handoff.md`](docs/frontend-handoff.md) | **Draft** integration contract & safety boundaries for GitHub Copilot |
| [`docs/initial-verification.md`](docs/initial-verification.md) | Phase 14 independent backend verification, QA evidence & blocker register |
| [`docs/week-1-status.md`](docs/week-1-status.md) | Original Week 1 traceability matrix, 15-phase progress & blockers |

---

## Known Limitations

1. **Frontend Framework & UI Pending (Phase 3):** Awaiting mentor confirmation on `React JS 14`; `frontend/` is empty.
2. **Docker Runtime Pending (Phase 10):** Docker Desktop and Docker Compose are not installed on this workstation.
3. **Full-Stack Verification Pending (Phase 14):** Independent backend verification is complete (`0` backend defects); full-stack integration, browser CORS, and containerized startup remain pending Phases 3, 10, and Copilot UI.
4. **Platform & Scope Boundaries:** Verified on Windows only (Linux/macOS reviewed by design); authentication, authorization, RBAC, rate limiting, and TLS termination are outside Week 1 scope.
