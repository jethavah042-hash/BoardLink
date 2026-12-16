# BoardLink – Developer Onboarding & Git Workflow Guide

**Project:** BoardLink  
**Active Development Branch:** `develop`  
**Base Branch:** `main`

---

## A. Prerequisites

Install the following compatible tools on your development workstation:

- **Node.js:** `>=20.19.0` (`>=20.0.0` backend; `>=20.19.0` required by Vite 8 frontend; tested on `v24.14.1`)
- **npm:** `>=10.0.0` (tested on `11.11.0`)
- **Git:** Any modern Git client (tested on `2.53.0.windows.2`)
- **MongoDB:** Local MongoDB Community Server or another authorized compatible MongoDB deployment (tested locally with MongoDB `8.3.2` and `mongosh`)
- **Code Editor:** Visual Studio Code (or any editor supporting JavaScript ES Modules and ESLint Flat Config)

Verify installed versions:

```powershell
node --version
npm --version
git --version
```

---

## B. Repository Access & Branch Workflow

> **Important Remote Status:** Local commits currently exist on the `develop` branch (`main` holds the initial baseline commit). Changes have **not yet been pushed** to GitHub, so cloning from GitHub and checking out remote `develop` applies only **after** the authorized initial push.

### Using the Existing Local Workspace
```powershell
cd BoardLink
git branch --show-current   # Should display: develop
```

### Future GitHub Clone Workflow (Post-Push)
```powershell
git clone https://github.com/jethavah042-hash/BoardLink.git
cd BoardLink
git switch develop
```

### Git Branching & Commit Rules
- **`main`:** Protected baseline branch (`edbde9e`). Never commit directly to `main` during feature/setup work.
- **`develop`:** Active integration branch for Week 1 setup. Uses phase-based Conventional Commits (`feat(...)`, `test(...)`, `chore(...)`, `docs(...)`).
  - *Historical note:* Phases 4 and 5 share one coherent combined commit (`1650ed8`) because routing and docs spanned both phases. Do not rewrite committed Git history.
- **Useful Inspection Commands:**
  ```powershell
  git status
  git branch --show-current
  git log --oneline --decorate --all
  git diff
  git diff --cached
  ```
- **Pending Release Steps:** Pushing `develop` to `origin` and opening Pull Request #1 (`develop` → `main`) remain pending until frontend UI development and final verification are complete.

---

## C. Dependency Installation

BoardLink keeps `backend/` and `frontend/` as independent packages with separate `package-lock.json` files (no npm workspaces or root `node_modules`). Install exact locked dependencies from the repository root:

```powershell
npm run install:backend
npm run install:frontend
```

*(Uses `npm --prefix <dir> ci`, which replaces `node_modules/` cleanly.)*

---

## D. Environment Setup

Create `backend/.env` and `frontend/.env` from their `.env.example` templates **only if missing** (never overwrite an existing configured `.env` file):

**Windows PowerShell:**
```powershell
if (-not (Test-Path backend\.env)) { Copy-Item backend\.env.example backend\.env }
if (-not (Test-Path frontend\.env)) { Copy-Item frontend\.env.example frontend\.env }
```

**POSIX Shell (Linux / macOS / Git Bash):**
```bash
[ -f backend/.env ] || cp backend/.env.example backend/.env
[ -f frontend/.env ] || cp frontend/.env.example frontend/.env
```

Default local template values (`backend/.env.example` and `frontend/.env.example`):
```dotenv
# backend/.env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/boardlink
CORS_ORIGIN=http://localhost:5173

# frontend/.env (publicly bundled in Vite browser assets — never store secrets here)
VITE_API_BASE_URL=http://localhost:5000/api
```

Never commit `.env` files or real credentials; `.gitignore` ignores all `.env*` files while keeping `.env.example` tracked.

---

## E. MongoDB Setup & Verification

1. Ensure your local MongoDB service is running on `127.0.0.1:27017` (database name: `boardlink`).
2. On Windows, verify the MongoDB service:
   ```powershell
   Get-Service MongoDB
   ```
3. Verify connectivity non-destructively using `mongosh` (assuming `mongosh` is on your `PATH`):
   ```powershell
   mongosh "mongodb://127.0.0.1:27017/boardlink" --quiet --eval "db.runCommand({ ping: 1 })"
   ```
   Expected result: `{ ok: 1 }`. *(Note: An empty `boardlink` database may not appear in database listings until a collection is created in future weeks; do not insert dummy records.)*

---

## F. Quality & Security Verification

Run the full-stack quality gate (backend ESLint + Vitest/coverage + frontend ESLint + Vite production build) and production audits:

```powershell
npm run check:fullstack
npm run audit:production
npm run audit:frontend
```

*(Note: `npm run audit:frontend` and `npm run audit:frontend:production` report `0` vulnerabilities, while `npm run audit:backend` currently exits `1` due to two moderate dev-only advisories in `minimatch@10.2.6` via `nodemon@3.1.14`. See [`docs/api-security.md`](api-security.md) and [`docs/frontend-setup.md`](frontend-setup.md) for details.)*

---

## G. Start & Verify Backend and Frontend

Start backend and frontend in **two separate terminals** from the repository root:

```powershell
# Terminal 1 – Backend API (port 5000 + MongoDB)
npm run dev:backend

# Terminal 2 – Frontend Vite Dev Server (port 5173)
npm run dev:frontend
```

Illustrative startup output:
```text
MongoDB connected successfully
Database: boardlink
BoardLink API server running on http://localhost:5000
Environment: development
```

Verify both system endpoints:

```powershell
curl.exe -i http://localhost:5000/api/health
curl.exe -i http://localhost:5000/api/ready
```

- `GET /api/health` → `200 OK` (`{"success":true,"message":"BoardLink API is running","status":"healthy"}`)
- `GET /api/ready` → `200 OK` (`{"success":true,"status":"ready","database":"connected"}`, `Cache-Control: no-store`)

---

## H. Stop the Backend

Press **`Ctrl+C`** in the interactive terminal running `npm run dev` or `npm start`.

- *Windows Signal Note:* On Windows, programmatic `taskkill` or `childProcess.kill('SIGTERM')` terminates processes externally rather than delivering POSIX `SIGINT`/`SIGTERM` signals. Do not terminate unrelated Node.js processes on your machine.

---

## I. Troubleshooting Guide

| Issue | Likely Cause | Safe Resolution |
| --- | --- | --- |
| `node` or `npm` not found | Node.js not installed or missing from `PATH` | Install Node.js `>=20.0.0` (LTS/v24), reopen terminal, verify `node --version` |
| Dependency install (`npm ci`) fails | Corrupted cache or file lock on `backend/node_modules` | Stop running backend/Vitest processes for BoardLink and rerun `npm run install:backend` |
| Missing `backend/.env` | Initial setup not copied yet | Run `Copy-Item backend\.env.example backend\.env` (if not present) |
| `Invalid environment configuration` (`NODE_ENV`) | `NODE_ENV` set to unsupported value or empty | Set `NODE_ENV` to `development`, `test`, or `production` |
| `Invalid environment configuration` (`PORT`) | `PORT` not an integer `1–65535` | Set `PORT=5000` (or valid integer `1–65535`) |
| `MONGODB_URI is required` or invalid URI | Missing/empty `MONGODB_URI` or invalid scheme | Set `MONGODB_URI=mongodb://127.0.0.1:27017/boardlink` |
| MongoDB connection error (`ECONNREFUSED`) | Local MongoDB service stopped | Start Windows service (`Start-Service MongoDB` as admin) or local `mongod` |
| `Port 5000 is already in use` (`EADDRINUSE`) | Another process/instance bound port `5000` | Stop your other BoardLink server terminal or change `PORT` in `backend/.env` |
| `403 Origin not allowed by CORS policy` | Request `Origin` missing from `CORS_ORIGIN` | Add exact `http://` or `https://` origin (no trailing `/`) to `CORS_ORIGIN` |
| Health API unreachable (`Connection refused`) | Backend server is not running | Start backend via `npm run dev` and confirm startup logs |
| `GET /api/ready` returns HTTP `503` | MongoDB disconnected after backend startup | Check MongoDB service health; verify `mongosh` ping succeeds |
| `npm run lint` fails | JS syntax/quality error or `eslint-plugin-security` warning | Fix code issue (`npm run lint:fix` for auto-fixable issues) and re-run `npm run lint` |
| `npm test` fails | Failing unit/integration assertion | Inspect failing Vitest output, fix regression, and re-run `npm test` |
| `npm run test:coverage` fails threshold | Coverage dropped below `85%` stmts/lines/funcs or `80%` branches | Add meaningful unit/integration tests covering missing branches |
| `npm run audit:backend` exits `1` | Known dev-only `minimatch` advisories via `nodemon` | Check `npm run audit:production` (currently `0` vulnerabilities); do not run `--force` |
