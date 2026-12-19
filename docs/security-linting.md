# BoardLink – Security Linting & Static Analysis Guide

**Project:** BoardLink  
**Configuration:** `backend/eslint.config.js`  
**Package:** `boardlink-backend@0.1.0` (`backend/package.json`)

---

## 1. Overview

BoardLink uses **ESLint (Flat Config)** paired with **`eslint-plugin-security`** to catch JavaScript bugs, unsafe coding patterns, and common security anti-patterns during development.

- **ESLint** performs static syntax and semantic analysis over ES Modules (`sourceType: 'module'`).
- **`eslint-plugin-security`** scans Node.js code for patterns associated with ReDoS, dynamic code execution, unsafe object injection, non-literal `fs`/`require`/`RegExp` usage, timing-attack comparisons, and hidden Unicode characters.

> **Important Security Boundaries:**
> - ESLint performs **static source code analysis** only; it identifies *potential* security problems.
> - `npm audit` checks **known dependency vulnerabilities**, which is separate from source code linting.
> - **Zero ESLint errors/warnings do not guarantee zero dependency or runtime vulnerabilities.**
> - Static analysis **does not replace** runtime security testing, dependency auditing, authentication, authorization, or manual code review.

---

## 2. Installed Linting Dependencies

Verified in `backend/package.json` and `backend/package-lock.json` on Node.js `v24.14.1` and npm `11.11.0`:

| Package | Installed Version | Purpose |
| --- | --- | --- |
| `eslint` | `9.39.5` | Core ESLint 9 CLI and Flat Config engine *(note: npm reports an end-of-support deprecation warning for `eslint@9.39.5`)* |
| `@eslint/js` | `9.39.5` | Official ESLint recommended JavaScript ruleset |
| `eslint-plugin-security` | `4.2.1` | Node.js static security analysis plugin (native Flat Config `recommended` preset) |
| `globals` | `17.15.0` | Standard Node.js global variable definitions (`globals.node`) |

---

## 3. Flat Config Architecture, Scope & Ignores

`backend/eslint.config.js` uses ESLint 9's modern ESM Flat Config array (no legacy `.eslintrc*` or `.eslintignore` files):

- **Included Scope (`files: ['**/*.js', '**/*.mjs', '**/*.cjs']`):**
  - All `backend/src/**/*.js` source modules (`app.js`, `server.js`, `config/*`, `controllers/*`, `middleware/*`, `routes/*`, `utils/*`)
  - `backend/eslint.config.js` itself
  - Future backend test files (e.g., Phase 11 Vitest/Supertest tests)
- **Ignored Paths:**
  - `node_modules/**`, `coverage/**`, `dist/**`, `build/**`, `logs/**`, `tmp/**`, `.vitest/**`

---

## 4. Configured Rules & Severities

### Recommended & Maintainability JavaScript Rules (`error`)
- `@eslint/js` `configs.recommended` (`no-undef`, `no-dupe-keys`, `no-unreachable`, `no-constant-condition`, `no-empty`, etc.)
- `no-unused-vars`: `error` with `{ argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' }` — preserves Express middleware/controller signatures such as `_req` and 4-argument `errorMiddleware(err, req, res, next)` without globally disabling unused-variable checks.
- `eqeqeq`: `['error', 'always']`
- `no-var`: `'error'`
- `prefer-const`: `'error'`
- `no-eval`: `'error'`
- `no-implied-eval`: `'error'`
- `no-new-func`: `'error'`
- `no-console`: `'off'` (required for server startup, shutdown, and sanitized error logging)

### Enabled Security Rules (`eslint-plugin-security` `configs.recommended` — `warn`)
All 15 rules from `eslint-plugin-security@4.2.1` are active (`--print-config` verified `securityRulesCount=15`):
- `security/detect-unsafe-regex`
- `security/detect-non-literal-regexp`
- `security/detect-non-literal-require`
- `security/detect-non-literal-fs-filename`
- `security/detect-eval-with-expression`
- `security/detect-pseudoRandomBytes`
- `security/detect-possible-timing-attacks`
- `security/detect-no-csrf-before-method-override`
- `security/detect-buffer-noassert`
- `security/detect-child-process`
- `security/detect-disable-mustache-escape`
- `security/detect-object-injection`
- `security/detect-new-buffer`
- `security/detect-bidi-characters`
- `security/detect-invisible-characters`

Because `npm --prefix backend run lint` enforces `--max-warnings 0`, **any security warning causes a non-zero exit (`1`)**.

---

## 5. npm Lint Commands & Workflows

```powershell
# Strict lint check (fails on any error or warning)
npm --prefix backend run lint

# Apply safe automatic fixes and verify zero warnings remain
npm --prefix backend run lint:fix
```

- **Automatic-Fix Workflow:** Run `npm --prefix backend run lint:fix` only when needed, then inspect `git diff` before accepting changes.
- **Manual Correction Workflow:** Review code quality and security findings, refactor unsafe patterns (such as replacing backtrack-prone regular expressions with linear-time parsing), and re-run `npm --prefix backend run lint`.
- **False-Positive Review Process:** Inspect the full data flow first to verify whether input is externally controlled; prefer safer refactoring over suppression. Only add a line-scoped `eslint-disable-next-line <rule> -- <reason>` comment when strictly justified.
- **Current Rule Suppressions:** **None** (`0` `eslint-disable` comments in the codebase).

---

## 6. Phase 9 Verification & Audit Summary

### Initial vs. Final Lint Results
- **Initial Run (`npm --prefix backend run lint`):** Exit `1`, `14` files inspected, `0` errors, **`1` warning**:
  - `backend/src/config/env.js:14:32` — `security/detect-unsafe-regex` on `MONGO_URI_HOST_PATTERN`.
  - **Resolution (Manual Fix):** Replaced the multi-quantifier host regex in `env.js` with a linear-time string authority helper `hasValidMongoAuthority()`. Zero automatic fixes or suppressions were needed.
- **Final Run (`npm --prefix backend run lint`):** Exit **`0`**, `14` files inspected, **`0` errors**, **`0` warnings**.

### Negative Lint Verification (`--stdin`, `--max-warnings 0`)
All 7 isolated negative fixtures failed as expected with exit code `1`:
1. Undefined variable → `no-undef`
2. Unused variable → `no-unused-vars`
3. Duplicate object key → `no-dupe-keys`
4. Unreachable statement → `no-unreachable`
5. `eval(s)` → `security/detect-eval-with-expression` & `no-eval`
6. ReDoS regex `/^(a+)+$/` → `security/detect-unsafe-regex`
7. Dynamic bracket lookup `o[k]` → `security/detect-object-injection` (warning failing `--max-warnings 0`)

### Regression Verification Results
- **Live Server (`npm --prefix backend run dev` + `curl.exe -i`):** All `6/6` live HTTP checks passed (`200` health, `200` ready with `Cache-Control: no-store`, `404` unknown, `200` approved origin, `403` rejected origin, `204` approved preflight).
- **Complete Backend Regression Suite (`16/16` checks passed, `0` failed):** Verified pure imports, `createApp()` validation, env precedence, linear-time `validateMongoUri()` refactor, fail-fast startup, MongoDB connect/disconnect/duplicate guard, readiness mapping, `404`/`400`/`413`, CORS & Helmet dev/prod HSTS, production error/URI sanitization, port-conflict DB cleanup, simulated `SIGTERM`/`SIGINT` graceful shutdown, root/backend-dir startup, `0` DB collections, and port `5000` release.

### Dependency Security Audit (`npm audit`)
- **Production (`npm --prefix backend audit --omit=dev`):** `0` vulnerabilities (exit `0`).
- **All (`npm --prefix backend audit`):** `2` moderate severity vulnerabilities (exit `1`) in dev-only transitive `minimatch@10.2.6` (`GHSA-g3hv-75wg-m249`, `GHSA-c859-jr93-m5j4`) via `nodemon@3.1.14`. `eslint@9.39.5`, `@eslint/js@9.39.5`, `eslint-plugin-security@4.2.1`, and `globals@17.15.0` introduced zero new advisories.

---

## 7. Troubleshooting & Future Integration

- **Troubleshooting:** If ESLint fails with `Cannot find package '@eslint/js'` or missing plugins, run `npm --prefix backend ci` to restore `backend/node_modules`. If `--format compact` is passed, note ESLint 9 removed built-in `compact`; use default `stylish` or `json`.
- **Future Frontend Lint Integration:** Pending Phase 3 confirmation of the frontend framework (`React JS 14` clarification), frontend browser/React ESLint rules will be added separately without altering backend rules.
- **Future Automated Testing & CI:** Phase 11 will add Vitest/Supertest tests (covered by `backend/eslint.config.js` via `**/*.js`); future CI pipelines can run `npm --prefix backend run lint` as a mandatory pre-merge gate.
