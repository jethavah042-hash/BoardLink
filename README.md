# BoardLink

Week 1 repository initialization, backend API skeleton, health/readiness endpoints, MongoDB connectivity, and development infrastructure for the **BoardLink** project.

## Current Status

- **Phase 1 (Workspace Inspection):** Completed
- **Phase 2 (Repository Initialization):** Completed
- **Phase 3 (Frontend Initialization):** Pending mentor confirmation of the frontend framework version (`React JS 14` ambiguity)
- **Phase 4 (Express API Skeleton):** Completed and verified
- **Phase 5 (Health and Readiness APIs):** Completed and verified
- **Phase 6 (MongoDB Connection):** Completed and verified
- **Phase 7 (Environment Configuration & Validation):** Completed and verified
- **Phase 8 (CORS Configuration and API Security):** Completed and verified
- **Phase 9 (ESLint & Security Linting):** Completed and verified
- **Phase 10 (Docker Development Setup):** Pending Docker Desktop installation & frontend framework confirmation
- **Phase 11 (Unit Testing and Quality Assurance):** Completed and verified
- **Phase 12 (Root Development Scripts & Workflow):** Completed and verified

> Frontend UI development is intentionally excluded during Week 1 setup and will be handled separately using GitHub Copilot after framework initialization.

## Phase 12 Objective

Provide a centralized, cross-platform developer workflow via root [`package.json`](package.json) npm scripts (`npm --prefix backend ...`) for reproducible dependency installation, backend startup, strict ESLint checking, Vitest unit/integration testing, V8 code coverage, centralized quality gating (`npm run check`), and dependency security audits—without introducing npm workspaces, root dependencies, or conflicting root lockfiles.

## Technology Stack & Installed Versions

Verified on **Node.js `v24.14.1`**, **npm `11.11.0`**, and **MongoDB Server `8.3.2`** (`backend/package.json` & `backend/package-lock.json`, independent backend package):

### Backend Dependencies
- `express`: `5.3.0`
- `mongoose`: `9.13.5`
- `dotenv`: `18.0.10`
- `cors`: `2.8.6`
- `helmet`: `9.0.0`

### Backend DevDependencies
- `nodemon`: `3.1.14`
- `eslint`: `9.39.5` *(note: npm emits an end-of-support deprecation warning for `eslint@9.39.5`)*
- `@eslint/js`: `9.39.5`
- `eslint-plugin-security`: `4.2.1`
- `globals`: `17.15.0`
- `vitest`: `5.1.2`
- `supertest`: `7.3.2`
- `@vitest/coverage-v8`: `5.1.2`

### Local Database Prerequisite
- **MongoDB Community Server:** `8.3.2` running as Windows service `MongoDB` on `127.0.0.1:27017`
- **MongoDB Shell:** `E:\Mongodb\mongosh\mongosh.exe`
- **Development Database:** `boardlink` (`0` collections created during Week 1)

### Frontend
- Pending mentor confirmation (`React JS 14` requirement vs. React 19 + Vite + Tailwind CSS or Next.js 14)

## Repository & Backend Folder Structure

```text
BoardLink/
├── frontend/                              # Frontend workspace (pending Phase 3 initialization)
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── cors.js                    # Environment-driven CORS allowlist & preflight config
│   │   │   ├── db.js                      # Mongoose connectDB / disconnectDB & lifecycle events
│   │   │   └── env.js                     # Centralized dotenv loading & env validation
│   │   ├── controllers/
│   │   │   └── health.controller.js       # GET /api/health and /api/ready handlers
│   │   ├── middleware/
│   │   │   ├── error.middleware.js        # Centralized 4-arg Express error handler (incl. 403 CORS)
│   │   │   ├── notFound.middleware.js     # Unmatched route 404 JSON handler
│   │   │   └── security.middleware.js     # Environment-aware Helmet v9 security headers
│   │   ├── models/                        # Reserved (empty during Week 1)
│   │   ├── routes/
│   │   │   ├── health.routes.js           # Health & readiness route definitions
│   │   │   └── index.js                   # Centralized API router mounted at /api
│   │   ├── services/                      # Reserved (empty during Week 1)
│   │   ├── utils/
│   │   │   ├── apiResponse.js             # Standardized sendSuccess / sendError helpers
│   │   │   └── databaseReadiness.js       # Pure readyState === 1 evaluation helper
│   │   ├── app.js                         # Pure Express app config (no listen / no DB)
│   │   └── server.js                      # Startup sequence, PORT/URI checks, shutdown
│   ├── tests/
│   │   ├── setup/test.setup.js            # Test env isolation & mock/spy cleanup
│   │   ├── unit/                          # Unit tests (config, middleware, utils)
│   │   └── integration/                   # Supertest API, CORS, Helmet & lifecycle tests
│   ├── eslint.config.js                   # ESLint 9 Flat Config + eslint-plugin-security
│   ├── vitest.config.js                   # Vitest + V8 coverage configuration
│   ├── .env                               # Local environment file (gitignored)
│   ├── .env.example                       # Tracked backend environment template
│   ├── package-lock.json
│   └── package.json
├── docs/
│   ├── api-contracts.md                   # Health/readiness, CORS & error API contracts
│   ├── api-security.md                    # CORS, Helmet headers & security boundaries
│   ├── development-workflow.md            # Root npm scripts, onboarding & troubleshooting
│   ├── environment-configuration.md       # Environment variable validation & rules
│   ├── security-linting.md                # ESLint Flat Config & security linting guide
│   └── testing-and-qa.md                  # Vitest, Supertest, coverage & QA guide
├── .env.example                           # Root environment variable template
├── .gitignore                             # Git ignore rules (.env* ignored, .env.example tracked)
├── package.json                           # Root delegating scripts (no workspaces/deps)
└── README.md                              # Project documentation
```

## Environment Configuration & URI Compatibility

See [`docs/environment-configuration.md`](docs/environment-configuration.md) for complete validation rules and multi-origin `CORS_ORIGIN` syntax.

Copy `backend/.env.example` to `backend/.env` for local backend execution. `backend/src/config/env.js` (`getEnvConfig()`) loads `backend/.env` quietly without overriding pre-set process variables and validates all configuration **before** MongoDB connection or HTTP startup:

- **`NODE_ENV`:** `development`, `test`, or `production` (defaults to `development` if omitted).
- **`PORT`:** Integer `1–65535` (defaults to `5000` if omitted).
- **`MONGODB_URI`:** Required `mongodb://` or `mongodb+srv://` URI (shared validator `validateMongoUri()` reused by `db.js`).
- **`CORS_ORIGIN`:** Required single or comma-separated exact `http://` / `https://` origins (wildcards `*`, paths, queries, and trailing slashes are rejected).

- **Local Development URI:** `MONGODB_URI=mongodb://127.0.0.1:27017/boardlink`
- **Future Docker Compose URI:** `MONGODB_URI=mongodb://mongodb:27017/boardlink` *(not yet verified; Docker Desktop pending)*
- **Future MongoDB Atlas URI Format:** `MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-host>/boardlink` *(placeholder format only; never commit real credentials)*

## MongoDB Connection Architecture & Lifecycle

- **`connectDB(uri)` (`backend/src/config/db.js`):**
  - Validates that `MONGODB_URI` is present, non-empty, and uses a `mongodb://` or `mongodb+srv://` scheme without hardcoding hosts or credentials.
  - Configures `serverSelectionTimeoutMS: 5000` and `connectTimeoutMS: 10000` (fully supported by Mongoose `9.13.5`, no deprecated options).
  - Deduplicates concurrent/repeated connection attempts (`readyState === 1` returns the active connection immediately without duplicate logs).
  - Redacts `mongodb(+srv)://...` URIs from all logged errors and propagates failures cleanly without calling `process.exit()` inside `db.js`.
- **`disconnectDB()` (`backend/src/config/db.js`):**
  - Safely handles `readyState === 0` (`alreadyDisconnected: true`) and concurrent disconnect calls; awaits `mongoose.disconnect()` cleanly.
- **Connection Events:** Registers single-instance listeners on `mongoose.connection` for `connected`, `disconnected`, `reconnected`, and `error`, relying on the MongoDB driver's built-in reconnection handling without uncontrolled retry loops.
- **Pure App Isolation:** `backend/src/app.js` never connects to MongoDB or calls `app.listen()` on import (`mongoose.connection.readyState === 0`).

## Backend Startup & Graceful Shutdown Sequence

### Startup (`backend/src/server.js`)
1. Load `backend/.env` and validate `NODE_ENV`, `PORT`, `MONGODB_URI`, and `CORS_ORIGIN` via `getEnvConfig()`.
2. Connect to MongoDB via `await connectDB(envConfig.mongoUri)` (**fail-fast**: if env validation or initial DB connection fails, HTTP server does not start and process exits `1`).
3. Start HTTP server (`startHttpServer(envConfig.port)`). If HTTP bind fails (e.g., `EADDRINUSE`), `await disconnectDB()` cleans up the database connection before exiting `1`.

### Graceful Shutdown (`SIGINT` / `SIGTERM`)
1. Idempotent `isShuttingDown` guard prevents duplicate shutdown execution.
2. Arm a `10000 ms` unref'd force-exit timeout guard.
3. Close the HTTP server (`server.close()`), stopping new connections and allowing active requests to finish.
4. Close MongoDB cleanly via `await disconnectDB()`.
5. Clear timeout and exit `0` (or `1` on shutdown failure).
*(Note: On Windows, external `childProcess.kill('SIGTERM')` terminates processes via OS `TerminateProcess`; graceful shutdown and duplicate-signal protection were verified via in-process `SIGTERM`/`SIGINT` signal emission.)*

### Root Development, Lint, Testing & Audit Commands
See [`docs/development-workflow.md`](docs/development-workflow.md) for onboarding steps and troubleshooting. *(Because Phase 3 frontend and Phase 10 Docker are pending, `npm run dev`, `npm start`, `npm test`, and `npm run check` currently operate on the backend only.)*

- **Default Backend Port:** `5000` (`http://localhost:5000`)
- **Reproducible Install:** `npm run install:backend` (`npm --prefix backend ci`)
- **Development Mode (Nodemon):** `npm run dev` / `npm run dev:backend`
- **Standard Start:** `npm start` / `npm run start:backend` *(uses configured environment; does not force `NODE_ENV=production`)*
- **Strict Lint Check:** `npm run lint` / `npm run lint:backend` (`eslint . --max-warnings 0`)
- **Lint Auto-Fix:** `npm run lint:fix`
- **Automated Tests:** `npm test` / `npm run test:backend` (`137` tests), `npm run test:unit` (`98`), `npm run test:integration` (`39`), `npm run test:watch`
- **Coverage Suite:** `npm run test:coverage` (Statements `94.07%`, Branches `86.09%`, Functions `96.29%`, Lines `94.03%`)
- **Centralized Quality Gate:** `npm run check` (`npm run lint && npm run test:coverage` — excludes security audit)
- **Dependency Security Audits:** `npm run audit:production` (`0` vulnerabilities) and `npm run audit:backend` (`2` moderate dev-only advisories)

## Phase 5 & Phase 6 API Documentation

See [`docs/api-contracts.md`](docs/api-contracts.md) for full contracts and frontend integration guidance:

- **`GET /api/health`** → `200 OK`: `{"success":true,"message":"BoardLink API is running","status":"healthy"}`
- **`GET /api/ready`** (`Cache-Control: no-store`):
  - Connected (`readyState === 1`): `200 OK` → `{"success":true,"status":"ready","database":"connected"}`
  - Unavailable (`readyState !== 1`): `503 Service Unavailable` → `{"success":false,"status":"not_ready","database":"disconnected"}`

## API Security & Middleware Architecture

See [`docs/api-security.md`](docs/api-security.md) for full details and frontend handoff security notes.

- **Middleware Execution Order (`createApp({ corsOrigins, nodeEnv })`):**
  1. `express()` & `app.disable('x-powered-by')`
  2. `createSecurityMiddleware({ nodeEnv })` (Helmet v9)
  3. `cors(createCorsOptions(corsOrigins))` (Express 5-compatible CORS & `OPTIONS` preflight before routes/404)
  4. `express.json({ limit: '100kb' })` & `express.urlencoded({ extended: true, limit: '100kb' })`
  5. `/api` routes → `notFoundMiddleware` (`404`) → `errorMiddleware` (`403` / `400` / `413` / `500`)
- **CORS Policy (`cors.js`):**
  - Exact matching against comma-separated `CORS_ORIGIN` values (multi-origin supported; no wildcards, substring/suffix matching, or allowlist mutation).
  - **Approved Origin:** Returns `Access-Control-Allow-Origin: <origin>` and `Vary: Origin`.
  - **Rejected Origin (including `null`, unknown domains, wrong ports, malformed values):** Throws `CorsPolicyError` (`CORS_ORIGIN_NOT_ALLOWED`) → HTTP `403` `{"success":false,"message":"Origin not allowed by CORS policy"}` with no `Access-Control-Allow-Origin`, no allowlist exposure, and no stack trace.
  - **No-Origin Requests (`curl`, Postman, health checks):** Allowed without emitting wildcard `Access-Control-Allow-Origin`.
  - **Methods & Headers:** `GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS` and `Content-Type, Authorization`; `credentials: false`; `OPTIONS` preflight returns `204` with `Access-Control-Max-Age: 600`.
- **Helmet Security (`security.middleware.js`):**
  - **Development (`nodeEnv !== 'production'`):** Disables `Strict-Transport-Security` and CSP `upgrade-insecure-requests` so plain local HTTP (`localhost`) is not forced to HTTPS while retaining `CSP`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: no-referrer`, `Cross-Origin-Opener-Policy: same-origin`, and `Cross-Origin-Resource-Policy: same-origin`.
  - **Production (`nodeEnv === 'production'`):** Preserves full Helmet v9 defaults including `Strict-Transport-Security: max-age=31536000; includeSubDomains` and CSP `upgrade-insecure-requests`.

## Verification & Security Audit Status

### Phase 12 Root Workflow & Quality Gate Verification
See [`docs/development-workflow.md`](docs/development-workflow.md) for the complete command reference.
- **Reproducible Install (`npm run install:backend`):** Installed `273` packages from `backend/package-lock.json` (`exit 0`), zero root `node_modules` or root `package-lock.json` created.
- **Root Startup Workflows (`npm run dev:backend`, `npm run dev`, `npm run start:backend`, `npm start`):** All four verified live against local MongoDB `8.3.2` (`boardlink`), returning `/api/health` (`200`), `/api/ready` (`200`, `Cache-Control: no-store`, `database: "connected"`), `/api/unknown` (`404`), approved-origin (`200`), and rejected-origin (`403`), leaving port `5000` free afterwards.
- **Root Lint, Test, Coverage & Check (`npm run lint`, `lint:backend`, `test:unit`, `test:integration`, `test:backend`, `npm test`, `test:coverage`, `check`, `test:watch`):** All exited `0` (`13` files, `98` unit + `39` integration = `137/137` passed, `0` lint errors/warnings, Statements `94.07%`, Branches `86.09%`, Functions `96.29%`, Lines `94.03%`).
- **Negative Quality Gates (`npm run check`):** Temporary lint violation aborted before coverage (`exit 1`); temporary failing test failed Vitest (`exit 1`); recovery `npm run check` exited `0`.
- **Root Audits:** `npm run audit:production` → `0` vulnerabilities (`exit 0`); `npm run audit:backend` → `2` moderate dev-only `minimatch` advisories (`exit 1`).

### Phase 11 Automated Testing, Coverage & QA Results
See [`docs/testing-and-qa.md`](docs/testing-and-qa.md) for architecture, mocking strategy, and limitations.
- **Unit Tests (`npm --prefix backend run test:unit`):** `6` files, **`98` passed**, `0` failed, `0` skipped (`2.40s`).
- **Integration Tests (`npm --prefix backend run test:integration`):** `7` files, **`39` passed**, `0` failed, `0` skipped (`15.41s`).
- **Full Suite Repeatability (`npm --prefix backend test` & `test:coverage`):** Both runs passed **`13/13` files, `137/137` tests** (`0` failed, `0` skipped).
- **V8 Code Coverage:** Statements **`94.07%`**, Branches **`86.09%`**, Functions **`96.29%`**, Lines **`94.03%`** (all thresholds met).
- **Negative Runner Check:** Deliberate failing temporary fixture exited `1` (`1 failed`, `313ms`) and was removed.
- **Strict ESLint (`npm --prefix backend run lint`):** Exit `0`, `0` errors, `0` warnings.
- **Separate Live MongoDB Smoke Check (`npm --prefix backend run dev` + `curl.exe -i`):** Startup logs verified, `/api/health` (`200`), `/api/ready` (`200`, `Cache-Control: no-store`, `database: "connected"`), `/api/unknown` (`404`), approved origin (`200`), rejected origin (`403`), approved preflight (`204`), `boardlink` `collections: []`, port `5000` free.

### Phase 9 ESLint, Security Rules & Regression Results
- **Flat Config & Rules ([`backend/eslint.config.js`](backend/eslint.config.js)):** `@eslint/js` recommended + `eqeqeq`, `no-var`, `prefer-const`, `no-eval`, `no-implied-eval`, `no-new-func`, underscore-aware `no-unused-vars`, and all `15` `eslint-plugin-security` `recommended` rules (`--print-config` verified).
- **Initial Lint Run:** Exit `1` (`14` files inspected, `0` errors, `1` warning: `security/detect-unsafe-regex` at `backend/src/config/env.js:14`). Resolved manually by replacing the backtrack-prone regex with linear-time `hasValidMongoAuthority()`. Zero `eslint-disable` suppressions added.
- **Final Strict Lint (`npm --prefix backend run lint`):** Exit **`0`** (`14` files inspected, **`0` errors**, **`0` warnings**).
- **Negative Lint Verification:** All `7/7` isolated `--stdin` fixtures (`no-undef`, `no-unused-vars`, `no-dupe-keys`, `no-unreachable`, `no-eval`/`security/detect-eval-with-expression`, `security/detect-unsafe-regex`, `security/detect-object-injection`) failed strict linting with exit `1`.
- **Live & Regression Verification:** `6/6` live `curl.exe -i` requests against `npm --prefix backend run dev` (`200` health, `200` ready, `404` unknown, `200` approved origin, `403` rejected origin, `204` preflight) and `16/16` backend regression checks passed (`0` failures, `boardlink` `collections: []`, port `5000` free). *(Formal Vitest + Supertest suite is pending Phase 11.)*

### Phase 8 Security, Live HTTP & Regression Results
- **Live Server (`npm --prefix backend run dev` + `curl.exe -i`):**
  - Approved `Origin: http://localhost:5173` on `/api/health` → `200 OK`, `Access-Control-Allow-Origin: http://localhost:5173`, `Vary: Origin`, all dev Helmet headers present, `X-Powered-By` absent.
  - Approved `Origin: http://localhost:5173` on `/api/ready` → `200 OK`, `Cache-Control: no-store`, `{"success":true,"status":"ready","database":"connected"}`.
  - Rejected `Origin: https://unknown.example` on `/api/health` → `403 Forbidden`, `{"success":false,"message":"Origin not allowed by CORS policy"}`, no `Access-Control-Allow-Origin`.
  - No-Origin on `/api/health` → `200 OK`, no `Access-Control-Allow-Origin`.
  - Approved `OPTIONS /api/health` preflight → `204 No Content`, `Access-Control-Allow-Methods: GET,HEAD,POST,PUT,PATCH,DELETE,OPTIONS`, `Access-Control-Allow-Headers: Content-Type,Authorization`, `Access-Control-Max-Age: 600`.
  - Rejected `OPTIONS /api/health` preflight → `403 Forbidden`, no `Access-Control-Allow-Origin`.
- **Isolated Security & Regression Checks (`32/32` checks + `12/12` targeted Phase 7 checks passed after resolving `p.on('close')` stdio timing on port-conflict check):** Multi-origin & HTTPS allowlists, all 9 rejected-origin categories, unsupported preflight methods/headers not granted, Helmet headers across 7 response types (`200`, `503`, `404`, `403`, `400`, `413`, `204`), isolated production HSTS + CSP check, non-CORS 500 error isolation, fail-fast startup, port-conflict DB cleanup, and simulated in-process `SIGTERM`/`SIGINT` graceful shutdown. *(HTTP-level verification only; browser & Vitest suite pending.)*

### Phase 7 Validation, Fail-Fast & Regression Results
- **Isolated Verification Suite (`34/34` checks passed, `0` failed):** Pure `app.js`/`env.js` imports, single and comma-separated `CORS_ORIGIN` normalization/deduplication, optional defaults, Atlas `mongodb+srv://` URI format, missing/empty/malformed `MONGODB_URI` & `CORS_ORIGIN`, wildcard/trailing-slash/path/credential/invalid-scheme `CORS_ORIGIN` rejection, invalid `NODE_ENV` & `PORT`, multi-error aggregation, zero secret leakage in error messages, server fail-fast abort before MongoDB connection on invalid env, live `npm --prefix backend run dev` with multi-origin `CORS_ORIGIN`, `/api/health` (`200`), `/api/ready` (`200`, `Cache-Control: no-store`), `404`/`400`/`413`, and graceful shutdown (`exit 0`). *(Formal Vitest + Supertest suite is pending Phase 11.)*

### Phase 6 Integration Summary (Previously Verified)
- **Local MongoDB Ping:** `{"ping":{"ok":1},"version":"8.3.2","db":"boardlink"}` (`0` collections created).
- **Live Server (`npm --prefix backend run dev` + `curl.exe -i`):**
  - Startup logs: `MongoDB connected successfully` / `Database: boardlink` / `BoardLink API server running on http://localhost:5000` / `Environment: development`
  - `GET /api/health` → `200 OK` (`X-Powered-By` absent)
  - `GET /api/ready` → `200 OK`, `Cache-Control: no-store`, `{"success":true,"status":"ready","database":"connected"}`
  - `GET /api/unknown` → `404 Not Found` (`{"success":false,"message":"Route not found"}`)
- **Isolated Verification Suite (`26/26` checks passed, `0` failed):** Missing/empty/invalid `MONGODB_URI`, unreachable endpoint (`127.0.0.1:59999`, ~`5020ms` timeout), credential redaction, repeated `connectDB`/`disconnectDB`, all readiness states (`0`, `1`, `2`, `3`, `99`), port conflict cleanup after DB connect (`exit 1` + `MongoDB disconnected`), in-process `SIGTERM`+`SIGINT` graceful shutdown (`exit 0`, single execution), root-directory startup, `404`/`400`/`413` responses, and production error sanitization. *(Formal Vitest + Supertest suite is pending Phase 11.)*

### Dependency Security Audit (`npm audit`)
- **Production (`npm --prefix backend audit --omit=dev`):** `0 vulnerabilities`
- **All (`npm --prefix backend audit`):** `2 moderate severity vulnerabilities` in dev-only transitive `minimatch@10.2.6` (`GHSA-g3hv-75wg-m249`, `GHSA-c859-jr93-m5j4`) via `nodemon@3.1.14`. `npm audit fix --force` was not executed because it downgrades `nodemon` to `3.1.11`.

## Known Limitations & Pending Work

1. **Frontend Framework Confirmation (Phase 3 Blocker):** Awaiting mentor confirmation on `"React JS 14"` before initializing frontend framework and Tailwind CSS.
2. **Docker Desktop (Phase 10 Blocker):** Docker Desktop and Docker Compose are not yet installed on this machine; Docker connectivity is not yet verified.
3. **Pending Phases:** Phase 3 (frontend framework confirmation), Phase 10 (Docker development environment & container verification), Phase 13 (`docs/frontend-handoff.md`), and final Week 1 verification/handoff. *(Static linting, automated HTTP tests, and CORS/Helmet do not replace browser UI testing, authentication, authorization, or TLS termination.)*

## Git Branch Workflow

- `main`: Protected baseline branch (`edbde9e`)
- `develop`: Active development branch for Week 1 setup and PR #1

## Environment Configuration

Copy `backend/.env.example` to `backend/.env` (and root `.env.example` to `.env` when using future Docker workflows). Never commit actual `.env` files or credentials; `.env` files are excluded by `.gitignore`, while `.env.example` templates remain tracked.
