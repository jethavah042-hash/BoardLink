# BoardLink

Week 1 repository initialization, backend API skeleton, health/readiness endpoints, MongoDB connectivity, and development infrastructure for the **BoardLink** project.

## Current Status

- **Phase 1 (Workspace Inspection):** Completed
- **Phase 2 (Repository Initialization):** Completed
- **Phase 3 (Frontend Initialization):** Pending mentor confirmation of the frontend framework version (`React JS 14` ambiguity)
- **Phase 4 (Express API Skeleton):** Completed and verified
- **Phase 5 (Health and Readiness APIs):** Completed and verified
- **Phase 6 (MongoDB Connection):** Completed and verified
- **Phase 7+ (Env Validation, CORS & Security, Linting, Docker, Testing):** Pending

> Frontend UI development is intentionally excluded during Week 1 setup and will be handled separately using GitHub Copilot after framework initialization.

## Phase 6 Objective

Implement environment-driven MongoDB connectivity (`backend/src/config/db.js`) using Mongoose, integrate fail-fast database startup and graceful shutdown cleanup in `backend/src/server.js`, and verify live `GET /api/ready` readiness reporting against the local `boardlink` database without creating business schemas, collections, or sample records.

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
│   │   │   └── db.js                      # Mongoose connectDB / disconnectDB & lifecycle events
│   │   ├── controllers/
│   │   │   └── health.controller.js       # GET /api/health and /api/ready handlers
│   │   ├── middleware/
│   │   │   ├── error.middleware.js        # Centralized 4-arg Express error handler
│   │   │   └── notFound.middleware.js     # Unmatched route 404 JSON handler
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
│   ├── .env                               # Local environment file (gitignored)
│   ├── .env.example                       # Tracked backend environment template
│   ├── package-lock.json
│   └── package.json
├── docs/
│   └── api-contracts.md                   # Health/readiness & error API contracts
├── .env.example                           # Root environment variable template
├── .gitignore                             # Git ignore rules (.env* ignored, .env.example tracked)
├── package.json                           # Root workspace metadata
└── README.md                              # Project documentation
```

## Environment Configuration & URI Compatibility

Copy `backend/.env.example` to `backend/.env` for local backend execution. `backend/src/server.js` resolves `backend/.env` explicitly via `import.meta.url` so environment loading works consistently whether started from the repository root (`node backend/src/server.js`) or inside `backend/` (`npm --prefix backend run dev`). Pre-set process environment variables take precedence, and `backend/.env` is excluded by `.gitignore`.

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
1. Load `backend/.env` via `dotenv.config({ path: ..., quiet: true })`.
2. Validate `PORT` (`1–65535`, fallback `5000`).
3. Verify `MONGODB_URI` is present and non-empty.
4. Connect to MongoDB via `await connectDB(mongoUri)` (**fail-fast**: if initial DB connection fails, HTTP server does not start and process exits `1`).
5. Start HTTP server (`startHttpServer(port)`). If HTTP bind fails (e.g., `EADDRINUSE`), `await disconnectDB()` cleans up the database connection before exiting `1`.

### Graceful Shutdown (`SIGINT` / `SIGTERM`)
1. Idempotent `isShuttingDown` guard prevents duplicate shutdown execution.
2. Arm a `10000 ms` unref'd force-exit timeout guard.
3. Close the HTTP server (`server.close()`), stopping new connections and allowing active requests to finish.
4. Close MongoDB cleanly via `await disconnectDB()`.
5. Clear timeout and exit `0` (or `1` on shutdown failure).
*(Note: On Windows, external `childProcess.kill('SIGTERM')` terminates processes via OS `TerminateProcess`; graceful shutdown and duplicate-signal protection were verified via in-process `SIGTERM`/`SIGINT` signal emission.)*

### Startup Commands & Port
- **Default Backend Port:** `5000` (`http://localhost:5000`)
- **Development Mode (Nodemon):** `npm --prefix backend run dev`
- **Standard Start:** `npm --prefix backend run start`

## Phase 5 & Phase 6 API Documentation

See [`docs/api-contracts.md`](docs/api-contracts.md) for full contracts and frontend integration guidance:

- **`GET /api/health`** → `200 OK`: `{"success":true,"message":"BoardLink API is running","status":"healthy"}`
- **`GET /api/ready`** (`Cache-Control: no-store`):
  - Connected (`readyState === 1`): `200 OK` → `{"success":true,"status":"ready","database":"connected"}`
  - Unavailable (`readyState !== 1`): `503 Service Unavailable` → `{"success":false,"status":"not_ready","database":"disconnected"}`

## Verification & Security Audit Status

### Phase 6 Integration, Failure & Regression Results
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
3. **Upcoming Backend Phases:** Phase 7 (`env.js` full environment validation), Phase 8 (CORS & Helmet middleware), Phase 9 (ESLint + `eslint-plugin-security`), Phase 11 (Vitest & Supertest automated suite).

## Git Branch Workflow

- `main`: Protected baseline branch (`edbde9e`)
- `develop`: Active development branch for Week 1 setup and PR #1

## Environment Configuration

Copy `backend/.env.example` to `backend/.env` (and root `.env.example` to `.env` when using future Docker workflows). Never commit actual `.env` files or credentials; `.env` files are excluded by `.gitignore`, while `.env.example` templates remain tracked.
