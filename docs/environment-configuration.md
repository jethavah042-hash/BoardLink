# BoardLink – Environment Configuration & Validation

**Project:** BoardLink  
**Module:** `backend/src/config/env.js`  
**Templates:** `backend/.env.example`, `.env.example`

---

## 1. Overview

All backend environment loading and validation is centralized in `backend/src/config/env.js`. During startup (`backend/src/server.js`), `getEnvConfig()` loads `backend/.env` (if present, without overriding pre-set process environment variables) and validates all required configuration **before** connecting to MongoDB or starting the Express HTTP server.

If any variable is missing or invalid, startup aborts immediately with exit code `1` and safe diagnostic messages that never print raw secret values or credentials.

---

## 2. Backend Environment Variables

| Variable | Required | Default (if omitted) | Validation Rules |
| --- | --- | --- | --- |
| `NODE_ENV` | Optional | `development` | Must be `development`, `test`, or `production` (empty string rejected). |
| `PORT` | Optional | `5000` | Must be a whole integer between `1` and `65535` (empty or non-numeric strings rejected). |
| `MONGODB_URI` | **Yes** | None | Non-empty `mongodb://` or `mongodb+srv://` URI with a valid non-empty host and no whitespace. |
| `CORS_ORIGIN` | **Yes** | None | Non-empty single origin or comma-separated list of exact `http://` or `https://` origins (`parsed.origin === origin`). No wildcards (`*`), paths, queries, or trailing slashes. |

---

## 3. Multiple Comma-Separated `CORS_ORIGIN` Support

`CORS_ORIGIN` accepts either a single origin or a comma-separated list (whitespace around commas is trimmed and duplicates are removed):

```env
# Single origin
CORS_ORIGIN=http://localhost:5173

# Multiple origins
CORS_ORIGIN=http://localhost:5173,http://127.0.0.1:5173
```

Validated output exposes both:
- `corsOrigin`: normalized comma-joined string
- `corsOrigins`: frozen array of validated origin strings consumed by `createApp()` and `createCorsOptions()` in `backend/src/config/cors.js`

Strict matching & policy notes:
- CORS matching uses exact string comparison (`http://localhost:5173` does not allow `http://localhost:5173/` or subdomains).
- Trailing slashes are rejected by `validateEnv()`.
- Credentialed CORS (`Access-Control-Allow-Credentials: true`) is disabled in Week 1 (`credentials: false`).

Rejected examples:
- `*` (wildcard origin disabled)
- `http://localhost:5173/` (trailing slash)
- `http://localhost:5173/app` (path component)
- `ftp://localhost:5173` (unsupported protocol)
- `http://localhost:5173,` (empty segment)

---

## 4. Security & Credential Protection

- `validateEnv()` and `validateMongoUri()` never include raw environment variable values, passwords, or connection strings in thrown errors.
- `backend/.env` and root `.env*` files are excluded from Git by `.gitignore`, while `backend/.env.example` and `.env.example` remain tracked templates containing safe local placeholders only.
- `backend/src/config/db.js` shares `validateMongoUri()` from `env.js` and redacts any `mongodb(+srv)://...` URI in error logs.

---

## 5. Local, Docker & Atlas URI Formats

- **Local Development:** `MONGODB_URI=mongodb://127.0.0.1:27017/boardlink`
- **Future Docker Compose:** `MONGODB_URI=mongodb://mongodb:27017/boardlink` *(Docker Desktop pending)*
- **Future MongoDB Atlas:** `MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-host>/boardlink` *(placeholder only)*

---

## 6. Module Exports (`backend/src/config/env.js`)

- `loadEnvFile({ envPath })` — loads `backend/.env` via `dotenv` (`quiet: true`, non-overriding).
- `validateMongoUri(rawUri)` — shared MongoDB URI validator used by both `validateEnv()` and `connectDB()`.
- `validateEnv(rawEnv)` — pure validator returning a frozen `{ nodeEnv, port, mongoUri, corsOrigin, corsOrigins }` object or throwing a safe multi-error `Error` (with `.details`).
- `getEnvConfig({ loadDotenv, envPath })` — loads `.env` (optional) and runs `validateEnv(process.env)`.
