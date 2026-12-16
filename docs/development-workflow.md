# BoardLink – Root Development Workflow Guide

**Project:** BoardLink  
**Root Manifest:** [`package.json`](../package.json)  
**Backend Manifest:** [`backend/package.json`](../backend/package.json)

---

## 1. Workflow Overview

BoardLink uses an independent backend package (`boardlink-backend@0.1.0` inside `backend/`) without npm workspace hoisting or conflicting root lockfiles. Root npm scripts in [`package.json`](../package.json) delegate cleanly via `npm --prefix backend ...`, providing a single entry point for dependency installation, backend development, standard startup, strict linting, unit/integration testing, V8 coverage, centralized quality checks, and security audits.

> **Current Backend-Only Scope:** Phase 3 (Frontend Initialization) and Phase 10 (Docker Development Setup) are still pending. Therefore, `npm run dev`, `npm start`, `npm test`, and `npm run check` currently operate on the **backend** only.

---

## 2. Prerequisites & Repository Structure

- **Node.js:** `>=20.0.0` (verified on `v24.14.1`)
- **npm:** `>=10.0.0` (verified on `11.11.0`)
- **MongoDB Community Server:** `8.3.2` running locally on `127.0.0.1:27017` (`boardlink` database)

```text
BoardLink/
├── backend/                   # Independent backend Express + Mongoose package
│   ├── src/                   # API source modules (config, controllers, middleware, routes, utils)
│   ├── tests/                 # Vitest unit & Supertest integration tests
│   ├── eslint.config.js       # ESLint 9 Flat Config + eslint-plugin-security
│   ├── vitest.config.js       # Vitest + V8 coverage thresholds
│   ├── .env                   # Local backend env file (gitignored)
│   ├── .env.example           # Tracked backend env template
│   ├── package.json
│   └── package-lock.json
├── frontend/                  # Reserved (uninitialized; pending Phase 3 confirmation)
├── docs/                      # API, security, env, linting, QA & workflow docs
├── .env.example               # Tracked root env template
├── .gitignore                 # Ignores node_modules, .env*, coverage, build, logs
├── package.json               # Root delegating scripts (no dependencies, no workspaces)
└── README.md
```

---

## 3. New Developer Onboarding Workflow

```powershell
# 1. Install exact locked backend dependencies (reproducible npm ci)
npm run install:backend

# 2. Configure local environment variables (copy template; never commit .env)
Copy-Item backend\.env.example backend\.env

# 3. Verify local MongoDB service is running on 127.0.0.1:27017
Get-Service -Name "*mongo*"

# 4. Run centralized quality gate (strict ESLint + full Vitest suite with coverage)
npm run check

# 5. Start backend development server on http://localhost:5000
npm run dev
```

Verify running endpoints:
- `http://localhost:5000/api/health` → `200 OK`
- `http://localhost:5000/api/ready` → `200 OK` (`database: "connected"`, `Cache-Control: no-store`)

---

## 4. Root npm Script Reference

| Root Command | Delegates To | Purpose | Current Scope |
| --- | --- | --- | --- |
| `npm run install:backend` | `npm --prefix backend ci` | Reproducible install from `backend/package-lock.json` | Backend only |
| `npm run dev` | `npm run dev:backend` | Development server with Nodemon auto-reload | Backend only |
| `npm run dev:backend` | `npm --prefix backend run dev` | Explicit backend Nodemon dev server | Backend |
| `npm start` | `npm run start:backend` | Standard `node src/server.js` startup (uses active env; does not force `NODE_ENV=production`) | Backend only |
| `npm run start:backend` | `npm --prefix backend run start` | Explicit standard Node.js backend startup | Backend |
| `npm run lint` | `npm --prefix backend run lint` | Strict ESLint + security check (`--max-warnings 0`) | Backend |
| `npm run lint:backend` | `npm --prefix backend run lint` | Explicit backend strict lint check | Backend |
| `npm run lint:fix` | `npm --prefix backend run lint:fix` | Safe ESLint auto-fix (`--fix --max-warnings 0`) | Backend |
| `npm test` | `npm --prefix backend test` | Run complete Vitest suite once (`137` tests) | Backend only |
| `npm run test:backend` | `npm --prefix backend test` | Explicit backend Vitest suite | Backend |
| `npm run test:unit` | `npm --prefix backend run test:unit` | Run unit tests (`6` files, `98` tests) | Backend |
| `npm run test:integration` | `npm --prefix backend run test:integration` | Run Supertest/lifecycle integration tests (`7` files, `39` tests) | Backend |
| `npm run test:watch` | `npm --prefix backend run test:watch` | Interactive Vitest watch mode (requires interactive TTY to quit with `q`) | Backend |
| `npm run test:coverage` | `npm --prefix backend run test:coverage` | Full suite + V8 coverage (`text`, `html`, `json-summary`, `json`) | Backend |
| `npm run audit:production` | `npm --prefix backend audit --omit=dev` | Production runtime dependency vulnerability check | Backend |
| `npm run audit:backend` | `npm --prefix backend audit` | Full production + dev dependency vulnerability audit | Backend |
| `npm run check` | `npm run lint && npm run test:coverage` | Centralized quality gate (stops on lint error/warning; runs full coverage suite) | Backend only |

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
- **MongoDB Connection Failure:** Confirm Windows service `MongoDB` is running (`Get-Service -Name "*mongo*"`) and `MONGODB_URI=mongodb://127.0.0.1:27017/boardlink` is set in `backend/.env`.
- **Environment Validation Failure:** Verify `NODE_ENV` (`development | test | production`), `PORT` (`1–65535`), `MONGODB_URI`, and exact `CORS_ORIGIN` entries (no `*` or trailing `/`) per [`docs/environment-configuration.md`](environment-configuration.md).

---

## 8. Future Full-Stack & Docker Roadmap (Not Yet Implemented)

Once Phase 3 (Frontend Initialization) and Phase 10 (Docker Development Setup) are completed and approved, root `package.json` may be extended with:
- **Future Frontend Scripts:** `install:frontend`, `dev:frontend`, `build:frontend`, `lint:frontend`
- **Future Full-Stack Scripts:** `dev:all`, `install:all`, `build`
- **Future Docker Scripts:** `docker:up`, `docker:down`, `docker:logs`

*(These commands are intentionally omitted until frontend and Docker files exist.)*
