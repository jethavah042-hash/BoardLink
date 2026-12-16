# BoardLink – System & Backend Architecture

**Project:** BoardLink  
**Runtime:** Node.js (`>=20.0.0` backend; `>=20.19.0` Vite 8 frontend; tested on `v24.14.1`) · JavaScript ES Modules  
**Backend Factory & Entrypoint:** [`backend/src/app.js`](../backend/src/app.js) (`createApp`) · [`backend/src/server.js`](../backend/src/server.js)  
**Frontend Foundation:** React `19.3.1` + Vite `8.4.4` + Tailwind CSS `4.3.5` ([`frontend/src/App.jsx`](../frontend/src/App.jsx), [`frontend/src/services/systemApi.js`](../frontend/src/services/systemApi.js))

---

## 1. Current System Architecture Overview

BoardLink implements the Week 1 backend API foundation (`boardlink-backend@0.1.0`) backed by MongoDB (`boardlink` database) alongside the Phase 3 frontend technical foundation (`boardlink-frontend@0.1.0` — React 19 + Vite 8 + Tailwind CSS v4 placeholder). GitHub Copilot UI/UX development (Phase 15) and Docker Compose orchestration (Phase 10) remain pending.

```mermaid
flowchart LR
    Frontend["Frontend Foundation (Vite :5173, React 19 + Tailwind v4)"]
    SystemApi["systemApi.js (Fetch GET /health & /ready)"]
    ApiClients["API / QA Clients (curl / Supertest)"]
    FutureUI["Full Copilot UI Views (Pending Phase 15)"]
    FutureDocker["Docker Compose Infra (Pending Phase 10)"]

    subgraph Backend["Express Backend (:5000, createApp)"]
        Sec["Helmet Security & CORS Middleware"]
        Parser["Body Parsers (100kb JSON & URL-encoded)"]
        Router["API Router (/api)"]
        Health["GET /api/health (Liveness)"]
        Ready["GET /api/ready (Readiness)"]
        NotFound["notFoundMiddleware (404)"]
        ErrHandler["errorMiddleware (400 / 403 / 413 / 500)"]
    end

    ReadyUtil["databaseReadiness.js (isDatabaseReady)"]
    Mongoose["Mongoose Connection (readyState)"]
    Mongo[("MongoDB (boardlink)")]

    FutureUI -. "Replaces placeholder App.jsx" .-> Frontend
    Frontend --> SystemApi
    SystemApi -. "Configured CORS HTTP/JSON" .-> Sec
    FutureDocker -. "Planned container runtime" .-> Backend
    FutureDocker -. "Planned container runtime" .-> Frontend

    ApiClients --> Sec --> Parser --> Router
    Router --> Health
    Router --> Ready
    Parser -. "404 unmatched" .-> NotFound
    Sec -. "403 CorsPolicyError" .-> ErrHandler
    Parser -. "400 / 413" .-> ErrHandler
    NotFound --> ErrHandler

    Ready --> ReadyUtil --> Mongoose
    Mongoose <-->|"connectDB / disconnectDB"| Mongo
```

**Key Architectural Distinction:**
- `GET /api/health` is an HTTP liveness check; it returns `200 OK` without querying or inspecting MongoDB.
- `GET /api/ready` checks the live in-memory `mongoose.connection.readyState` via `isDatabaseReady()` (no per-request database query is executed).

---

## 2. Backend Startup Flow

[`backend/src/server.js`](../backend/src/server.js) orchestrates an explicit **fail-fast** startup sequence inside `startServer()`:

```mermaid
flowchart TD
    Start["Start Process (node src/server.js)"] --> LoadEnv["Load & Validate Env (getEnvConfig)"]
    LoadEnv -->|"Invalid or missing vars"| ExitEnv["Log Safe Error -> exit(1)"]
    LoadEnv -->|"Valid frozen envConfig"| CreateApp["Create Express App createApp({ corsOrigins, nodeEnv })"]
    CreateApp --> ConnectDB["Connect MongoDB connectDB(envConfig.mongoUri)"]
    ConnectDB -->|"Initial connection fails"| CleanupAbort["Attempt disconnectDB() -> exit(1)"]
    ConnectDB -->|"Connected (readyState = 1)"| Listen["Start HTTP Server (envConfig.port)"]
    Listen -->|"EADDRINUSE or bind error"| CleanupBind["Log Safe Error -> disconnectDB() -> exit(1)"]
    Listen -->|"Listening"| Running["Server Operational (Logs URL & Environment)"]
```

- Environment loading and validation execute **before** creating the Express app or connecting to MongoDB.
- If `connectDB()` fails during startup, the HTTP server never binds a port.
- If HTTP binding fails after MongoDB connects (for example, `EADDRINUSE` on port `5000`), `server.js` invokes `await disconnectDB()` to release the database connection before exiting with code `1`.

---

## 3. API Request-Response Lifecycle

[`backend/src/app.js`](../backend/src/app.js) exports `createApp(config)` (both named and default export) so importing `app.js` never binds a port, never loads `.env`, and never connects to MongoDB. `createApp` requires a non-empty `corsOrigins` array with no permissive wildcard fallback.

Middleware executes strictly in this order:

1. `express()` initialization
2. `app.disable('x-powered-by')`
3. `createSecurityMiddleware({ nodeEnv })` — Helmet v9 HTTP security headers
4. `cors(createCorsOptions(corsOrigins))` — Exact origin allowlist evaluation & Express 5-compatible `OPTIONS` preflight (`204` approved, `CorsPolicyError` `403` rejected)
5. `express.json({ limit: '100kb' })`
6. `express.urlencoded({ extended: true, limit: '100kb' })`
7. `app.use('/api', apiRouter)` — Mounts `/api/health` and `/api/ready`
8. `notFoundMiddleware` — Returns HTTP `404` `{ success: false, message: 'Route not found' }` for unmatched `/api/*` and root routes
9. `errorMiddleware` — Handles `res.headersSent`, `CorsPolicyError` (`403`), malformed JSON (`400`), oversized payload (`413`), valid `4xx` errors, and unexpected `500` errors with URI redaction and production stack suppression

---

## 4. MongoDB Connection Lifecycle

Implemented in [`backend/src/config/db.js`](../backend/src/config/db.js):

- **`connectDB(uri)`:** Validates `uri` via `validateMongoUri()` (imported from `env.js`), deduplicates active (`readyState === 1`) and concurrent in-flight connection calls, connects using `serverSelectionTimeoutMS: 5000` and `connectTimeoutMS: 10000`, redacts `mongodb(+srv)://...` URIs from errors, and propagates failures to `server.js` without calling `process.exit()`.
- **`disconnectDB()`:** Safely returns `{ disconnected: true, alreadyDisconnected: true }` when `readyState === 0`, deduplicates concurrent disconnects, and awaits `mongoose.disconnect()`.
- **Lifecycle Events:** Registers single-instance listeners on `mongoose.connection` for `connected` (logs initial connection and database name once), `disconnected`, `reconnected`, and `error` (with URI redaction). Automatic reconnection is delegated to the MongoDB Node driver without custom infinite retry loops.

---

## 5. Graceful Shutdown Flow

```mermaid
flowchart TD
    Sig["SIGINT or SIGTERM Received"] --> Guard{"isShuttingDown?"}
    Guard -->|"true"| Ignore["Return Immediately (No-op)"]
    Guard -->|"false"| Arm["Set isShuttingDown = true & Arm 10s Unref'd Force-Exit Timer"]
    Arm --> CloseHTTP{"HTTP server active?"}
    CloseHTTP -->|"Yes"| WaitHTTP["Await server.close()"]
    CloseHTTP -->|"No"| CloseDB["Await disconnectDB()"]
    WaitHTTP --> CloseDB
    CloseDB --> ClearTimer["Clear Force-Exit Timer"]
    ClearTimer --> Exit["process.exit(0) or process.exit(1) on error"]
```

- **Windows Signal Limitation:** On Windows, external child-process termination (`taskkill` or `childProcess.kill('SIGTERM')`) terminates via OS `TerminateProcess` rather than delivering POSIX signals. Interactive `Ctrl+C` works in terminals, and the `SIGINT`/`SIGTERM` shutdown handler and duplicate-signal guard were verified via in-process signal emission.

---

## 6. Automated Testing & Root Script Delegation Architecture

- **Automated Testing Layers:**
  - **Unit Tests (`backend/tests/unit/`):** Pure tests and mocked Mongoose/Express doubles (`env`, `cors`, `db`, `error.middleware`, `apiResponse`, `databaseReadiness`).
  - **HTTP Integration Tests (`backend/tests/integration/`):** Supertest requests against ephemeral `createApp()` servers (`health`, mocked-state `readiness`, `cors`, `security`, `errors`, `app.factory`).
  - **Server Lifecycle Tests (`server.lifecycle.test.js`):** Isolated Node subprocesses (invalid env, empty URI, unreachable unused port) plus mocked `db.js`/`app.js` doubles for `EADDRINUSE` and shutdown.
  - **Live MongoDB Smoke Verification:** Executed separately via `npm run dev` + `curl.exe -i` against local MongoDB `8.3.2`.
- **Root Delegation:** [`package.json`](../package.json) delegates all backend and frontend commands cleanly via `npm --prefix backend ...` and `npm --prefix frontend ...` without npm workspaces or root dependencies.
- **Frontend Foundation Layer:** [`frontend/`](../frontend/package.json) uses independent ES Module dependencies (`react@19.3.1`, `vite@8.4.4`, `tailwindcss@4.3.5`), environment validation ([`frontend/src/config/env.js`](../frontend/src/config/env.js)), and a native Fetch API client ([`frontend/src/services/systemApi.js`](../frontend/src/services/systemApi.js)). See [`docs/frontend-setup.md`](frontend-setup.md) for the frontend module map.

---

## 7. Backend Folder Structure & Module Reference

```text
backend/
├── src/
│   ├── config/
│   │   ├── cors.js                  # CORS allowlist, CorsPolicyError, preflight options
│   │   ├── db.js                    # connectDB(), disconnectDB(), Mongoose lifecycle listeners
│   │   └── env.js                   # dotenv loader, validateMongoUri(), validateEnv(), getEnvConfig()
│   ├── controllers/
│   │   └── health.controller.js     # getHealth() and getReady() handlers
│   ├── middleware/
│   │   ├── error.middleware.js      # Centralized 4-arg Express error handler
│   │   ├── notFound.middleware.js   # HTTP 404 handler for unmatched routes
│   │   └── security.middleware.js   # Environment-aware Helmet v9 middleware factory
│   ├── models/                      # Reserved (empty during Week 1; no business schemas)
│   ├── routes/
│   │   ├── health.routes.js         # GET /health and GET /ready router
│   │   └── index.js                 # Centralized /api router mounting healthRouter
│   ├── services/                    # Reserved (empty during Week 1; no business services)
│   ├── utils/
│   │   ├── apiResponse.js           # sendSuccess() and sendError() JSON helpers
│   │   └── databaseReadiness.js     # Pure isDatabaseReady(readyState) helper
│   ├── app.js                       # createApp(config) Express factory (import-safe)
│   └── server.js                    # Entrypoint: env -> DB -> HTTP server -> graceful shutdown
├── tests/
│   ├── setup/test.setup.js          # Isolated test env & mock/env restoration
│   ├── unit/                        # 6 unit test suites (98 tests)
│   └── integration/                 # 7 integration test suites (39 tests)
├── .env.example                     # Tracked backend environment template
├── eslint.config.js                 # ESLint 9 Flat Config + eslint-plugin-security
├── vitest.config.js                 # Vitest & V8 coverage configuration
├── package.json                     # Independent backend manifest (boardlink-backend)
└── package-lock.json                # Locked backend dependency tree
```

| Module | Primary Responsibility | Key Exports |
| --- | --- | --- |
| [`backend/src/app.js`](../backend/src/app.js) | Configures Express middleware & routes | `createApp`, `default` |
| [`backend/src/server.js`](../backend/src/server.js) | Startup sequence & signal shutdown | Process entrypoint (no exports) |
| [`backend/src/config/env.js`](../backend/src/config/env.js) | Loads `.env` & validates config | `DEFAULT_BACKEND_ENV_PATH`, `loadEnvFile`, `validateMongoUri`, `validateEnv`, `getEnvConfig` |
| [`backend/src/config/db.js`](../backend/src/config/db.js) | Manages Mongoose connectivity | `connectDB`, `disconnectDB` |
| [`backend/src/config/cors.js`](../backend/src/config/cors.js) | Strict CORS options & error class | `createCorsOptions`, `isOriginAllowed`, `CorsPolicyError`, `CORS_ERROR_CODE`, `CORS_ALLOWED_METHODS`, `CORS_ALLOWED_HEADERS`, `CORS_PREFLIGHT_MAX_AGE_SECONDS` |
| [`backend/src/controllers/health.controller.js`](../backend/src/controllers/health.controller.js) | Health & readiness HTTP responses | `getHealth`, `getReady` |
| [`backend/src/middleware/security.middleware.js`](../backend/src/middleware/security.middleware.js) | Configures Helmet v9 headers | `createSecurityMiddleware` |
| [`backend/src/middleware/notFound.middleware.js`](../backend/src/middleware/notFound.middleware.js) | Handles unmatched routes (`404`) | `notFoundMiddleware` |
| [`backend/src/middleware/error.middleware.js`](../backend/src/middleware/error.middleware.js) | Centralized sanitized error response | `errorMiddleware` |
| [`backend/src/routes/index.js`](../backend/src/routes/index.js) | Registers `/api` sub-routers | `default` (`apiRouter`) |
| [`backend/src/routes/health.routes.js`](../backend/src/routes/health.routes.js) | Maps `/health` and `/ready` | `default` (`healthRouter`) |
| [`backend/src/utils/apiResponse.js`](../backend/src/utils/apiResponse.js) | Standard JSON response payloads | `sendSuccess`, `sendError` |
| [`backend/src/utils/databaseReadiness.js`](../backend/src/utils/databaseReadiness.js) | Evaluates Mongoose `readyState === 1` | `isDatabaseReady` |
