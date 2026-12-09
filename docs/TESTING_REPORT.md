# Testing Report

> Only verified test/build results are recorded here.

## Stage 1 — Environment & Build Verification
- **Date:** 2026-12-09
- **Checks Executed:**
  1. `npm.cmd run lint` — **PASSED** (`exit 0`).
  2. `npm.cmd run build` — **PASSED** (`exit 0`).
  3. `npm.cmd run dev` + `http://localhost:3000` — **PASSED** (`HTTP 200`).

## Stage 2 — Final Audit & Verification
- **Date:** 2026-12-10

### 1. Static Verification
- `npx.cmd tsc --noEmit` — **PASSED** (`exit 0`, zero TypeScript errors).
- `npm.cmd run lint` — **PASSED** (`exit 0`, zero ESLint errors/warnings).
- `npm.cmd run build` — **PASSED** (`exit 0`; `/`, `/_not-found`, `/auth/callback`, `/dashboard`, `/login`, `/signup` and `Proxy` built cleanly).
- `supabase/schema.sql` + `supabase/migrations/20261210_remove_test_executions_delete_policy.sql` — Verified `test_executions` allows only `SELECT` and `INSERT` (no `UPDATE` or `DELETE` RLS policies).

### 2. Unit Testing
- `npm.cmd test` (`node --test tests/*.test.ts`) — **PASSED** (`7/7` tests passed, `exit 0`):
  - Verified all 6 tables (`projects`, `requirements`, `test_cases`, `test_executions`, `bugs`, `quality_reports`) exist in `supabase/schema.sql`.
  - Verified RLS enabled on all 6 tables, `auth.uid()` ownership policies, `WITH CHECK` clauses, and strict append-only `test_executions` (no `UPDATE` or `DELETE` policy).
  - Verified CHECK constraints and `ON DELETE` behaviors.
  - Verified `loginSchema` and `signupSchema` Zod validation.
  - Verified `isProtectedPath` and `isAuthPath` route classification.
  - Verified `isSupabaseConfigured` and `getSupabaseEnv` missing/present env handling.

### 3. Live Integration Testing
- **Status:** **NOT VERIFIED**
- **Reason:** `.env.local` is not present (`Test-Path .env.local` → `False`); live `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` credentials are not configured yet.
- **Pending checks once `.env.local` and `supabase/schema.sql` are applied:** Database connection, 6-table existence in Supabase, live RLS toggle verification, registration, email confirmation, login, logout, session refresh persistence, and authenticated `/dashboard` access.

### 4. Multi-User Security (RLS) Testing
- **Status:** **NOT VERIFIED**
- **Reason:** Requires two live Supabase test accounts (`User A` and `User B`) against a configured Supabase project.
- **Pending checks:** Cross-user read/update/delete rejection on `projects`, `requirements`, `test_cases`, `bugs`, `quality_reports`, and `test_executions`, plus cross-project FK association rejection.

## Stage 3 — Dashboard & Project Management Verification
- **Date:** 2026-12-10
- **Static & Unit Checks Executed:**
  1. `npm.cmd test` (`node --test tests/*.test.ts`) — **PASSED** (`13/13` tests passed, `exit 0`):
     - Verified `createProjectSchema` and `updateProjectSchema` validation (required name, URL format, status enum, empty update rejection).
     - Verified `isValidUuid` and `isProtectedPath("/projects")` / `isProtectedPath("/projects/123")`.
     - Verified `computeDashboardMetrics` with empty datasets (no fabricated values) and realistic multi-table records.
  2. `npm.cmd run lint` — **PASSED** (`exit 0`).
  3. `npx.cmd tsc --noEmit` — **PASSED** (`exit 0`).
  4. `npm.cmd run build` — **PASSED** (`exit 0`; `/dashboard`, `/projects`, `/projects/[id]`, `/api/projects`, `/api/projects/[id]` built cleanly).
- **Live Supabase CRUD & Auth Integration:**
  - **Status:** **NOT VERIFIED** (`.env.local` not configured yet; live project creation/editing/deletion against Supabase PostgreSQL and live unauthorized cross-user API tests require `.env.local` and `supabase/schema.sql` applied).

## Stage 4 — Test Case Management & Manual Test Execution Verification
- **Date:** 2026-12-10

### 1. Automated Tests
- `npm.cmd test` — **PASSED** (`31/31`, `exit 0`; 7 Stage 2 + 6 Stage 3 + 18 Stage 4).
- Stage 4 coverage includes: create/update/execution Zod schemas and enum rejection, UUID guards, step-string parsing, latest-execution-per-case selection, latest-status vs historical metrics, pass-rate calculation over executed cases only, no fabricated values for empty data, history preservation on re-execution, static append-only checks (API/RLS/delete block), and schema/migration enum consistency (all Stage 4 values accepted, legacy `api`/`edge_case` retained).

### 2. Static Checks
- `npx.cmd tsc --noEmit` — **PASSED** (`exit 0`).
- `npm.cmd run lint` — **PASSED** (`exit 0`, zero errors/warnings).
- `npm.cmd run build` — **PASSED** (`exit 0`; production build includes `/api/projects/[id]/test-cases`, `/api/test-cases/[id]`, `/api/test-cases/[id]/executions`, `/projects/[id]/test-cases`, `/projects/[id]/test-cases/[testCaseId]`).

### 3. Runtime Route & API Guards (dev server, dummy Supabase env)
- Public pages `/`, `/login`, `/signup` → `200`.
- Protected pages `/dashboard`, `/projects`, `/projects/[id]`, `/projects/[id]/test-cases`, `/projects/[id]/test-cases/[testCaseId]` → `307` to `/login?redirectedFrom=...`.
- Unauthenticated `GET`/`POST /api/projects/[id]/test-cases`, `PATCH`/`DELETE /api/test-cases/[id]`, `POST /api/test-cases/[id]/executions` → `401`.
- `PATCH`, `PUT`, `DELETE /api/test-cases/[id]/executions` → `405` (append-only endpoint).

### 4. Browser Console / Network
- `/login` rendered the auth form; `/dashboard` and `/projects/[id]/test-cases` redirected to `/login?redirectedFrom=...` in-browser.
- **0** console errors/warnings and **0** failed network requests observed on those navigations.

### 5. Migration Review — `20261210_stage4_expand_test_case_enums.sql`
- SQL uses a transaction and only `DROP CONSTRAINT IF EXISTS` / `ADD CONSTRAINT CHECK` on `public.test_cases`; no DML, no table/column/RLS/FK changes.
- New priority list is a superset of the old list; new category list keeps both legacy values. Every previously valid row therefore satisfies the new constraints — no silent remap or deletion.
- Constraint names (`test_cases_priority_check`, `test_cases_category_check`) match PostgreSQL's default naming for the inline constraints in `schema.sql`, and `schema.sql` now reflects the migrated constraints for fresh installs.
- **Applied to live Supabase:** **NO — NOT APPLIED** (no credentials in this environment). "Existing records remain intact" is verified by SQL superset analysis, not by a live query.

### 6. Live Supabase Verification
- **Status:** **NOT VERIFIED**
- **Reason:** `.env.local` is absent; live authenticated test-case CRUD, execution insertion, RLS cross-user rejection, and metric aggregation against PostgreSQL were not executed. Do not treat the static/unit results above as live database proof.

## Stage 1–4 Completion Audit — 2026-12-10

Legend: **PASS** (verified) · **FAIL** (verified and failed) · **NOT VERIFIED** (could not be tested) · **NOT IMPLEMENTED** (missing).

### 1. Quality Gates (re-run this audit)
| Check | Result |
| --- | --- |
| `npm.cmd test` | **PASS** — 31/31 tests, `exit 0` |
| `npm.cmd run lint` | **PASS** — `exit 0`, zero errors/warnings |
| `npx.cmd tsc --noEmit` | **PASS** — `exit 0` |
| `npm.cmd run build` | **PASS** — production build succeeded with all Stage 3–4 routes |

### 2. Runtime Guards (dev server with real `.env.local`)
| Check | Result |
| --- | --- |
| `/`, `/login`, `/signup` return `200` | **PASS** |
| `/dashboard`, `/projects`, `/projects/[id]`, `/projects/[id]/test-cases`, `/projects/[id]/test-cases/[testCaseId]` redirect `307` → `/login?redirectedFrom=...` | **PASS** |
| Unauthenticated Stage 3–4 APIs return `401` | **PASS** |
| `GET`/`PUT`/`PATCH`/`DELETE` on `/api/test-cases/[id]/executions` return `405` | **PASS** |

### 3. Browser Verification
| Check | Result |
| --- | --- |
| Landing, login, signup render with correct titles | **PASS** |
| `/dashboard` redirects to login in-browser | **PASS** |
| Console errors/warnings | **PASS** — 0 |
| Failed network requests | **PASS** — 0 |

### 4. Live Supabase (configured project, anon key)
| Check | Result |
| --- | --- |
| Auth health endpoint | **PASS** — `200` |
| Auth settings endpoint | **PASS** — `200`; `mailer_autoconfirm=false`, `disable_signup=false` |
| All six tables present (`projects`, `requirements`, `test_cases`, `test_executions`, `bugs`, `quality_reports`) | **PASS** — each `select` returns `200` |
| Expected columns per table | **PASS** — column selects return `200` (no `PGRST204`) |
| Anonymous `INSERT` denied on all six tables | **PASS** — HTTP `401` / RLS `42501` |
| Anonymous `SELECT` returns no rows | **PASS** — `[]` (RLS) |
| Live `CHECK`/`FK`/index/trigger/policy definitions | **NOT VERIFIED** — PostgREST with anon key does not expose `pg_catalog`; no elevated credentials |
| Authenticated project/test-case CRUD, execution insert, cross-user RLS | **NOT VERIFIED** — no disposable test accounts; email auto-confirm is disabled, and account creation cannot be cleaned up without a service-role key |
| Stage 4 migration (`20261210_stage4_expand_test_case_enums.sql`) applied | **NOT VERIFIED** — cannot be determined safely with the anon key; fresh `schema.sql` already contains the expanded enums |

### 5. Security Checks
| Check | Result |
| --- | --- |
| No `SERVICE_ROLE`/service-role secret in `src/` or built client bundles | **PASS** |
| Only `NEXT_PUBLIC_*` variables used client-side | **PASS** |
| `.env.local` ignored by git; only `.env.example` tracked | **PASS** |
| Secret values printed in this audit | **PASS** — none |

### 6. Known Non-Blocking Observations
- Legacy categories `api` and `edge_case` remain valid in the database but were removed from the Stage 4 UI enum/labels; such rows would render an empty category badge and no matching edit option.
- No route-level `error.tsx` or `loading.tsx` files exist.
- Cosmetic import ordering in `src/components/test-cases/test-case-detail-client.tsx`.
