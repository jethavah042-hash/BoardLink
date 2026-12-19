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
- **Behavior Notes:** Indicates HTTP API liveness only; it does **not** prove database readiness and does **not** initiate or query MongoDB.
- **Verified Live Response:**
```json
{
  "success": true,
  "message": "BoardLink API is running",
  "status": "healthy"
}
```

---

### `GET /api/ready`

Verifies whether the Express application and MongoDB connection are ready to serve traffic by inspecting `mongoose.connection.readyState` via `isDatabaseReady()` (no per-request database query is executed).

- **Full URL:** `GET http://localhost:5000/api/ready`
- **Response Header:** `Cache-Control: no-store` (prevents browsers, proxies, or CDNs from caching stale readiness status)

#### Ready Response (`200 OK`)
Returned when `mongoose.connection.readyState === 1` (`connected`) — **verified live against local MongoDB `8.3.2` (`boardlink`)**:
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

## 3. CORS & Preflight Contracts (Phase 8)

### Approved Origin & No-Origin Requests
- Requests with an `Origin` matching an entry in `CORS_ORIGIN` (e.g., provisional `http://localhost:5173`) receive `Access-Control-Allow-Origin: <origin>` and `Vary: Origin`.
- Requests without an `Origin` header (such as `curl`, Postman, health checks) are allowed without setting a wildcard `Access-Control-Allow-Origin` header.
- `Access-Control-Allow-Credentials` is **not** enabled (`credentials: false`).

### `OPTIONS` Preflight Behavior
- Approved preflight requests return **`204 No Content`** with:
  - `Access-Control-Allow-Origin: <approved-origin>`
  - `Access-Control-Allow-Methods: GET,HEAD,POST,PUT,PATCH,DELETE,OPTIONS`
  - `Access-Control-Allow-Headers: Content-Type,Authorization`
  - `Access-Control-Max-Age: 600`

### Rejected Origin (`403 Forbidden`)
Requests (including `OPTIONS` preflight) carrying an unapproved `Origin` are rejected prior to route handlers without `Access-Control-Allow-Origin`:
```json
{
  "success": false,
  "message": "Origin not allowed by CORS policy"
}
```

---

## 4. Standard Error Response Format

All error and unmatched route responses follow the standard JSON structure (`backend/src/utils/apiResponse.js` and error/notFound middlewares):

```json
{
  "success": false,
  "message": "Human-readable error description"
}
```

| Condition | HTTP Status | Example `message` |
| --- | --- | --- |
| Unapproved `Origin` header | `403` | `"Origin not allowed by CORS policy"` |
| Unmatched route (`/api/*` or root `/*`) | `404` | `"Route not found"` |
| Malformed JSON request body | `400` | `"Invalid JSON payload"` |
| Request body exceeds `100kb` limit | `413` | `"Request payload too large"` |
| Unexpected internal server error | `500` | `"Internal server error"` |

> Stack traces, internal error details (in production), database connection strings, CORS allowlists, and credentials are never included in API responses.

---

## 5. Startup & MongoDB Integration Behavior

- **MongoDB Integration Status:** Connected to local MongoDB (`mongodb://127.0.0.1:27017/boardlink`, server `8.3.2`) via `backend/src/config/db.js`.
- **Fail-Fast Startup Policy:** During server startup (`backend/src/server.js`), environment configuration is validated first, then MongoDB connects before HTTP port `5000` binds.
- **When HTTP `503` Applies:** Once the HTTP server is running, if the MongoDB connection drops or transitions out of `readyState === 1`, `GET /api/health` continues returning `200` while `GET /api/ready` immediately returns `503 Service Unavailable` with `Cache-Control: no-store`.

---

## 6. Frontend Integration Instructions (For GitHub Copilot)

- Read the API base URL from the frontend environment variable (`VITE_API_BASE_URL=http://localhost:5000/api` for Vite, or the confirmed framework equivalent) rather than hardcoding URLs.
- Ensure the active frontend origin (e.g., provisional `http://localhost:5173`) is listed in backend `CORS_ORIGIN`.
- Do not enable `credentials: 'include'` / `withCredentials: true` (credentialed CORS is disabled in Week 1).
- Use `GET /api/health` for process availability checks and `GET /api/ready` to confirm backend + MongoDB availability before loading application views.
- Always handle network errors, `503` responses from `/api/ready`, and note that browsers may block JavaScript access to error response bodies when a request fails a CORS check (`403`).
- Do not cache `/api/ready` responses on the client; the backend explicitly sends `Cache-Control: no-store`.
- Frontend code must never store or expose MongoDB credentials.

---

## 7. API Usage Examples

### Windows PowerShell (`curl.exe`)
```powershell
# Health & readiness
curl.exe -i http://localhost:5000/api/health
curl.exe -i http://localhost:5000/api/ready

# Unknown route (404)
curl.exe -i http://localhost:5000/api/unknown

# Approved vs rejected CORS origin
curl.exe -i -H "Origin: http://localhost:5173" http://localhost:5000/api/health
curl.exe -i -H "Origin: https://unknown.example" http://localhost:5000/api/health

# Approved OPTIONS preflight (204)
curl.exe -i -X OPTIONS "http://localhost:5000/api/health" -H "Origin: http://localhost:5173" -H "Access-Control-Request-Method: GET" -H "Access-Control-Request-Headers: Content-Type, Authorization"
```

### Portable POSIX Shell (`curl`)
```bash
curl -i http://localhost:5000/api/health
curl -i http://localhost:5000/api/ready
curl -i http://localhost:5000/api/unknown
curl -i -H "Origin: http://localhost:5173" http://localhost:5000/api/health
curl -i -H "Origin: https://unknown.example" http://localhost:5000/api/health
curl -i -X OPTIONS "http://localhost:5000/api/health" \
  -H "Origin: http://localhost:5173" \
  -H "Access-Control-Request-Method: GET" \
  -H "Access-Control-Request-Headers: Content-Type, Authorization"
```
