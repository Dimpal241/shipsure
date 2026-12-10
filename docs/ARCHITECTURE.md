# Architecture

## Overview
ShipSure is a full-stack Next.js (App Router) application deployed on Vercel, backed by Supabase (PostgreSQL + Authentication) and the Google Gemini API.

## System Layers
1. **Presentation Layer (`src/app`, `src/components`)**
   - Next.js 16 App Router pages (Server Components for initial data loading and auth guards; Client Components for interactive workflows).
   - Styled with Tailwind CSS v4 and `shadcn/ui` (`base-nova` style, Lucide icons).
   - Authentication UI at `/login` and `/signup` (`src/components/auth/auth-form.tsx`) and protected `/dashboard` shell (`src/components/auth/logout-button.tsx`).

2. **Proxy & Session Layer (`src/proxy.ts`, `src/lib/supabase/proxy.ts`, `src/lib/supabase/routes.ts`)**
   - Uses Next.js 16 `proxy.ts` (replacing deprecated `middleware.ts`) to refresh Supabase session cookies on incoming requests.
   - Enforces route-level redirects: unauthenticated requests to `/dashboard/*` redirect to `/login`; authenticated requests to `/login` or `/signup` redirect to `/dashboard`.

3. **Data & Auth Layer (`src/lib/supabase`, `supabase/schema.sql`)**
   - Browser client (`src/lib/supabase/client.ts`) and Server client (`src/lib/supabase/server.ts`) built with `@supabase/ssr` and public `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` only (no service-role key exposed to the browser).
   - Email confirmation / PKCE callback handled at `src/app/auth/callback/route.ts`.
   - 6-table PostgreSQL schema with Row-Level Security (RLS) scoped to `auth.uid()`.
   - Server queries in `src/lib/supabase/projects.ts` and `src/lib/supabase/test-cases.ts` always scope reads/writes to the authenticated user; RLS is the second ownership gate.

4. **Validation & Domain Layer (`src/lib/validations`, `src/lib/test-cases`, `src/lib/dashboard`, `src/lib/ai`)**
   - Zod schemas validate auth, project, test-case, execution, AI request, AI response, and bulk-save payloads on both client and server.
   - `src/lib/test-cases/metrics.ts` computes latest-execution-per-case status, historical execution counts, and pass rate over executed cases.
   - `src/lib/ai/gemini.ts` is the server-only Gemini service: prompt construction, structured JSON output, response parsing, and error classification. Readiness scoring remains planned for Stage 6.

## Test Execution Model
- Every manual execution inserts a new `test_executions` row; no application code updates or deletes execution history.
- Completion is enforced at three layers: the executions API exposes only `POST` (other methods return `405`), RLS grants only `SELECT` and `INSERT` on `test_executions`, and deleting a test case with execution history returns `409`.
- Project and list UIs show latest status per test case, while historical passed/failed/blocked totals remain separate.
- Timestamps are rendered in fixed UTC to avoid hydration mismatches.

## AI Test Generation
- `POST /api/projects/[id]/test-cases/generate` authenticates the user, verifies project ownership, validates the request, loads only the selected requirements for that project, and calls `generateTestCases()` in `src/lib/ai/gemini.ts`.
- Gemini runs exclusively server-side using `GEMINI_API_KEY` (never `NEXT_PUBLIC_*`). Requests use the `gemini-3.5-flash` default (overridable via `GEMINI_MODEL`) and a simplified JSON schema for constrained output; the response text is parsed and validated with Zod, which enforces the strict limits.
- Generated drafts are returned for review and are not persisted. Approval calls `POST /api/projects/[id]/test-cases/bulk`, which re-validates every case with `createTestCaseSchema`, re-checks requirement ownership, and inserts rows with `source = 'ai'`.
- Error mapping: missing key → `503`, rate limit → `429`, invalid/empty model output → `502`, upstream failure → `502`.
- The UI exposes six user-facing categories — Functional, Negative, Boundary, Security, Performance, Usability (stored as `ui`) — and omits legacy values (`integration`, `edge_case`, `other`, `api`) unless an existing row uses them. Model output is normalized (`usability`/`ui` → `ui`, edge-case variants → `boundary`); unsupported categories or priorities are rejected. The stored check constraint keeps the full ten-value union, so old rows stay valid; add `negative`/`boundary` to older databases via `supabase/migrations/20261210_stage5_expand_test_case_categories.sql`.

## Requirements Management
- Requirements live in the existing `requirements` table (`title`, `description`, `priority`, `project_id`); no Stage 6 migration was needed.
- `GET`/`POST /api/projects/[id]/requirements` and `PATCH`/`DELETE /api/requirements/[id]` enforce auth, UUID validation, and ownership through the parent project; RLS is the second gate.
- `src/lib/supabase/requirements.ts#listProjectRequirements` counts linked test cases per requirement with one batched query.
- Deleting a requirement keeps its test cases; the `test_cases.requirement_id` foreign key uses `ON DELETE SET NULL`.
- The AI generator already accepts `requirementIds`; the Requirements page links to the Test Cases generator so saved requirements can be selected as generation input.

## Bug Tracking
- Bugs use the existing `bugs` table (`title`, `description`, `severity`, `status`, `test_case_id`). There is no dedicated reproduction-steps column, so the UI labels `description` as "Description & Reproduction Steps" and stores the steps there.
- Bug APIs mirror the requirements pattern and additionally verify that a linked `test_case_id` belongs to the same owned project before insert or update.
- The list UI filters client-side by severity and status; all fixes are persisted through the API.

## Coverage Analytics
- Coverage math is pure and deterministic in `src/lib/analytics/coverage.ts`: a requirement is covered when at least one test case in the same project references it; `coveragePercent` is `null` when there are no requirements (never a fabricated 0%).
- `computeDashboardMetrics` and `getUserProjectById` reuse those functions for dashboard and project-level metrics; execution outcomes and bug severity counts come from the same queries.
- Recharts renders client-side only: `src/components/analytics/coverage-charts.tsx` provides a coverage donut, an execution outcome bar chart, and a bug severity bar chart, embedded on `/dashboard` and the project detail page.
- Readiness scores remain untouched by Stage 6; Gemini does not compute or invent scores.

## Release Readiness & AI Quality Intelligence (Stage 7)
- `src/lib/readiness/engine.ts` is the single source of truth for the decision. It consumes requirements, test cases (with `requirement_id`), executions (latest per test case, ID tie-break), and bugs, and returns score, factors, counts, blocking reasons, and recommendations. Scoring: coverage 40 pts + execution pass rate 40 pts + (20 − capped bug penalty). `NO_GO` when any critical bug is open/in progress or the score is below 70; a missing dimension is reported as `null`, never a fabricated percentage.
- `src/lib/supabase/quality.ts` loads the project snapshot (owned-project check first) and persists reports into the existing `quality_reports` table; `metrics_snapshot` stores `toReadinessSnapshot(...)` so old reports render from their recorded state.
- `src/lib/ai/quality-intelligence.ts` builds the Gemini prompt only from those deterministic numbers and parses the response with Zod (`src/lib/validations/quality.ts`). AI is advisory: the decision is passed in read-only context and the route returns the engine's decision unchanged. The Gemini key is read server-side only (`maxDuration = 60`).
- `src/lib/readiness/report-html.ts` renders a self-contained, HTML-escaped report used by the download action; the report page reuses the same snapshot parsing for on-screen rendering.
- UI: `/projects/[id]/readiness` (decision panel, factor cards, blockers, recommendations, AI panel, saved reports) and `/projects/[id]/readiness/[reportId]` (report view + download/print), linked from a third project-detail workspace card.

## Implementation Status (2026-12-10)
- Stages 1–7 are implemented. Stage 7 added deterministic readiness, advisory AI quality analysis, and persisted reports; it required no schema change.
- Live Supabase contains all six tables with expected columns; anonymous writes are rejected by RLS.
