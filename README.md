# ShipSure

### AI App Testing & Launch Readiness Copilot

Build with AI. Test with confidence. Launch with ShipSure.

## Overview
ShipSure is a software quality assurance platform that helps developers manage projects, organize test cases, record manual test executions, track bugs, and evaluate application launch readiness.

## Implemented (Stages 1–4)
- Next.js 16 App Router foundation (React 19, TypeScript strict, Tailwind CSS v4, shadcn/ui).
- Supabase authentication (`/login`, `/signup`, email-confirmation callback, protected `/dashboard`).
- PostgreSQL schema with six tables, Row-Level Security, and append-only `test_executions`.
- Dashboard overview and project CRUD (create, read, update, delete).
- Test case management with search, filters, sorting, and pagination; manual PASSED / FAILED / BLOCKED execution; immutable execution history; latest-status project metrics.

## Planned (Stage 5+)
- AI test case generation using Gemini.
- Bug tracking UI and workflows.
- AI readiness scoring and launch-readiness reports.

## Technology Stack
- Next.js
- React
- TypeScript
- Tailwind CSS
- Supabase PostgreSQL
- Supabase Authentication
- Gemini API (planned)
- Vercel

## Local Setup
1. Install dependencies: `npm install`.
2. Copy `.env.example` to `.env.local` and fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (never commit `.env.local`).
3. Apply `supabase/schema.sql` in the Supabase SQL Editor (already applied to the current live project).
4. Start the app: `npm run dev`.
5. Create an account, confirm the email, and sign in.

## Quality Gates
- `npm test` — Node test suite (31 tests).
- `npm run lint` — ESLint.
- `npx tsc --noEmit` — TypeScript.
- `npm run build` — production build.

## Verification Status (2026-12-10)
- Static checks, unit tests, production build, route guards, and browser console: **passing**.
- Live Supabase: all six tables and expected columns present; anonymous inserts rejected by RLS (`42501`) on every table.
- Authenticated CRUD, execution history, and cross-user RLS behavior: **NOT VERIFIED** — no disposable test accounts are configured in this environment.
