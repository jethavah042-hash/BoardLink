# BoardLink – Root Development Workflow Guide

**Project:** BoardLink  
**Root Manifest:** [`package.json`](../package.json)  
**Backend Manifest:** [`backend/package.json`](../backend/package.json)  
**Frontend Manifest:** [`frontend/package.json`](../frontend/package.json)

---

## 1. Workflow Overview

BoardLink keeps `backend/` (`boardlink-backend@0.1.0`) and `frontend/` (`boardlink-frontend@0.1.0`) as independent npm packages without workspace hoisting or conflicting root lockfiles. Root npm scripts in [`package.json`](../package.json) delegate cleanly via `npm --prefix backend ...` and `npm --prefix frontend ...`.

> **Important Script Convention:** Existing commands (`npm run dev`, `npm start`, `npm test`, `npm run lint`, and `npm run check`) remain **backend-only** to avoid breaking backend workflow expectations. Use `npm run dev:frontend`, `npm run lint:frontend`, `npm run build:frontend`, `npm run check:fullstack`, and `npm run docker:up` / `docker:down` / `docker:logs` / `docker:ps` for frontend, full-stack, and Compose workflows. Note: Docker Compose runtime is blocked on this Windows workstation due to a host virtualization issue.

---

## 2. Prerequisites & Repository Structure

- **Node.js:** `>=20.19.0` (`>=20.0.0` backend; `>=20.19.0` required by Vite 8 frontend; tested on `v24.14.1`)
- **npm:** `>=10.0.0` (tested on `11.11.0`)
- **MongoDB Community Server:** Local MongoDB service running on `127.0.0.1:27017` (`boardlink` database, tested on `8.3.2`)

```text
BoardLink/
├── backend/                   # Independent Express + Mongoose package
│   ├── src/                   # API source modules (config, controllers, middleware, routes, utils)
│   ├── tests/                 # Vitest unit & Supertest integration tests
│   ├── eslint.config.js       # ESLint 9 Flat Config + eslint-plugin-security
│   ├── vitest.config.js       # Vitest + V8 coverage thresholds
│   ├── .env                   # Local backend env file (gitignored)
│   ├── .env.example           # Tracked backend env template
│   ├── package.json
│   └── package-lock.json
├── frontend/                  # Independent React 19 + Vite 8 + Tailwind CSS v4 package
│   ├── src/                   # config/env.js, services/systemApi.js, placeholder App.jsx
│   ├── eslint.config.js       # ESLint 10 Flat Config (React Hooks + React Refresh)
│   ├── vite.config.js         # Vite + Tailwind v4 plugin & strict port 5173
│   ├── .env                   # Local frontend env file (gitignored)
│   ├── .env.example           # Tracked frontend env template
│   ├── package.json
│   └── package-lock.json
├── docs/                      # Architecture, API, frontend, security, QA & workflow docs
├── .env.example               # Tracked root env template
├── .gitignore                 # Ignores node_modules, .env*, coverage, dist, logs
├── package.json               # Root delegating scripts (no dependencies, no workspaces)
└── README.md
```

---

## 3. New Developer Onboarding Workflow

See [`docs/developer-onboarding.md`](developer-onboarding.md) and [`docs/frontend-setup.md`](frontend-setup.md) for prerequisite checks, MongoDB verification, and Git workflow details.

```powershell
# 1. Install exact locked backend and frontend dependencies (reproducible npm ci)
npm run install:backend
npm run install:frontend

# 2. Configure local environment variables (copy templates if missing; never overwrite .env)
if (-not (Test-Path backend\.env)) { Copy-Item backend\.env.example backend\.env }
if (-not (Test-Path frontend\.env)) { Copy-Item frontend\.env.example frontend\.env }

# 3. Verify local MongoDB service is running on 127.0.0.1:27017
Get-Service MongoDB

# 4. Run full-stack foundation quality gate (backend lint/coverage + frontend lint/build)
npm run check:fullstack

# 5. Start backend and frontend dev servers in two separate terminals
# Terminal 1: npm run dev:backend  (http://localhost:5000)
# Terminal 2: npm run dev:frontend (http://localhost:5173)
```

Verify running endpoints:
- `http://localhost:5000/api/health` → `200 OK`
- `http://localhost:5000/api/ready` → `200 OK` (`database: "connected"`, `Cache-Control: no-store`)

---

## 4. Root npm Script Reference (`30` Scripts)

| Root Command | Purpose & Execution Behavior | Prerequisites | Long-Running | MongoDB | Modifies Files | Exit Behavior |
| --- | --- | --- | --- | --- | --- | --- |
| `npm run docker:up` | Runs `docker compose up --build -d` (MongoDB internal, backend `:5000`, frontend `:5173`) | Operational Docker Engine & Compose | No (detached) | Container | No (creates volume) | `0` when engine active; blocked on this host |
| `npm run docker:down` | Runs `docker compose down` (preserves `mongodb-data` volume) | Operational Docker Engine | No | No | No | `0` on clean stop |
| `npm run docker:logs` | Streams `docker compose logs --follow` | Running Compose containers | Yes | No | No | `Ctrl+C` to stop tailing |
| `npm run docker:ps` | Lists Compose container status (`docker compose ps`) | Operational Docker Engine | No | No | No | `0` when engine responds |
| `npm run install:backend` | Runs `npm --prefix backend ci` for reproducible locked install | `backend/package-lock.json`, no locks on `backend/node_modules` | No | No | Yes (replaces `backend/node_modules`) | `0` on success; non-zero on error |
| `npm run install:frontend` | Runs `npm --prefix frontend ci` for reproducible locked frontend install | `frontend/package-lock.json`, no locks on `frontend/node_modules` | No | No | Yes (replaces `frontend/node_modules`) | `0` on success; non-zero on error |
| `npm run dev` | Alias for `npm run dev:backend` (backend only) | Installed deps, `backend/.env`, MongoDB running | Yes | Yes | No | Stays running until `Ctrl+C` (`1` on startup fail) |
| `npm run dev:backend` | Starts backend via Nodemon auto-reload (`nodemon src/server.js`) | Installed deps, `backend/.env`, MongoDB running | Yes | Yes | No | Stays running until `Ctrl+C` (`1` on startup fail) |
| `npm run dev:frontend` | Starts Vite frontend dev server (`http://localhost:5173`, `strictPort: true`) | Frontend deps, `frontend/.env` | Yes | No | No | Stays running until `Ctrl+C` (`1` on port conflict) |
| `npm run build:frontend` | Compiles production frontend bundle into `frontend/dist/` (`vite build`) | Frontend deps, `frontend/.env` | No | No | Yes (writes `frontend/dist/`) | `0` on build success; non-zero on failure |
| `npm run preview:frontend` | Serves local `frontend/dist/` build on `http://localhost:4173` (`vite preview`, non-prod check) | Prior `build:frontend` | Yes | No | No | Stays running until `Ctrl+C` (`1` on failure) |
| `npm start` | Alias for `npm run start:backend` (uses active env; does not force `NODE_ENV=production`) | Installed deps, `backend/.env`, MongoDB running | Yes | Yes | No | Stays running until `Ctrl+C` (`1` on startup fail) |
| `npm run start:backend` | Starts backend directly with `node src/server.js` | Installed deps, `backend/.env`, MongoDB running | Yes | Yes | No | Stays running until `Ctrl+C` (`1` on startup fail) |
| `npm run lint` | Runs strict backend ESLint + security lint (`--max-warnings 0`) | Backend devDeps | No | No | No | `0` if 0 errors & 0 warnings; `1` otherwise |
| `npm run lint:backend` | Explicit backend strict lint alias | Backend devDeps | No | No | No | `0` if 0 errors & 0 warnings; `1` otherwise |
| `npm run lint:fix` | Applies safe backend ESLint `--fix` then checks `--max-warnings 0` | Backend devDeps | No | No | Yes (if fixable lint issues exist) | `0` when clean; `1` on remaining issues |
| `npm run lint:frontend` | Runs strict frontend ESLint (`--max-warnings 0`) | Frontend devDeps | No | No | No | `0` if 0 errors & 0 warnings; `1` otherwise |
| `npm run lint:frontend:fix` | Applies safe frontend ESLint `--fix` | Frontend devDeps | No | No | Yes (if fixable lint issues exist) | `0` when clean; `1` on remaining issues |
| `npm test` | Alias for `npm run test:backend` (backend Vitest tests only) | Backend devDeps | No | No | No | `0` when all `137` tests pass; `1` on failure |
| `npm run test:backend` | Executes complete backend Vitest suite once (`vitest run`) | Backend devDeps | No | No | No | `0` when all `137` tests pass; `1` on failure |
| `npm run test:unit` | Runs 6 isolated backend unit suites (`98` tests) | Backend devDeps | No | No | No | `0` when all pass; `1` on failure |
| `npm run test:integration` | Runs 7 backend Supertest & lifecycle suites (`39` tests) | Backend devDeps | No | No | No | `0` when all pass; `1` on failure |
| `npm run test:watch` | Launches interactive backend Vitest watch mode | Backend devDeps, interactive TTY | Yes | No | No | Interactive (`q` or `Ctrl+C` to quit) |
| `npm run test:coverage` | Runs all 13 backend suites with V8 coverage & thresholds | Backend devDeps | No | No | Yes (writes `backend/coverage/`) | `0` if tests & thresholds pass; `1` otherwise |
| `npm run audit:backend` | Runs full `npm --prefix backend audit` (prod + dev) | `backend/package-lock.json`, network | No | No | No | `0` if 0 vulns; currently `1` (2 moderate dev advisories) |
| `npm run audit:production` | Runs `npm --prefix backend audit --omit=dev` (prod only) | `backend/package-lock.json`, network | No | No | No | `0` (currently 0 prod vulnerabilities); `1` if vulns |
| `npm run audit:frontend` | Runs full `npm --prefix frontend audit` (prod + dev) | `frontend/package-lock.json`, network | No | No | No | `0` (currently 0 vulnerabilities); `1` if vulns |
| `npm run audit:frontend:production` | Runs `npm --prefix frontend audit --omit=dev` (prod only) | `frontend/package-lock.json`, network | No | No | No | `0` (currently 0 vulnerabilities); `1` if vulns |
| `npm run check` | Runs `npm run lint && npm run test:coverage` (backend quality gate; excludes audits) | Backend devDeps | No | No | Yes (writes `backend/coverage/`) | `0` if lint, tests, and coverage pass; `1` on first failure |
| `npm run check:fullstack` | Runs `npm run check && npm run lint:frontend && npm run build:frontend` (excludes browser/Docker tests) | Backend + Frontend devDeps | No | No | Yes (`backend/coverage/`, `frontend/dist/`) | `0` if backend QA, frontend lint & frontend build pass; `1` otherwise |

> **Important Note on `npm run check`:** `npm run check` intentionally excludes `npm run audit:backend` while known development-only `minimatch` advisories remain unresolved, so **`npm run check` passing does not guarantee zero dependency vulnerabilities**. Run `npm run audit:production` and `npm run audit:backend` separately.

---

## 5. Verification, Coverage & Quality Gate Results (Windows)

- **Reproducible Install (`npm run install:backend`):** Installed `273` packages from `backend/package-lock.json` (`exit 0`); zero root `node_modules/` or `package-lock.json` created.
- **Root Lint (`npm run lint`, `npm run lint:backend`):** Exit `0`, `0` errors, `0` warnings.
- **Root Tests (`npm run test:unit`, `npm run test:integration`, `npm run test:backend`, `npm test`):** `6` unit files (`98` tests) + `7` integration files (`39` tests) = **`137` passed**, `0` failed, `0` skipped (`exit 0`).
- **Watch Mode (`npm run test:watch`):** Verified starting Vitest watch mode and discovering all `13` test files (`Ctrl+C` or `q` exits in an interactive terminal; non-interactive shells require process termination).
- **Root Coverage (`npm run test:coverage`) & Quality Gate (`npm run check`):** Exit `0`; Statements `94.07%` (≥85%), Branches `86.09%` (≥80%), Functions `96.29%` (≥85%), Lines `94.03%` (≥85%). Reports written to `backend/coverage/` (`index.html`, `coverage-summary.json`, gitignored).
- **Negative Quality Gates (`npm run check`):**
  - Harmless temporary lint error: lint stage exited `1`, coverage stage did **not** execute (`exit 1`), fixture removed.
  - Harmless temporary failing test assertion: lint stage passed, Vitest stage exited `1` (`exit 1`), fixture removed.
  - Recovery `npm run check`: Exit `0`, `137/137` passed.
- **Security Audits:**
  - `npm run audit:production`: `found 0 vulnerabilities` (exit `0`).
  - `npm run audit:backend`: `2 moderate severity vulnerabilities` (exit `1`) in dev-only `minimatch@10.2.6` (`GHSA-g3hv-75wg-m249`, `GHSA-c859-jr93-m5j4`) via `nodemon@3.1.14`. (`eslint@9.39.5` is the `9.x` `maintenance` tag.)

---

## 6. Cross-Platform Design & Windows Notes

- **Cross-Platform Script Design:** All scripts in [`package.json`](../package.json) use `npm --prefix backend` and standard `&&` chaining without Unix-only tools (`rm -rf`), Windows paths, or shell-specific syntax. *(Runtime execution was verified on Windows; Linux/macOS shells were reviewed by design and not executed on those OSes.)*
- **Windows Shutdown:** Press `Ctrl+C` in an interactive terminal to stop `npm run dev` / `npm start` / `npm run test:watch`. Note that automated Windows `taskkill` or `childProcess.kill('SIGTERM')` terminates processes externally rather than delivering POSIX signals.

---

## 7. Common Troubleshooting

- **Port `5000` Conflict (`EADDRINUSE`):** Check listening processes (`Get-NetTCPConnection -LocalPort 5000`), stop the conflicting backend instance, or configure another `PORT` in `backend/.env`. Never run `npm run dev` and `npm start` simultaneously on port `5000`.
- **MongoDB Connection Failure:** Confirm local MongoDB service is running (`Get-Service MongoDB` on Windows) and `MONGODB_URI=mongodb://127.0.0.1:27017/boardlink` is set in `backend/.env`.
- **Environment Validation Failure:** Verify `NODE_ENV` (`development | test | production`), `PORT` (`1–65535`), `MONGODB_URI`, and exact `CORS_ORIGIN` entries (no `*` or trailing `/`) per [`docs/environment-configuration.md`](environment-configuration.md).

---

## 8. Docker Runtime Note & Optional Future Scripts

Docker configuration (`docker-compose.yml`, `backend/Dockerfile.dev`, `frontend/Dockerfile.dev`, `.dockerignore`) and `docker:*` root scripts are implemented and `docker compose config --quiet` passes. Container runtime verification remains blocked by a Windows host virtualization issue affecting WSL 2 and Docker Desktop; local development uses separate terminals (`npm run dev:backend` and `npm run dev:frontend`) against local MongoDB `8.3.2`. A combined `dev:all` process runner may be considered in future weeks if required.
