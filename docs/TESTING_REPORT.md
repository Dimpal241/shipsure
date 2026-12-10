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

### 5a. Migration Review — `20261210_stage5_expand_test_case_categories.sql`
- Adds `negative` and `boundary` to the user-facing category set by recreating `test_cases_category_check` with all ten values (`functional`, `negative`, `boundary`, `security`, `performance`, `ui`, `integration`, `edge_case`, `other`, `api`).
- Statement set is `BEGIN` → `DROP CONSTRAINT IF EXISTS` → `ADD CONSTRAINT CHECK` → `COMMIT`. No DML, no `UPDATE`/`DELETE`, no table/column/index/RLS/FK changes; every previously valid value remains valid.
- Static test `schema and migrations allow all category values and keep legacy ones` asserts all ten values exist in `schema.sql` and this migration, that legacy values survive in the Stage 4 migration, and that neither migration contains DML or touches another table. **PASS**.
- **Applied to live Supabase:** **YES** — applied and verified by the project owner on 2026-12-10. The agent has no DDL access, but the live E2E save of `negative` and `boundary` rows succeeded (see §4a), which proves the new constraint is active.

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
- Legacy categories (`integration`, `edge_case`, `other`, `api`) are not offered for new cases but remain valid in the database. All ten values now have labels, so existing rows render correctly; legacy values appear in list filters and the edit/generate selects only when a row actually uses them.
- No route-level `error.tsx` or `loading.tsx` files exist.
- Cosmetic import ordering in `src/components/test-cases/test-case-detail-client.tsx`.

## Stage 5 — Gemini AI Test Case Generation Verification
- **Date:** 2026-12-10

### 1. Automated Tests (mocked Gemini; no real API calls)
- `npm.cmd test` — **PASS** (`47/47`, `exit 0`; 31 prior + 15 Stage 5 + 1 category UI/label test).
- Coverage:
  - Valid JSON (including code-fenced JSON) parsed, normalized, and mapped to requirement IDs.
  - Invalid JSON, missing `expected_result`, empty steps, unsupported priority/category rejected (`invalid_response`, no drafts returned).
  - Out-of-range `requirement_index` resolves to `null`.
  - Missing API key returns `not_configured` without invoking the model.
  - Model/API exceptions map to `api_error`; HTTP 429 maps to `rate_limited`.
  - Successful generation returns no more than the requested count.
  - Prompt includes supplied context/requirements and the “do not invent requirements” instruction.
  - Request schema rejects `count` 0/11/2.5, malformed UUIDs, >20 requirements, and >5000-char context.
  - Approved drafts pass `createTestCaseSchema` and `bulkSaveTestCasesSchema`; empty/over-20 batches rejected.
  - Static route checks: generate route requires auth/ownership and contains no insert/update/delete; bulk route requires auth/ownership, sets `source = "ai"`, and confines requirements to the project.
  - Category aliases: `Usability/UI → ui`, `Edge Case/EDGE-CASE/edgecase → boundary`, `Negative → negative`, `Boundary → boundary`.
  - Category consistency: `testCaseCategoryValues` holds exactly the ten DB-valid values; `testCaseCategoryOptions` exposes exactly the six user-facing ones; every stored value has a label (`ui → "Usability"`); `schema.sql` and the Stage 5 migration both allow all ten values; the migration contains no DML and no other table changes.

### 1a. Category Consistency (2026-12-10)
| Check | Result |
| --- | --- |
| User-facing options are exactly Functional, Negative, Boundary, Security, Performance, Usability | **PASS** (unit test asserts the six `testCaseCategoryOptions`) |
| Stored validation/DB allow the full ten-value union incl. legacy `integration`/`edge_case`/`other`/`api` | **PASS** (unit + source assertions) |
| `usability`/`ui` → `ui`; edge-case variants → `boundary`; unknown values rejected | **PASS** (unit) |
| Create form, list filter, and AI-draft selects show six options; a legacy value stays visible when editing a legacy row | **PASS** (source review; no component tests) |
| Additive migration exists and is data-preserving | **PASS** (static SQL review) |
| Migration applied to the live Supabase project | **PASS** — applied by owner; proven effective by successful live save of `negative`/`boundary` rows |

### 2. Static Checks
- `npx.cmd tsc --noEmit` — **PASS** (`exit 0`).
- `npm.cmd run lint` — **PASS** (`exit 0`).
- `npm.cmd run build` — **PASS** (`exit 0`; includes `/api/projects/[id]/test-cases/generate` and `/api/projects/[id]/test-cases/bulk`).

### 3. Runtime Guards (dev server, real `.env.local`)
- Unauthenticated `POST /api/projects/[id]/test-cases/generate` → `401`.
- Unauthenticated `POST /api/projects/[id]/test-cases/bulk` → `401`.
- `GET` on both routes → `405`.
- Unauthenticated `/projects/[id]/test-cases` → `307` to `/login?redirectedFrom=...`.

### 4. Live Integration
- **2026-12-10 (updated):** `GEMINI_API_KEY` is now present in `.env.local`. A live server-side call through `generateTestCases()` (not the authenticated UI) returned **PASS**: `error: null`, 3 drafts, valid priorities/categories, steps, and expected results.
- Two live blockers were found and fixed during this check:
  1. `gemini-2.5-flash` returns HTTP 404 for new keys (“no longer available to new users”; Google recommends `gemini-3.5-flash-lite`). The default model is now `gemini-3.5-flash` (verified live; `gemini-3.5-flash-lite` also works), and `.env.example`, `README.md`, and the local `GEMINI_MODEL` were updated.
  2. The original `responseJsonSchema` (nested array `minItems`/`maxItems` plus integer `minimum`/`maximum`) was rejected with HTTP 400 (“schema produces a constraint that has too many states”). The Gemini schema now sends shape/required/enums only; Zod still enforces the strict limits (1–12 cases, 1–50 steps, ≤5 assumptions, ≤20 requirement index).
- **VERIFIED (live):** the authenticated generate → review → bulk-save UI flow and live Supabase persistence (details below).

### 4a. Authenticated E2E — PASS (2026-12-10, after migration)
Target flow: sign in → open project → Generate with AI → review/edit/remove/select → Save → confirm rows in the correct project.

**Setup:** Supabase auth settings returned `mailer_autoconfirm=true` and signup enabled, so a disposable account (`shipsure.e2e.<epoch>@example.com`) was created through the app's `/signup` form and landed on `/dashboard` with an active session. A project (`E2E Readiness App`, with description, no requirements) was created through the UI.

| Check | Result |
| --- | --- |
| Sign up / sign in and dashboard render with real session | **PASS** |
| Test Cases page redirect for signed-in user; Category filter lists exactly Functional, Negative, Boundary, Security, Performance, Usability | **PASS** |
| `POST /generate` from UI | **PASS — 200** (~2 min, 5 drafts, 3 assumptions) |
| Draft content: titles, descriptions, preconditions, 3 steps each, expected results | **PASS** |
| Draft categories/priorities | **PASS — functional/critical, negative/high, boundary/medium, usability/medium, functional/high** |
| Edit a draft title in review | **PASS** (`E2E-EDITED: …` persisted) |
| Remove a draft | **PASS** (5 → 4 cards) |
| Select/unselect | **PASS** ("Save 3 Selected Cases" ↔ "Save 4 Selected Cases") |
| Bulk save | **PASS — 201**, toast "4 AI-generated test cases saved." |
| Rows appear in Test Cases list and detail page (all fields) | **PASS** |
| Persisted rows via app API | **PASS — 4 rows, `source="ai"` on all, categories `functional`/`negative`/`boundary`/`ui`, correct `project_id`, steps=3, expected_result present** |
| `negative` and `boundary` save successfully (proves Stage 5 migration is effective) | **PASS** |
| Unauthenticated `POST /generate` → `401`; unauthenticated test-case page → `307` to login | **PASS** |
| Error handling: no context → `400`; `count=11` → `400`; foreign requirement → `400`; empty bulk → `400` | **PASS** |
| Gemini failure paths (service layer): missing key → `not_configured`; bad model → `api_error`; invalid JSON → `invalid_response` | **PASS** |
| Console/network for the session | 0 unexpected errors; the only 4 console errors and 4 non-2xx responses are the deliberate 400 probes; generate 200, bulk 201 |

**BLOCKED — manual action or feature gap (not counted as passing):**
| Item | Status |
| --- | --- |
| Generate using an *existing requirement* | **BLOCKED — no requirement exists and Stages 1–5 provide no UI/API to create requirements.** Generation was verified via project description + context instead; requirement association remains covered by unit tests only. |
| Cross-user ownership rejection (User B accessing User A's project) | **NOT VERIFIED** — needs a second independent browser session/account. Static/unit route checks and RLS source are verified; single-account `401`/`404` behavior confirmed. |
| Gemini API failure shown in the UI (banner/toast) | **NOT VERIFIED in UI** — forcing upstream failure requires changing `GEMINI_MODEL`/key in the running dev server; the error mapping itself is verified at the service layer and in unit tests. |
| Server-terminal logs | **NOT ACCESSIBLE** — dev server is the user's process; no 5xx responses and no unexpected browser console errors were observed. |
| Rate-limit `429` path | **NOT VERIFIED live** (cannot trigger on demand; covered by unit test). |

**Test data left for inspection:** the disposable project and 4 AI cases remain in Supabase under the disposable account so the rows can be inspected in the Supabase Table Editor. The temporary empty project used for the 400 checks was deleted. The disposable auth user remains (deleting it requires dashboard/service-role access).

### 4b. Browser Verification After Category Changes (2026-12-10)
- In-app browser at `http://localhost:3000/dashboard` while unauthenticated → redirected to `/login`; **0** console errors/warnings.
- `npm.cmd run build` regenerated 13/13 pages with no prerender error, so the `io()` fix and category edits compile in production mode.

### 5. Security Checks
- Gemini is called only from a route handler; the key is read from `GEMINI_API_KEY` and never referenced in client components or `NEXT_PUBLIC_*`.
- Generation verifies auth, project ownership, and requirement ownership; generated drafts are never auto-saved.
- Bulk save re-validates every case and rejects cross-project requirements; RLS remains the second ownership gate.
- Live checks confirmed the key is used server-side only; its value was never printed, logged, or committed.

## Dashboard Prerender Stability Fix — `Date.now()`
- **Date:** 2026-12-10

### 1. Issue
- Signed-in requests to `/dashboard` failed with `Next.js encountered the unstable value Date.now() while prerendering`, reported at `src/app/(dashboard)/layout.tsx:32` (`AuthenticatedShell`).
- No `Date.now()`, `Math.random()`, `crypto.randomUUID()`, or zero-argument `new Date()` existed in application source.

### 2. Root Cause
- `getAuthenticatedUser()` → `supabase.auth.getUser()` → `@supabase/auth-js` `__loadSession` reads `Date.now()` for session expiry (`node_modules/@supabase/auth-js/dist/main/GoTrueClient.js:2541`; stack confirmed through `_getUser`).
- The app enables `cacheComponents` and `partialPrefetching` (`next.config.ts`). Per Next 16 docs (`app/api-reference/functions/io.md`, “Synchronous IO after request data”), awaiting `cookies()` does **not** exclude later time reads from the runtime prerender, even inside `<Suspense>`.

### 3. Fix
- `src/lib/supabase/server.ts`: `createClient()` now calls `await io()` (`next/cache`) before `cookies()`/Supabase work, excluding these calls from prerender. All existing Suspense boundaries and auth/redirect behavior are unchanged; route handlers are unaffected (`io()` resolves immediately outside prerender).
- `src/lib/date-format.ts` (new) + dashboard activity list and project detail: replaced locale-dependent `toLocaleDateString()` with a deterministic UTC formatter (`formatDateUtc`). No unstable or locale-dependent calls remain in `src/` (except the explanatory comment).

### 4. Verification
- **Pre-fix reproduction:** with a simulated session cookie, `/login` logged the `Date.now()` prerender error (01:13:29); a temporary route replicating the old auth path also errored (01:17:24).
- **Post-fix:** the same `/login` probe produced no new error; a temporary route using the fixed helper (`getAuthenticatedUser`) produced no error. Both temporary routes were deleted.
- **Source evidence:** `Date.now` stack shows `GoTrueClient.__loadSession` → `_getUser`; no clock read originates in app code.
- **Quality gates after fix:** `npm.cmd test` **PASS** (46/46), `npm.cmd run lint` **PASS**, `npx.cmd tsc --noEmit` **PASS**, `npm.cmd run build` **PASS** (13/13 pages, `/dashboard` remains Partial Prerender).
- **Runtime guards:** `/login` and `/signup` `200`; unauthenticated `/dashboard` and `/projects` `307` to `/login?redirectedFrom=...`; `/api/projects` `401` (GET and POST).
- **NOT VERIFIED in-agent:** signed-in dashboard load and Dashboard ↔ Projects navigation. The in-app browser uses a separate profile and the sign-in did not register there; no credentials were handled by the agent. The user reported resolving the issue during manual dashboard testing.

## Stage 6 — Requirements, Bug Tracking & Coverage Analytics (2026-12-10)

### 1. Automated Tests
- `tests/stage6.test.ts` (17 tests) covers requirement/bug Zod schemas (defaults, trimming, enum/UUID rejection, non-empty updates), deterministic coverage math (`null` with zero requirements, foreign links ignored), bug severity counts/chart data, dashboard aggregation (including backward compatibility without `requirements`), and source assertions for route security (503/401/400/404, project ownership, linked-test-case confinement, no service-role usage).
- `npm.cmd test`: **PASS — 64/64** (47 existing + 17 new).
- `npm.cmd run lint`: **PASS** (0 warnings). `npx.cmd tsc --noEmit`: **PASS**. `npm.cmd run build`: **PASS** (new routes and pages compiled: `/projects/[id]/requirements`, `/projects/[id]/bugs`, `/api/projects/[id]/requirements`, `/api/requirements/[id]`, `/api/projects/[id]/bugs`, `/api/bugs/[id]`).

### 2. Authenticated Browser E2E — PASS
Performed in the in-app browser against the running dev server with the existing disposable Stage 5 session and project `E2E Readiness App`.

| Check | Result |
| --- | --- |
| Requirements page renders for owned project; empty state + 0 total / N/A coverage | **PASS** |
| Create requirement (title, description, priority High) | **PASS** — listed immediately; toast shown |
| Validation: submit empty title | **PASS** — inline "Requirement title is required." |
| Edit requirement title | **PASS** — list updated after save |
| Delete: confirm dialog warns linked cases are kept | **PASS** — temporary requirement removed |
| API persistence (`GET /api/projects/[id]/requirements`) | **PASS** — 1 row, `priority="high"`, correct project |
| AI generator lists the saved requirement and selects it | **PASS** |
| Generate with AI using the selected requirement (count 3) | **PASS — 3 drafts, requirement-aligned titles** (~20 s) |
| Bulk save 3 drafts | **PASS — 201 equivalent**; 3 rows `source="ai"` |
| Saved rows carry `requirement_id` = created requirement | **PASS — all 3 rows linked** |
| Requirements summary after save | **PASS — 1/1 covered, 100% coverage, 3 linked test cases** |
| Bugs page empty state, severity/status filter controls | **PASS** |
| Create bug with reproduction steps, severity Critical, linked test case | **PASS** — list shows badges and test-case link |
| Bug persisted via API with joined `test_cases.title` | **PASS** |
| Edit bug status Open → Resolved | **PASS** — open/in-progress count updated |
| Severity filter Critical shows bug; Low shows "No bugs match"; Reset restores | **PASS** |
| Delete bug | **PASS** — UI empty state; API count 0 |
| Chart data path: executed one PASSED and one FAILED run; created a High bug | **PASS** — 3 Recharts surfaces on `/dashboard` |
| Coverage donut shows 100% (1 covered / 0 uncovered) on dashboard and project page | **PASS** (screenshots captured) |
| Execution Outcomes bar chart renders Passed/Failed counts | **PASS** |
| Bug Severity Distribution bar chart renders High count | **PASS** |
| Console (preserved history, error+warn) | **0 messages** |
| Network (fetch/xhr/document, preserved history) | **11 requests, 0 responses ≥ 400** |

**Bug found and fixed during E2E:** the Bugs page "unresolved critical" counter used `status !== "closed"`, so resolved critical bugs were still counted. Changed to count only `open`/`in_progress`; re-verified (counter went 1 → 0 after resolving). Tests/lint/tsc/build re-run afterwards.

**Test data left for inspection:** requirement `User can sign in with valid credentials (edited)`, 3 AI test cases linked to it, 1 passed + 2 failed execution rows, and one open High bug `Dashboard metrics flash stale values after refresh`. Delete them from the UI if a clean demo state is preferred.

**NOT VERIFIED:** cross-user ownership rejection (needs a second independent account); RLS and route ownership guards remain covered by static/unit assertions. Rate-limit and UI-level Gemini failure paths are unchanged from Stage 5.

## Stage 7 — AI Quality Intelligence, Release Readiness & Report (2026-12-10)

### Automated gates

| Gate | Result |
| --- | --- |
| `npm.cmd test` | **PASS — 89/89** (64 prior + 25 Stage 7) |
| `npm.cmd run lint` | **PASS** (0 warnings) |
| `npx.cmd tsc --noEmit` | **PASS** |
| `npm.cmd run build` | **PASS** — new routes `/api/projects/[id]/readiness`, `/api/projects/[id]/quality-intelligence`, pages `/projects/[id]/readiness` and `/projects/[id]/readiness/[reportId]` compiled |

### Browser E2E (authenticated, project `E2E Readiness App`)

| Scenario | Result |
| --- | --- |
| Readiness page renders deterministic assessment from live data | **PASS** — GO, 76/100 (coverage 100% → 40 pts, pass rate 50% → 20 pts, bug burden 16 pts) |
| AI Quality Intelligence (live Gemini) | **PASS** — 200; summary, 3 risks, 2 missing-coverage items, 1 recurring failure, 3 recommendations; decision stayed GO (AI cannot override) |
| Gemini transient upstream `503` handling | **PASS** — surfaced as 429 "temporarily rate limited or in high demand. Please wait…" with the button re-enabled |
| Critical bug blocking GO | **PASS** — created an E2E-only Critical bug; readiness became NO-GO, 60/100, with "1 critical bug is unresolved…" blocking reason; the bug was then deleted and readiness returned to GO 76 |
| Generate + persist readiness report | **PASS** — POST `/readiness` 201; navigated to report detail; saved-reports list updated |
| Report detail view | **PASS** — decision, score, summary, factor points, quality metrics, blocking reasons, recommendations, advisory disclaimer |
| Download report | **PASS (click)** — generated the HTML Blob and triggered the download with 0 console errors; file contents are covered by unit tests (escaping + decision/score rendering) |
| Project detail integration | **PASS** — third "Release Readiness" workspace card links to `/projects/{id}/readiness` |
| Unauthenticated access | **PASS** — both APIs return 401; readiness and report pages redirect (307) |
| Console / network audit | **0 console errors/warnings**; only a cached `304` CSS response (the earlier Gemini 503 was the sole non-2xx API response and was intentional/transient) |

**Env note:** a transient upstream Gemini `503 UNAVAILABLE` ("experiencing high demand") occurred during the first AI run; it was mapped to a retryable 429 UX and the retry succeeded. No code defect.

**Test data left for inspection:** Stage 6 data is untouched; one NO-GO readiness report (`b88a1719-09ca-4fa5-8f0c-934a9aa70642`, score 60) persists as a historical snapshot captured while the temporary Critical bug existed.

**NOT VERIFIED:** cross-user ownership isolation (needs a second independent account; enforced by route ownership checks + RLS and covered by static assertions). Downloaded file is not inspectable through the in-app browser; its HTML generation is unit-tested.
