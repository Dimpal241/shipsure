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
