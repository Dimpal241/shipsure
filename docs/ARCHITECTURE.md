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

4. **Validation & Domain Layer (`src/lib/validations`, `src/lib/test-cases`, `src/lib/dashboard`)**
   - Zod schemas validate auth, project, test-case, and execution payloads on both client and server.
   - `src/lib/test-cases/metrics.ts` computes latest-execution-per-case status, historical execution counts, and pass rate over executed cases.
   - Gemini API and readiness scoring remain planned for Stages 5–6.

## Test Execution Model
- Every manual execution inserts a new `test_executions` row; no application code updates or deletes execution history.
- Completion is enforced at three layers: the executions API exposes only `POST` (other methods return `405`), RLS grants only `SELECT` and `INSERT` on `test_executions`, and deleting a test case with execution history returns `409`.
- Project and list UIs show latest status per test case, while historical passed/failed/blocked totals remain separate.
- Timestamps are rendered in fixed UTC to avoid hydration mismatches.

## Implementation Status (2026-12-10)
- Stages 1–4 are implemented. Stage 5 (AI generation, bugs UI, readiness reports) has not started.
- Live Supabase contains all six tables with expected columns; anonymous writes are rejected by RLS. Constraint definitions and cross-user behavior were not introspected because no elevated credentials or test accounts are available in this environment.
