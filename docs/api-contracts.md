# BoardLink – API Contracts

**Project:** BoardLink  
**Base URL (Local Development):** `http://localhost:5000/api`  
*(Docker and production base URLs are configured via frontend environment variables such as `VITE_API_BASE_URL`.)*

---

## 1. System Endpoints

### `GET /api/health`

Verifies that the Express HTTP server is running and able to handle requests, independent of database readiness.

- **Full URL:** `GET http://localhost:5000/api/health`
- **Success Status:** `200 OK`
- **Response Body:**
```json
{
  "success": true,
  "message": "BoardLink API is running",
  "status": "healthy"
}
```

---

### `GET /api/ready`

Verifies whether the Express application and MongoDB connection are ready to serve traffic by inspecting `mongoose.connection.readyState` via `isDatabaseReady()`.

- **Full URL:** `GET http://localhost:5000/api/ready`
- **Response Header:** `Cache-Control: no-store` (prevents browsers, proxies, or CDNs from caching stale readiness status)

#### Ready Response (`200 OK`)
Returned when `mongoose.connection.readyState === 1` (`connected`):
```json
{
  "success": true,
  "status": "ready",
  "database": "connected"
}
```

#### Unavailable Response (`503 Service Unavailable`)
Returned when `mongoose.connection.readyState !== 1` (`disconnected`, `connecting`, `disconnecting`, or unknown):
```json
{
  "success": false,
  "status": "not_ready",
  "database": "disconnected"
}
```

---

## 2. Database Readiness State Mapping

Evaluated purely by `backend/src/utils/databaseReadiness.js` (`isDatabaseReady(readyState)`):

| `readyState` | Mongoose Meaning | `isDatabaseReady` | HTTP Status | `status` | `database` |
| --- | --- | --- | --- | --- | --- |
| `0` | `disconnected` | `false` | `503` | `"not_ready"` | `"disconnected"` |
| `1` | `connected` | `true` | `200` | `"ready"` | `"connected"` |
| `2` | `connecting` | `false` | `503` | `"not_ready"` | `"disconnected"` |
| `3` | `disconnecting` | `false` | `503` | `"not_ready"` | `"disconnected"` |
| Any other | Unknown / uninitialized | `false` | `503` | `"not_ready"` | `"disconnected"` |

---

## 3. Standard Error Response Format

All error and unmatched route responses follow the standard JSON structure (`backend/src/utils/apiResponse.js` and error/notFound middlewares):

```json
{
  "success": false,
  "message": "Human-readable error description"
}
```

| Condition | HTTP Status | Example `message` |
| --- | --- | --- |
| Unmatched route (`/api/*` or root `/*`) | `404` | `"Route not found"` |
| Malformed JSON request body | `400` | `"Invalid JSON payload"` |
| Request body exceeds `100kb` limit | `413` | `"Request payload too large"` |
| Unexpected internal server error | `500` | `"Internal server error"` |

> Stack traces, internal error details (in production), database connection strings, and credentials are never included in API responses.

---

## 4. Frontend Integration Instructions (For GitHub Copilot)

- Read the API base URL from the frontend environment variable (`VITE_API_BASE_URL=http://localhost:5000/api` for Vite, or the confirmed framework equivalent) rather than hardcoding URLs.
- Use `GET /api/health` for lightweight process availability checks and `GET /api/ready` to confirm backend + MongoDB availability before loading application views.
- Always parse `response.ok` / HTTP status codes (`200` vs `503` / `4xx` / `500`) alongside the JSON `success` boolean, and gracefully render loading or service-unavailable UI states when `/api/ready` returns `503` or the API is unreachable.
- Do not cache `/api/ready` responses on the client; the backend explicitly sends `Cache-Control: no-store`.

---

## 5. Current Implementation Status & Expected Phase 6 Changes

- **Phase 5 Baseline Limitations:** Before Phase 6 MongoDB integration, the server starts without calling `mongoose.connect()`, so `GET /api/ready` returns `503` (`database: "disconnected"`). Additionally, full CORS and Helmet middleware (Phase 8) are not yet mounted in `app.js`, so cross-origin browser requests from a separate frontend origin will require Phase 8 CORS configuration.
- **Expected Behavior After Phase 6:** The server uses a fail-fast startup sequence that connects to MongoDB (`boardlink`) before binding HTTP port `5000`. Once running, `GET /api/ready` returns `200 OK` (`database: "connected"`), while `503 Service Unavailable` applies if the database connection drops or transitions out of state `1` while the HTTP server remains running.
