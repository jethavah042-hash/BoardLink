# BoardLink

Week 1 repository initialization, backend API skeleton, and development infrastructure for the **BoardLink** project.

## Current Status

- **Phase 1 (Workspace Inspection):** Completed
- **Phase 2 (Repository Initialization):** Completed
- **Phase 3 (Frontend Initialization):** Pending mentor confirmation of the frontend framework version (`React JS 14` ambiguity)
- **Phase 4 (Express API Skeleton):** Completed and verified
- **Phase 5 (Health and Readiness APIs):** Completed and verified
- **Phase 6+ (MongoDB Connection, Env Validation, Security, Linting, Docker, Testing):** Pending

> Frontend UI development is intentionally excluded during Week 1 setup and will be handled separately using GitHub Copilot after framework initialization.

## Phase 4 Objective

Initialize the standalone `boardlink-backend` Express.js ES Modules API skeleton (`backend/`) with clean separation between Express application configuration (`src/app.js`) and HTTP server lifecycle management (`src/server.js`), standardized JSON responses, 404/error handling, payload size limits, and graceful shutdown—without premature MongoDB connection, business modules, or authentication.

## Technology Stack & Installed Backend Versions

Verified on **Node.js `v24.14.1`** and **npm `11.11.0`** (`backend/package.json` & `backend/package-lock.json`, independent package management without root workspace hoisting):

### Backend Dependencies
- `express`: `5.3.0`
- `mongoose`: `9.13.5`
- `dotenv`: `18.0.10`
- `cors`: `2.8.6`
- `helmet`: `9.0.0`

### Backend DevDependencies
- `nodemon`: `3.1.14`

### Frontend
- Pending mentor confirmation (`React JS 14` requirement vs. React 19 + Vite + Tailwind CSS or Next.js 14)

## Repository & Backend Folder Structure

```text
BoardLink/
├── frontend/                              # Frontend workspace (pending Phase 3 initialization)
├── backend/
│   ├── src/
│   │   ├── config/                        # Upcoming Phase 6-7 config modules
│   │   ├── controllers/
│   │   │   └── health.controller.js       # GET /api/health and /api/ready handlers
│   │   ├── middleware/
│   │   │   ├── error.middleware.js        # Centralized 4-arg Express error handler
│   │   │   └── notFound.middleware.js     # Unmatched route 404 JSON handler
│   │   ├── models/                        # Reserved for future data models
│   │   ├── routes/
│   │   │   ├── health.routes.js           # Health & readiness route definitions
│   │   │   └── index.js                   # Centralized API router mounted at /api
│   │   ├── services/                      # Reserved for future services
│   │   ├── utils/
│   │   │   └── apiResponse.js             # Standardized sendSuccess / sendError helpers
│   │   ├── app.js                         # Pure Express app config (no listen / no DB)
│   │   └── server.js                      # HTTP server startup, PORT validation, shutdown
│   ├── package-lock.json
│   └── package.json
├── docs/                                  # Project & handoff documentation
├── .env.example                           # Root environment variable template
├── .gitignore                             # Git ignore rules (.env* ignored, .env.example tracked)
├── package.json                           # Root workspace metadata
└── README.md                              # Project documentation
```

## Backend Architecture & Behavior

- **App vs. Server Separation:** `backend/src/app.js` configures Express and exports `app` without calling `app.listen()` or connecting to MongoDB (`mongoose.connection.readyState === 0` on import). `backend/src/server.js` loads `.env` (`dotenv.config({ quiet: true })`), validates `PORT` (`1–65535`, default `5000`), starts the HTTP server, and handles `EADDRINUSE` / startup failures.
- **API Response Utility (`apiResponse.js`):** `sendSuccess` and `sendError` produce consistent `{ success, message, data?, errors? }` payloads without exposing internal error objects or credentials.
- **Request Body Size Limits & Headers:** `express.json({ limit: '100kb' })` and `express.urlencoded({ extended: true, limit: '100kb' })` enforce `100kb` payload limits; `X-Powered-By` is disabled (`app.disable('x-powered-by')`).
- **Centralized Error & 404 Handling:** Unmatched `/api/*` and root routes return HTTP `404` (`{ "success": false, "message": "Route not found" }`). `errorMiddleware` handles `res.headersSent`, invalid JSON (`400`), oversized payloads (`413`), valid `4xx` errors, and unexpected `500` errors (`"Internal server error"`), suppressing stack traces and internal messages in production and redacting `mongodb(+srv)://` URIs in development logs.
- **Graceful Shutdown:** `SIGINT` and `SIGTERM` trigger idempotent `gracefulShutdown` with a 10-second force-exit timeout guard to prevent duplicate execution or hung exits. *(Note: On Windows, external `childProcess.kill('SIGTERM')` terminates processes via OS `TerminateProcess`; in-process `SIGTERM`/`SIGINT` emission confirmed single-execution `server.close()` and exit code `0`.)*

## Backend Startup Commands & Port

- **Default Backend Port:** `5000` (`http://localhost:5000`)
- **Development Mode (Nodemon):** `npm --prefix backend run dev` (`nodemon src/server.js`)
- **Production/Standard Start:** `npm --prefix backend run start` (`node src/server.js`)

## Phase 4 Verification & Security Audit Summary

### HTTP Smoke-Test Results (Verified on Port 5000)
- Server startup (`node src/server.js`): `BoardLink API server running on http://localhost:5000` / `Environment: development`
- Invalid `PORT=99999`: Rejected with exit code `1`
- Port conflict (`EADDRINUSE` on `5000`): Exited with code `1` and safe conflict message
- `GET /api/unknown` and `GET /unknown-root`: HTTP `404`, `{"success":false,"message":"Route not found"}`, `X-Powered-By` absent
- `POST /api/test` (malformed JSON): HTTP `400`, `{"success":false,"message":"Invalid JSON payload"}`
- `POST /api/test` (`120 KB` body > `100kb`): HTTP `413`, `{"success":false,"message":"Request payload too large"}`
- Production error simulation (`NODE_ENV=production`): HTTP `500`, `{"success":false,"message":"Internal server error"}` (no stack trace, no internal message, no credentials in logs)

### Dependency Security Audit (`npm audit`)
- **Production Dependencies (`npm --prefix backend audit --omit=dev`):** `0 vulnerabilities`
- **All Dependencies (`npm --prefix backend audit`):** `2 moderate severity vulnerabilities` in transitive dev-only package `minimatch@10.2.6` (`7.0.0 - 11.0.7`, advisories `GHSA-g3hv-75wg-m249` and `GHSA-c859-jr93-m5j4`) pulled in by `nodemon@3.1.14` (`^10.2.1`). `npm audit fix --force` was **not** run because it would downgrade `nodemon` to `3.1.11` (breaking change); runtime production dependencies are unaffected.

## Phase 5 API Documentation

### `GET /api/health`
Verifies that the Express application is operational.

- **Status:** `200 OK`
```json
{
  "success": true,
  "message": "BoardLink API is running",
  "status": "healthy"
}
```

### `GET /api/ready`
Verifies whether the Express application and MongoDB connection (`mongoose.connection.readyState === 1`) are ready. Does not expose database credentials or connection strings.

- **Ready (`200 OK`):**
```json
{
  "success": true,
  "status": "ready",
  "database": "connected"
}
```

- **Unavailable / Disconnected (`503 Service Unavailable`):**
```json
{
  "success": false,
  "status": "not_ready",
  "database": "disconnected"
}
```

## Pending Work & Blockers

1. **Frontend Framework Confirmation (Phase 3 Blocker):** Awaiting mentor confirmation on `"React JS 14"` before initializing React/Vite/Next.js and Tailwind CSS.
2. **Docker Desktop (Phase 10 Blocker):** Docker Desktop and Docker Compose are not yet installed on this machine.
3. **Upcoming Backend Phases:** Phase 6 (MongoDB connection to `mongodb://127.0.0.1:27017/boardlink`), Phase 7 (`env.js` validation), Phase 8 (CORS & Helmet middleware), Phase 9 (ESLint + `eslint-plugin-security`), Phase 11 (Vitest & Supertest).

## Git Branch Workflow

- `main`: Protected baseline branch
- `develop`: Active development branch for Week 1 setup and PR #1

## Environment Configuration

Copy `.env.example` to `.env` when configuring local services. Never commit actual `.env` files or credentials; `.env` files are excluded by `.gitignore`, while `.env.example` templates remain tracked.
