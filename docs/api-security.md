# BoardLink – API Security & CORS Reference

**Project:** BoardLink  
**Modules:** `backend/src/config/cors.js`, `backend/src/middleware/security.middleware.js`, `backend/src/app.js`, `backend/src/middleware/error.middleware.js`

---

## 1. Security Architecture & Middleware Order

[`backend/src/app.js`](../backend/src/app.js) exposes an import-safe application factory `createApp({ corsOrigins, nodeEnv })` that requires explicit validated `corsOrigins` (with no permissive wildcard fallback). Middleware executes in the following order:

1. `express()` initialization
2. `app.disable('x-powered-by')`
3. `createSecurityMiddleware({ nodeEnv })` (Helmet v9 HTTP security headers)
4. `cors(createCorsOptions(corsOrigins))` (Environment-driven CORS & Express 5-compatible `OPTIONS` preflight handling)
5. `express.json({ limit: '100kb' })`
6. `express.urlencoded({ extended: true, limit: '100kb' })`
7. `/api` centralized routes (`healthRouter`)
8. `notFoundMiddleware` (`404`)
9. `errorMiddleware` (standardized error handling including `CorsPolicyError` → `403`)

---

## 2. CORS Configuration Reference

Implemented in `backend/src/config/cors.js` (`createCorsOptions(corsOrigins)` and `isOriginAllowed(origin, allowedOrigins)`):

- **Origin Matching:** Exact string matching against validated `http://` or `https://` entries from `CORS_ORIGIN` (no wildcards `*`, no substring matching, no suffix matching, no mutation of the frozen allowlist).
- **Multiple Origins:** Configured via comma-separated `CORS_ORIGIN`, e.g.:
  ```env
  CORS_ORIGIN=http://localhost:5173,http://127.0.0.1:5173
  ```
- **Approved Origins:** Receive `Access-Control-Allow-Origin: <request-origin>` and `Vary: Origin`.
- **Rejected Origins (including unknown domains, wrong ports, attacker lookalike domains, subdomains, `ftp://`, literal `null`, `*`, malformed strings, paths/credentials):** Rejected via `CorsPolicyError` (`code: 'CORS_ORIGIN_NOT_ALLOWED'`, `statusCode: 403`), returning:
  ```json
  {
    "success": false,
    "message": "Origin not allowed by CORS policy"
  }
  ```
  Response omits `Access-Control-Allow-Origin`, does not reveal the configured allowlist or rejected origin, and includes no stack traces.
- **No-Origin Requests (`origin === undefined`):** Permitted (supporting `curl`, Postman, server-to-server calls, and Docker health checks) without setting a wildcard `Access-Control-Allow-Origin: *` header.
- **Allowed Methods:** `GET`, `HEAD`, `POST`, `PUT`, `PATCH`, `DELETE`, `OPTIONS`
- **Allowed Request Headers:** `Content-Type`, `Authorization`
- **Credentials Policy:** `credentials: false` (no `Access-Control-Allow-Credentials: true`)
- **Preflight (`OPTIONS`):** Handled at application middleware level (Express 5 compatible, without `app.options('*', ...)` wildcard routes), returning HTTP `204` with `Access-Control-Max-Age: 600` (600 seconds) for approved origins and HTTP `403` for rejected origins.

---

## 3. Helmet Security Headers & Environment Behavior

Implemented in `backend/src/middleware/security.middleware.js` (`createSecurityMiddleware({ nodeEnv })`) using `helmet@9.0.0`:

| Header | Development (`nodeEnv !== 'production'`) | Production (`nodeEnv === 'production'`) |
| --- | --- | --- |
| `X-Powered-By` | Removed | Removed |
| `X-Content-Type-Options` | `nosniff` | `nosniff` |
| `X-Frame-Options` | `SAMEORIGIN` | `SAMEORIGIN` |
| `Referrer-Policy` | `no-referrer` | `no-referrer` |
| `Cross-Origin-Opener-Policy` | `same-origin` | `same-origin` |
| `Cross-Origin-Resource-Policy` | `same-origin` | `same-origin` |
| `Origin-Agent-Cluster` | `?1` | `?1` |
| `X-DNS-Prefetch-Control` | `off` | `off` |
| `X-Permitted-Cross-Domain-Policies` | `none` | `none` |
| `Content-Security-Policy` | Helmet defaults **without** `upgrade-insecure-requests` | Full Helmet defaults **including** `upgrade-insecure-requests` |
| `Strict-Transport-Security` | **Disabled** (local plain HTTP exception) | Enabled (`max-age=31536000; includeSubDomains`) |

**Documented Development Exceptions:** In non-production environments, `strictTransportSecurity: false` and `upgrade-insecure-requests: null` prevent browsers on plain HTTP `http://localhost:5000` / `http://localhost:5173` from being forced to HTTPS while keeping all other Helmet protections active.

---

## 4. Verification Summary (HTTP-Level)

- **Live `curl.exe -i` against `npm --prefix backend run dev` + MongoDB `8.3.2` (`boardlink`):**
  - `GET /api/health` (`Origin: http://localhost:5173`) → `200 OK`, `Access-Control-Allow-Origin: http://localhost:5173`, `Vary: Origin`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: no-referrer`, no `X-Powered-By`, no `Strict-Transport-Security`.
  - `GET /api/ready` (`Origin: http://localhost:5173`) → `200 OK`, `Cache-Control: no-store`, `{"success":true,"status":"ready","database":"connected"}`.
  - `GET /api/health` (`Origin: https://unknown.example`) → `403 Forbidden`, `{"success":false,"message":"Origin not allowed by CORS policy"}`, no `Access-Control-Allow-Origin`.
  - `GET /api/health` (no `Origin`) → `200 OK`, no `Access-Control-Allow-Origin`.
  - `OPTIONS /api/health` (`Origin: http://localhost:5173`) → `204 No Content`, `Access-Control-Allow-Methods: GET,HEAD,POST,PUT,PATCH,DELETE,OPTIONS`, `Access-Control-Allow-Headers: Content-Type,Authorization`, `Access-Control-Max-Age: 600`.
  - `OPTIONS /api/health` (`Origin: https://unknown.example`) → `403 Forbidden`, no `Access-Control-Allow-Origin`.
- **Isolated Verification:** Verified multi-origin & HTTPS allowlists, all 9 rejected-origin categories, Helmet headers across 7 response types, and production `Strict-Transport-Security: max-age=31536000; includeSubDomains` + CSP `upgrade-insecure-requests`. *(HTTP-level checks only; no browser UI test executed.)*

---

## 5. Dependency Audit & ESLint Maintenance Status

- **Production Audit (`npm run audit:production`):** `0` vulnerabilities (exit `0`).
- **Full Development Audit (`npm run audit:backend`):** `2` moderate severity vulnerabilities (exit `1`) affecting dev-only transitive `minimatch@10.2.6` (`GHSA-g3hv-75wg-m249`, `GHSA-c859-jr93-m5j4`) via `nodemon@3.1.14`.
  - *Remediation Status:* `npm audit fix --force` downgrades `nodemon` to `3.1.11` (breaking change) and was not executed without explicit approval. Development advisories are tracked as unresolved risks rather than dismissed as harmless.
- **ESLint Maintenance Status:** `eslint@9.39.5` is the final `9.x` `maintenance` release (npm emits a support-deprecation warning; `eslint@10.17.0` major upgrade is deferred pending compatibility review).

---

## 6. Security Boundaries & Known Limitations

- **BoardLink is not production-ready or fully secure.** The implemented controls establish a Week 1 development security baseline only.
- **CORS does not authenticate clients:** `Origin` headers are browser-enforced and easily spoofed by non-browser clients; CORS is never a substitute for authentication.
- **CORS does not replace authorization:** Allowed methods/headers restrict browser preflight permissions, not server-side access control.
- **Helmet does not make the application completely secure:** Security headers provide defense-in-depth at the HTTP response layer only (`100kb` request body limits and error/URI sanitization complement this layer).
- **HTTPS/TLS termination is not implemented:** Enabling HSTS headers in production config does not configure TLS certificates or HTTPS termination (handled by reverse proxy/load balancer in deployment).
- **Static Security Linting Boundary:** Backend source code is checked by ESLint + `eslint-plugin-security` (see [`docs/security-linting.md`](security-linting.md)), which complements—but does not replace—dependency auditing (`npm audit`) and runtime security testing.
- **Not Implemented (Out of Week 1 Scope):** Authentication, authorization, role-based access control (RBAC), business-specific input validation, rate limiting, CSRF middleware, production deployment hardening, and container runtime security verification.

---

## 7. Frontend Integration Handoff Notes (For GitHub Copilot)

- **Backend API Base URL:** `http://localhost:5000/api`
- **Health Endpoint:** `GET /api/health`
- **Readiness Endpoint:** `GET /api/ready`
- **Provisional Frontend Origin:** `http://localhost:5173` (must be included in backend `CORS_ORIGIN`; strict exact-origin matching rejects trailing slashes).
- **Credentials:** `credentials: false` — do not configure `credentials: 'include'` or `withCredentials: true` on Week 1 API calls.
- **Secrets:** Frontend code must never contain or expose MongoDB URIs or credentials.
- **Error Handling:** Frontend must handle network failures, `503` service unavailable responses from `/api/ready`, and note that browsers may block JavaScript from reading response bodies on CORS-rejected (`403`) requests due to omitted `Access-Control-Allow-Origin` headers.
