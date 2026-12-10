# ShipSure

### AI App Testing & Launch Readiness Copilot

Build with AI. Test with confidence. Launch with ShipSure.

## Overview
ShipSure is a software quality assurance platform that helps developers manage projects, organize test cases, record manual test executions, track bugs, and evaluate application launch readiness.

## Implemented (Stages 1–7)
- Next.js 16 App Router foundation (React 19, TypeScript strict, Tailwind CSS v4, shadcn/ui).
- Supabase authentication (`/login`, `/signup`, email-confirmation callback, protected `/dashboard`).
- PostgreSQL schema with six tables, Row-Level Security, and append-only `test_executions`.
- Dashboard overview and project CRUD (create, read, update, delete).
- Test case management with search, filters, sorting, and pagination; manual PASSED / FAILED / BLOCKED execution; immutable execution history; latest-status project metrics.
- AI test case generation with Gemini: generate from a project description, selected requirements, optional instructions, and a requested count; review, edit, remove, and save approved drafts.
- Requirements management per project (create, edit, delete, priority, linked test-case counts) that feeds the AI generator.
- Bug tracking with severity/status filters, reproduction steps stored in the bug description, and optional links to project test cases.
- Coverage analytics with Recharts: requirement coverage donut, execution outcome chart, and bug severity distribution on the dashboard and project pages.
- Deterministic release readiness (`GO` / `NO-GO`, score, factors, blocking reasons) computed in the backend from coverage, latest executions, and open bugs.
- AI Quality Intelligence with Gemini: advisory risks, missing coverage, recurring failures, and recommendations that cannot override the deterministic decision.
- Persisted, downloadable readiness reports stored in `quality_reports`, with report detail pages and HTML export.

## Deployment
- Vercel-compatible Next.js 16 deployment. Required environment variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `GEMINI_API_KEY`, and optionally `GEMINI_MODEL`. Only the Supabase URL/anon key are public; the Gemini key stays server-side.
- `POST /api/projects/[id]/quality-intelligence` sets `maxDuration = 60` for Gemini calls. No schema migration is required beyond `supabase/schema.sql`.

## Technology Stack
- Next.js
- React
- TypeScript
- Tailwind CSS
- Supabase PostgreSQL
- Supabase Authentication
- Gemini API (`@google/genai`, server-side only)
- Vercel

## Local Setup
1. Install dependencies: `npm install`.
2. Copy `.env.example` to `.env.local` and fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (never commit `.env.local`).
3. Add `GEMINI_API_KEY` to `.env.local` for AI test case generation (server-side only, never `NEXT_PUBLIC_`). Optionally set `GEMINI_MODEL`; the default is `gemini-3.5-flash`.
4. Apply `supabase/schema.sql` in the Supabase SQL Editor (already applied to the current live project).
5. Start the app: `npm run dev`.
6. Create an account, confirm the email, and sign in.

## Quality Gates
- `npm test` — Node test suite (89 tests).
- `npm run lint` — ESLint.
- `npx tsc --noEmit` — TypeScript.
- `npm run build` — production build.

## Verification Status (2026-12-10)
- Static checks, unit tests (64/64), route guards, and browser console: **passing**.
- Dashboard prerender stability: **fixed and verified** — `@supabase/auth-js` session validation reads `Date.now()`; `await io()` in the server Supabase client keeps that work at request time (`cacheComponents` + `partialPrefetching`), and date rendering uses a deterministic UTC formatter.
- Live Supabase: all six tables and expected columns present; anonymous inserts rejected by RLS (`42501`) on every table.
- Live Gemini: **verified server-side** with the configured key (`gemini-3.5-flash`, 3 valid drafts, no error) after updating the retired default model and simplifying the JSON schema; Zod still enforces all limits.
- Authenticated AI flow: **verified end-to-end** — generated 5 drafts, edited/removed/selected, saved 4, and confirmed `source="ai"` rows with Functional/Negative/Boundary/Usability categories in the correct project. Manual test-case CRUD beyond AI batch-create, execution inserts, and cross-user RLS remain **NOT VERIFIED** (needs a second account).
- Stage 6 (requirements, bugs, coverage analytics): implemented with automated tests for schemas, coverage math, severity counts, and route ownership guards; browser E2E results are recorded in `docs/TESTING_REPORT.md`.
- Stage 7 (release readiness, AI quality intelligence, reports): deterministic engine with 25 new unit tests, live authenticated browser E2E (GO 76 → NO-GO 60 with a critical bug → report persist/view/download), and a clean console. Test suite **89/89**.
