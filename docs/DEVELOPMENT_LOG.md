# Development Log

## 2026-12-09 — Stage 0: Workspace Inspection & Blueprint
- Inspected `c:\Users\tanu\Desktop\shipsure` and verified Git repository (`main` branch, `origin` pointing to `https://github.com/Dimpal241/shipsure.git`).
- Confirmed PowerShell `npm.ps1` is blocked by system execution policy; standardized on `npm.cmd` and `npx.cmd`.
- Designed MVP architecture, database schema, API surface, and 7-stage 1-day execution plan.

## 2026-12-09 — Stage 1: Project Initialization & Environment Setup
- Initialized Next.js 16.5.1 (App Router, React 19, TypeScript, Tailwind CSS v4, ESLint, `src/`, `@/*` alias) while preserving `README.md` and `.git`.
- Installed `@supabase/supabase-js`, `@supabase/ssr`, `@google/genai`, `zod`, `recharts`, `lucide-react`, and initialized `shadcn/ui`.
- Created `.env.example`, updated `.gitignore` (`!.env.example`), created `docs/*`, and built the initial SaaS landing page.
- Committed and pushed Stage 1 (`6bdda63`).

## 2026-12-10 — Stage 2: Supabase Database, Security and Authentication
- Created `supabase/schema.sql` defining 6 relational tables (`projects`, `requirements`, `test_cases`, `test_executions`, `bugs`, `quality_reports`), foreign keys, CHECK constraints, indexes, `updated_at` triggers, and ownership-based RLS policies (`auth.uid()`).
- Enforced append-only `test_executions` (no `UPDATE` RLS policy) and cross-project FK ownership checks in `test_cases` and `bugs` `WITH CHECK` policies.
- Implemented `src/lib/supabase/env.ts`, `client.ts`, `server.ts`, `routes.ts`, `proxy.ts`, and Next.js 16 `src/proxy.ts` for session refresh and `/dashboard` route protection.
- Implemented Zod auth schemas (`src/lib/validations/auth.ts`), `/login`, `/signup`, `/auth/callback`, and the protected `/dashboard` shell with logout.
- Wrapped dynamic auth checks in `<Suspense>` boundaries for Next.js 16 `cacheComponents` compatibility.
- Added `tests/stage2.test.ts` (`7/7` passing) and verified `tsc --noEmit`, `lint`, `build`, and dev server route responses.
- **Stage 2 Audit:** Removed `test_executions_delete_own` RLS policy from `supabase/schema.sql` and added `supabase/migrations/20261210_remove_test_executions_delete_policy.sql` to enforce strict append-only execution history (`SELECT` and `INSERT` only). Re-ran `test`, `lint`, `tsc --noEmit`, and `build` (all passed). Live Supabase & multi-user RLS tests remain `NOT VERIFIED` pending `.env.local` credentials.

## 2026-12-10 — Stage 3: Dashboard and Project Management
- Extended `src/lib/supabase/routes.ts` to protect `/projects` and `/projects/*`.
- Created Zod project validators (`src/lib/validations/project.ts`) and pure dashboard aggregation logic (`src/lib/dashboard/metrics.ts`).
- Created server-side Supabase project & dashboard queries (`src/lib/supabase/projects.ts`) and REST API routes (`/api/projects`, `/api/projects/[id]`) deriving `user_id` strictly from `getAuthenticatedUser()`.
- Built `AppShell` (`src/components/dashboard/app-shell.tsx`), `(dashboard)/layout.tsx`, real-data Dashboard Overview (`/dashboard`), Projects List (`/projects`), and Project Detail (`/projects/[id]`) with Create, Edit, and Delete confirmation dialogs.
- Added `tests/stage3.test.ts` (`13/13` total tests passing) and verified `lint`, `tsc --noEmit`, and `build`.

## 2026-12-10 — Stage 4: Test Case Management & Manual Test Execution
- Added the approved additive migration `supabase/migrations/20261210_stage4_expand_test_case_enums.sql` (priority gains `critical`; categories gain `integration`, `performance`, `security`, `other`; legacy `api`/`edge_case` retained) and updated `supabase/schema.sql` for fresh installs. Not applied to a live database.
- Created Zod test-case and execution validators (`src/lib/validations/test-case.ts`) and pure metrics helpers (`src/lib/test-cases/metrics.ts`, `src/lib/test-cases/labels.ts`) that separate latest-status-per-case metrics from historical execution counts.
- Created server-side Supabase queries (`src/lib/supabase/test-cases.ts`) with ownership checks on both projects and test cases, plus API routes `/api/projects/[id]/test-cases`, `/api/test-cases/[id]`, and `/api/test-cases/[id]/executions` (POST only).
- Built `/projects/[id]/test-cases` (search, priority/category/status filters, sort, pagination, summary cards) and `/projects/[id]/test-cases/[testCaseId]` (details, execute panel, append-only execution history) with create/edit/delete dialogs, toasts, and accessible labels.
- Enforced append-only execution history in three layers: no API update/delete handlers (`405`), RLS without update/delete policies, and `409` deletion blocking when a test case has execution history.
- Added the Test Case Status metrics section to project detail; added `tests/stage4.test.ts` (18 tests) and updated two `tests/stage2.test.ts` constraint assertions to the approved expanded enums.
- Verified `npm.cmd test` (`31/31`), `npx.cmd tsc --noEmit`, `npm.cmd run lint`, `npm.cmd run build`, runtime route/API guards, and browser console cleanliness. Live Supabase verification remains `NOT VERIFIED` (no credentials).

## 2026-12-10 — Stage 1–4 Completion Audit
- **Git:** `HEAD` = `origin/main` = remote `main` = `3aa7e4a`; Stages 1–3 committed/pushed (`6bdda63`, `7159aa9`, `3aa7e4a`); Stage 4 plus this audit remain uncommitted. No remote or ownership changes.
- **Quality gates re-run:** `npm.cmd test` (`31/31`), `npm.cmd run lint`, `npx.cmd tsc --noEmit`, `npm.cmd run build` — all **PASS**.
- **Runtime guards re-run with the real `.env.local`:** public pages `200`; protected pages `307` to `/login?redirectedFrom=...`; Stage 3–4 APIs `401`; executions `GET`/`PUT`/`PATCH`/`DELETE` `405`.
- **Browser:** landing/login/signup render correctly; `/dashboard` redirects; 0 console errors/warnings and 0 failed requests.
- **Live Supabase (anon key only):** auth health/settings `200` (`mailer_autoconfirm=false`); all six tables exist and every expected column is selectable; anonymous writes are denied (`401` / `42501`) on all six tables; anonymous reads return `[]`. Live constraint/FK/index/trigger/policy definitions, authenticated CRUD, and cross-user RLS remain `NOT VERIFIED` (no elevated credentials, no disposable accounts).
- **Security:** no service-role material in `src/` or client bundles; only `NEXT_PUBLIC_*` variables client-side; `.env.local` ignored; no secret values printed.
- **Documentation:** README, ARCHITECTURE, DATABASE_SCHEMA, API_DOCUMENTATION, TESTING_REPORT, DEVELOPMENT_LOG, and AI_SESSION_HISTORY updated with PASS/FAIL/NOT VERIFIED/NOT IMPLEMENTED status. No application code was changed in this audit.
- No commit, push, staging, or migration execution performed.

## 2026-12-10 — Stage 5: Gemini AI Test Case Generation
- Added the server-only Gemini service `src/lib/ai/gemini.ts` (SDK `@google/genai` 3.9.0): prompt building, JSON-schema-constrained output, code-fence-tolerant parsing, Zod validation, requirement-index mapping, and error classification (`not_configured`, `rate_limited`, `invalid_response`, `api_error`).
- Added `src/lib/validations/ai.ts`: generation request schema (context ≤5000 chars, ≤20 requirement UUIDs, ≤2000-char instructions, 1–10 cases), AI response schema, draft mapping, and bulk-save schema.
- Added `POST /api/projects/[id]/test-cases/generate` (auth, project ownership, requirement ownership, no persistence) and `POST /api/projects/[id]/test-cases/bulk` (re-validates every case, inserts with `source = 'ai'`).
- Added the review-first UI in `src/components/test-cases/ai-test-generator-dialog.tsx`: description/context, requirement multi-select, count, instructions, loading/empty/error states, editable draft cards, include/remove, regenerate, and save-selected. Wired into the test-case page via a “Generate with AI” button.
- Exposed the database-supported `edge_case` category in the shared validation enum and labels so generated edge-case scenarios round-trip and render correctly; `usability` and edge-case variants are normalized.
- `getOwnedProject` now returns `description`; added `getRequirementsForGeneration` scoped by `project_id`.
- No schema or migration changes. `.env.example` documents `GEMINI_API_KEY` (empty) and `GEMINI_MODEL`; the key is not present in this environment.
- Added `tests/stage5.test.ts` (15 tests, mocked Gemini only) and updated the Stage 4 category assertion. Verified `npm.cmd test` (46/46), `npm.cmd run lint`, `npx.cmd tsc --noEmit`, `npm.cmd run build`, and runtime guards (`401` on generate/bulk, `405` on GET, page `307`). Live generation remains `NOT VERIFIED` (no key, no disposable accounts). Nothing committed or pushed.

## 2026-12-10 — Dashboard Prerender Fix (`Date.now()`) and Deterministic Dates
- Diagnosed the `/dashboard` prerender failure: `AuthenticatedShell` → `getAuthenticatedUser()` → `supabase.auth.getUser()`; `@supabase/auth-js` reads `Date.now()` in `GoTrueClient.__loadSession` (line 2541).
- With `cacheComponents` + `partialPrefetching`, awaiting `cookies()` does not opt out of the runtime prerender (per Next 16 `io.md`), so the session validation clock read aborted prerendering.
- Fixed by adding `await io()` in `src/lib/supabase/server.ts#createClient` before cookie/session access. No prerendering disabled; all Suspense boundaries preserved; route handlers unaffected.
- Added `src/lib/date-format.ts#formatDateUtc` and replaced the three locale-dependent `toLocaleDateString()` renders (`dashboard/page.tsx`, `project-detail-client.tsx`) with UTC output.
- Verified with a simulated session cookie: the same request errored before the fix and produced no error after; source stack confirms the auth-js call site. `test` (46/46), `lint`, `tsc`, and `build` all pass; runtime guards unchanged. Signed-in browser navigation remains `NOT VERIFIED` in-agent (separate browser profile).

## 2026-12-10 — Live Gemini Verification, Model and Schema Corrections
- `GEMINI_API_KEY` is now configured in `.env.local`. A live `generateTestCases()` call returned 3 valid drafts with no error, confirming the server-side Gemini integration and Zod validation.
- Live blocker 1: `gemini-2.5-flash` returns `404` for new keys. Default model changed to `gemini-3.5-flash` (verified); `.env.example`, `README.md`, and local `GEMINI_MODEL` updated. `gemini-3.5-flash-lite` also verified working.
- Live blocker 2: the original `responseJsonSchema` (nested array length limits, integer bounds) was rejected with `400 INVALID_ARGUMENT` (“too many states”). Gemini now receives shape/required/enums only; Zod retains all strict limits.
- Re-ran `test` (46/46, one expectation updated to the new default model), `lint`, `tsc`, and `build` — all pass. Authenticated generate/save UI flow and live Supabase persistence remain `NOT VERIFIED` (no disposable account). No schema/migration changes. Nothing committed or pushed.

## 2026-12-10 — Category Alignment and Authenticated E2E Attempt
- Split the category model into two lists in `src/lib/validations/test-case.ts`: `testCaseCategoryValues` (all ten DB-valid values, used by Zod) and `testCaseCategoryOptions` (the six user-facing ones). `src/lib/test-cases/labels.ts` now labels every stored value (`ui` renders as "Usability").
- AI normalization in `src/lib/validations/ai.ts`: `usability`/`ui` → `ui`; `edge_case`/`edgecase`/`edge_cases`/`edge` → `boundary`. Gemini prompt and response schema enum reduced to the six user-facing categories.
- UI: create/edit form, list filter, and AI draft cards offer the six options; a legacy stored value is appended only when the row being edited/filtered already uses it, so legacy data stays editable and visible.
- Added `supabase/migrations/20261210_stage5_expand_test_case_categories.sql` (transactional drop/re-add of `test_cases_category_check` with the ten-value union, no DML) and aligned `supabase/schema.sql`.
- Tests: updated Stage 2/4/5 expectations; added a Stage 4 test asserting the six UI options, labels for all ten values, and schema/migration parity. `npm.cmd test` **PASS** (47/47), `lint`, `tsc --noEmit`, `build` (13/13 pages) all **PASS**. Browser: unauthenticated `/dashboard` still redirects to `/login` with 0 console errors.
- **Blocked on manual action:** the Stage 5 migration is not applied to the live Supabase project (no DDL access), and no signed-in session is available in the in-app browser profile. Authenticated generate → review → save and live persistence remain `NOT VERIFIED`. No commit or push.

## 2026-12-10 — Stage 5 Authenticated E2E (PASS) and Migration Confirmation
- Owner confirmed the Stage 5 category migration is applied; live saves of `negative`, `boundary`, and `critical` rows succeeded, proving the constraints are active.
- Supabase auth settings returned `mailer_autoconfirm=true`, so a disposable account was created through the `/signup` UI; dashboard rendered with a real session (prerender fix holds in practice).
- Created project "E2E Readiness App" (description, no requirements). Test Cases page showed exactly the six user-facing categories in its filter.
- Generated 5 drafts from the project description in the UI (HTTP 200, ~2 min): functional/critical, negative/high, boundary/medium, usability/medium, functional/high; each had title, description, preconditions, 3 steps, and expected result.
- Edited one draft title, removed draft 5, toggled selection (Save 3 ↔ Save 4), and saved 4 cases (HTTP 201, toast "4 AI-generated test cases saved."). All 4 appear in the list and detail pages with full fields.
- Verified persistence through the app API: 4 rows, `source="ai"` on all, categories `functional`/`negative`/`boundary`/`ui`, correct `project_id`, steps=3, expected_result present.
- Error handling verified live: no context → 400, `count=11` → 400, foreign requirement ID → 400, empty bulk → 400, unauthenticated generate → 401, unauthenticated page → 307. Service-layer Gemini failures map to `not_configured`/`api_error`/`invalid_response`.
- Browser audit: no unexpected console errors or non-2xx responses (the only 4 errors/responses are the deliberate 400 probes). The temporary empty project was deleted; the disposable account and its 4 AI cases remain for inspection.
- **Not covered:** requirement-based generation (no requirement creation UI/API in Stages 1–5), cross-user ownership isolation (needs a second session), and UI display of upstream Gemini failure. Quality gates re-run: `test` 47/47, `lint`, `tsc --noEmit`, `build` 13/13 — all **PASS**. No commit or push.

## 2026-12-10 — Stage 6: Requirements, Bug Tracking & Coverage Analytics
- Added Requirements CRUD: Zod schemas (`src/lib/validations/requirement.ts`), data layer with per-requirement test-case counts (`src/lib/supabase/requirements.ts`), collection/item API routes with auth + project ownership, and a requirements page/client with summary cards and create/edit/delete dialogs. Deleting a requirement relies on `ON DELETE SET NULL` to keep test cases and unlink them.
- Connected requirements to AI generation: the existing generator requirement picker now has real data; verified end-to-end that 3 drafts generated from a selected requirement save with `requirement_id` set and raise coverage to 100%.
- Added Bug Tracking: bug schemas (`src/lib/validations/bug.ts`), data layer with test-case joins (`src/lib/supabase/bugs.ts`), collection/item API routes that confine linked test cases to the owned project, and a bugs page/client with severity/status filters and create/edit/delete dialogs. Reproduction steps are stored in the existing `description` column (no schema change).
- Added Coverage Analytics: pure deterministic functions in `src/lib/analytics/coverage.ts`; extended `computeDashboardMetrics` and `ProjectStats` with requirement coverage, blocked executions, and bug-severity counts; added client-only Recharts components (`src/components/analytics/coverage-charts.tsx`) for a coverage donut, execution outcome bars, and bug severity bars on `/dashboard` and the project detail page.
- Fixed a Bugs UI defect found during E2E: "unresolved critical" counted resolved bugs; it now counts only open/in-progress.
- Verification: `test` **PASS 64/64** (17 new Stage 6 tests), `lint` **PASS**, `tsc --noEmit` **PASS**, `build` **PASS**. Authenticated browser E2E passed for requirements CRUD, requirement-based AI generation, bug CRUD + filters, and all three charts; console clean, no non-2xx API responses. Cross-user isolation remains unverified (needs a second account). No schema change or migration. No commit or push.

## 2026-12-10 — Stage 7: AI Quality Intelligence, Release Readiness & Reports
- Added the deterministic readiness engine (`src/lib/readiness/engine.ts`): coverage 40 pts, execution pass rate 40 pts, bug burden 20 pts with capped severity penalties; `NO_GO` when any critical bug is open/in progress or the score is below 70. Null coverage/pass rate are reported as unavailable instead of fabricated percentages, and blocking reasons are only emitted for `NO_GO`.
- Added project quality data access (`src/lib/supabase/quality.ts`) reusing the owned-project helper, and `saveQualityReport` writing to the existing `quality_reports` table (no schema change, no migration).
- Added AI quality intelligence (`src/lib/ai/quality-intelligence.ts`): Gemini prompt built strictly from real snapshot numbers, Zod-validated response (`src/lib/validations/quality.ts`), and explicit instructions that the decision is fixed by the engine. Transient upstream `503 UNAVAILABLE` overloads now map to a retryable rate-limit response.
- Added `POST /api/projects/[id]/readiness` (compute + persist, 201) and `POST /api/projects/[id]/quality-intelligence` (advisory analysis, `maxDuration = 60`), both with auth, UUID validation, and ownership guards.
- Added the report HTML builder with escaping (`src/lib/readiness/report-html.ts`), readiness and report pages, readiness client (decision/score/factors/blockers/recommendations, AI panel, saved reports), report view with download/print, and a third project-detail workspace card.
- Verification: 89/89 tests (25 new), lint, `tsc --noEmit`, build all PASS. Authenticated E2E: GO 76 with live AI analysis, transient-503 UX, Critical bug → NO-GO 60 + blocking reason, report persist/view/download, project-detail card, 401/307 auth guards, clean console. The temporary Critical bug was removed; Stage 6 data preserved. No commit or push.
