# BoardLink – Automated Testing & QA Guide

**Project:** BoardLink  
**Configuration:** `backend/vitest.config.js`  
**Setup:** `backend/tests/setup/test.setup.js`  
**Package:** `boardlink-backend@0.1.0` (`backend/package.json`)

---

## 1. Testing Architecture Overview

BoardLink's backend automated test suite uses **Vitest** (`vitest@5.1.2`), **Supertest** (`supertest@7.3.2`), and **V8 Coverage** (`@vitest/coverage-v8@5.1.2`) over JavaScript ES Modules in a Node.js environment.

- **Unit Tests (`backend/tests/unit/`):** Verify `env.js`, `cors.js`, `db.js`, `apiResponse.js`, `databaseReadiness.js`, and `error.middleware.js` in complete isolation with mocked Mongoose doubles and lightweight Express response stubs.
- **Integration Tests (`backend/tests/integration/`):** Exercise the `createApp()` Express application factory over Supertest ephemeral HTTP servers (`health.api.test.js`, `readiness.api.test.js`, `cors.api.test.js`, `security.api.test.js`, `errors.api.test.js`, `app.factory.test.js`) plus `server.lifecycle.test.js` using isolated subprocesses and mocked lifecycle doubles.

> **Explicit Testing & Verification Disclaimers:**
> - **Mocked database tests do not prove live database connectivity.** Live MongoDB connectivity is verified separately via smoke checks against the local `boardlink` database.
> - **Supertest verifies HTTP-level headers and status codes, not actual browser CORS enforcement.**
> - **Code coverage does not guarantee defect-free software.**
> - **Zero test failures do not guarantee zero security vulnerabilities.**
> - **Browser UI testing and Docker container verification remain pending** (awaiting Phase 3 frontend confirmation and Phase 10 Docker Desktop installation).

---

## 2. Installed Testing Dependencies

Verified on **Node.js `v24.14.1`** and **npm `11.11.0`**:

| Package | Installed Version | Purpose |
| --- | --- | --- |
| `vitest` | `5.1.2` | ESM-native test runner and assertion library |
| `supertest` | `7.3.2` | Ephemeral HTTP assertions against `createApp()` |
| `@vitest/coverage-v8` | `5.1.2` | V8 code coverage instrumentation and reporting |

---

## 3. Vitest Configuration & Isolation Strategy

[`backend/vitest.config.js`](../backend/vitest.config.js) configures:
- **Environment:** `node` (`globals: false`; explicit imports from `vitest`)
- **Discovery:** `tests/**/*.test.js`
- **Deterministic Mode:** `vitest run` for non-watch CI/CLI execution (`testTimeout: 10000`, `hookTimeout: 10000`)
- **Automatic Cleanup:** `clearMocks: true`, `restoreMocks: true`, `unstubEnvs: true`
- **Setup Hook ([`backend/tests/setup/test.setup.js`](../backend/tests/setup/test.setup.js)):** Forces `NODE_ENV=test`, avoids loading `backend/.env`, restores `NODE_ENV`, `PORT`, `MONGODB_URI`, and `CORS_ORIGIN` after every test, and cleans up mocks/spies.
- **Database Mocking & Isolation:** Default tests never bind port `5000`, never depend on Docker or running MongoDB, and never modify the `boardlink` database. `db.test.js` isolates module-level Mongoose connection state via `vi.resetModules()` + `vi.doMock('mongoose', ...)`, and `readiness.api.test.js` stubs `mongoose.connection.readyState` cleanly in `afterEach`.

---

## 4. Test Folder Structure

```text
backend/tests/
├── setup/
│   └── test.setup.js
├── unit/
│   ├── config/
│   │   ├── cors.test.js
│   │   ├── db.test.js
│   │   └── env.test.js
│   ├── middleware/
│   │   └── error.middleware.test.js
│   └── utils/
│       ├── apiResponse.test.js
│       └── databaseReadiness.test.js
└── integration/
    ├── app.factory.test.js
    ├── cors.api.test.js
    ├── errors.api.test.js
    ├── health.api.test.js
    ├── readiness.api.test.js
    ├── security.api.test.js
    └── server.lifecycle.test.js
```

---

## 5. npm Testing Commands

```powershell
# Run full automated suite once
npm --prefix backend test

# Run unit tests only
npm --prefix backend run test:unit

# Run integration tests only
npm --prefix backend run test:integration

# Run full suite with V8 code coverage & threshold enforcement
npm --prefix backend run test:coverage

# Interactive watch mode for development
npm --prefix backend run test:watch

# Strict ESLint + security check (includes tests/ and vitest.config.js)
npm --prefix backend run lint
```

---

## 6. Coverage Configuration & Thresholds

V8 coverage measures all files matching `src/**/*.js` (excluding `node_modules/**`, `coverage/**`, `tests/**`) and generates `text`, `html`, `json-summary`, and `json` reports into `backend/coverage/` (gitignored).

| Metric | Target Threshold | Actual Result | Status |
| --- | --- | --- | --- |
| Statements | `85%` | `94.07%` (`286/304`) | Passed |
| Branches | `80%` | `86.09%` (`161/187`) | Passed |
| Functions | `85%` | `96.29%` (`52/54`) | Passed |
| Lines | `85%` | `94.03%` (`284/302`) | Passed |

*Note on uncovered paths:* `server.js` (`78.12%` lines, `26.31%` branches) executes fail-fast startup paths in isolated subprocesses (not instrumented by in-process V8 coverage) alongside the 10-second force-exit timer fallback; `db.js` (`93.33%` lines, `77.27%` branches), `cors.js` (`97.43%` lines), `error.middleware.js` (`87.5%` branches), and `app.js` (`66.66%` branches) have minor defensive/fallback branches uncovered.

### Automated Test Suite Breakdown (`13` Files, `137` Tests)

| Test Suite | Category | Test File | Passed |
| --- | --- | --- | ---: |
| Environment configuration | Unit | `tests/unit/config/env.test.js` | 52 |
| API response utilities | Unit | `tests/unit/utils/apiResponse.test.js` | 5 |
| Database readiness | Unit | `tests/unit/utils/databaseReadiness.test.js` | 9 |
| CORS configuration | Unit | `tests/unit/config/cors.test.js` | 17 |
| MongoDB lifecycle (mocked) | Unit | `tests/unit/config/db.test.js` | 7 |
| Error middleware | Unit | `tests/unit/middleware/error.middleware.test.js` | 8 |
| Health API | Integration | `tests/integration/health.api.test.js` | 3 |
| Readiness API (mocked state) | Integration | `tests/integration/readiness.api.test.js` | 6 |
| CORS API | Integration | `tests/integration/cors.api.test.js` | 15 |
| Helmet security headers | Integration | `tests/integration/security.api.test.js` | 2 |
| API errors | Integration | `tests/integration/errors.api.test.js` | 5 |
| App factory (`createApp`) | Integration | `tests/integration/app.factory.test.js` | 3 |
| Server lifecycle (subprocess + mocked) | Integration | `tests/integration/server.lifecycle.test.js` | 5 |
| **Total** | **6 Unit + 7 Integration** | **13 Files** | **137** |

---

## 7. Actual Verification Results (Phase 11)

- **Unit Tests (`npm --prefix backend run test:unit`):** `6` files, `98` passed, `0` failed, `0` skipped (`2.40s`, exit `0`)
- **Integration Tests (`npm --prefix backend run test:integration`):** `7` files, `39` passed, `0` failed, `0` skipped (`15.41s`, exit `0`)
- **Repeatability Run 1 (`npm --prefix backend test`):** `13` files, `137` passed, `0` failed, `0` skipped (`12.52s`, exit `0`)
- **Repeatability Run 2 (`npm --prefix backend run test:coverage`):** `13` files, `137` passed, `0` failed, `0` skipped (`14.12s`, exit `0`)
- **Negative Test Runner Check:** Deliberately failing temporary fixture exited `1` (`1 failed`, `313ms`) and was deleted before final verification.
- **Negative Lint & Centralized Quality Gate Checks (`npm run check`):** A temporary lint error halted `npm run check` before coverage (`exit 1`); a temporary failing test passed ESLint and failed Vitest (`exit 1`); recovery `npm run check` passed (`exit 0`).
- **Windows Signal Handling Limitation:** On Windows, external process termination (`taskkill` / `childProcess.kill('SIGTERM')`) bypasses POSIX signal handlers; `server.lifecycle.test.js` verifies idempotent `SIGINT`/`SIGTERM` shutdown via in-process signal emission.
- **Strict ESLint (`npm --prefix backend run lint`):** Exit `0`, `0` errors, `0` warnings. *(Includes 1 narrowly scoped `eslint-disable-next-line security/detect-non-literal-fs-filename` in `env.test.js` for writing an isolated temp `.env` inside `os.tmpdir()`.)*

### Separate Live MongoDB Smoke Verification
Executed against `npm --prefix backend run dev` + local MongoDB `8.3.2` (`boardlink`, `collections: []`):
- Startup logs: `MongoDB connected successfully`, `Database: boardlink`, `BoardLink API server running on http://localhost:5000`, `Environment: development`
- `GET /api/health` → `200 OK`; `GET /api/ready` → `200 OK` (`Cache-Control: no-store`, `database: "connected"`); `GET /api/unknown` → `404 Not Found`
- Approved origin → `200 OK` + `Access-Control-Allow-Origin`; rejected origin → `403 Forbidden`; approved `OPTIONS` preflight → `204 No Content`
- Development server stopped cleanly and port `5000` verified `FREE`.

---

## 8. Dependency Security Audit & Known Limitations

- **Production Audit (`npm --prefix backend audit --omit=dev`):** `0` vulnerabilities (exit `0`).
- **Full Audit (`npm --prefix backend audit`):** `2` moderate severity vulnerabilities (exit `1`) in dev-only transitive `minimatch@10.2.6` (`GHSA-g3hv-75wg-m249`, `GHSA-c859-jr93-m5j4`) via `nodemon@3.1.14`. `vitest@5.1.2`, `supertest@7.3.2`, and `@vitest/coverage-v8@5.1.2` added `0` new advisories.
- **ESLint Support Warning:** `eslint@9.39.5` is the `9.x` `maintenance` release; `eslint@10.17.0` (`latest`) is a major upgrade deferred pending explicit approval and plugin compatibility review.

---

## 9. Troubleshooting & Future Work

- **Troubleshooting:** If Vitest fails with missing coverage provider or module errors, run `npm --prefix backend ci`. Ensure no manual `.env` edits or running server on port `5000` interfere during live smoke checks (automated Vitest tests use ephemeral ports and never bind `5000`).
- **Future Frontend Testing:** Pending Phase 3 confirmation (`React JS 14`), frontend unit/component/E2E testing will be added separately.
- **Future Docker & CI Integration:** Pending Docker Desktop installation (Phase 10), `npm --prefix backend run lint` and `npm --prefix backend run test:coverage` can run as CI pre-merge gates.
