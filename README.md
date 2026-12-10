<div align="center">

# ShipSure

**AI App Testing & Launch Readiness Copilot**

Build with AI. Test with confidence. Launch with ShipSure.

[![Next.js 16](https://img.shields.io/badge/Next.js-16.5.1-black?logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React 19](https://img.shields.io/badge/React-19.3.1-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4.3.3-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres_%2B_Auth-3FCF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![Gemini](https://img.shields.io/badge/Google_Gemini-API-4285F4?logo=google&logoColor=white)](https://ai.google.dev/)

[Live Demo](https://shipsure-mqq6.vercel.app/) · [Repository](https://github.com/Dimpal241/shipsure) · [Features](#features) · [Quick Start](#quick-start) · [Documentation](#documentation) · [Deployment](#deployment)

**Live demo:** [shipsure-mqq6.vercel.app](https://shipsure-mqq6.vercel.app/)

</div>

---

## Overview

ShipSure is a quality-assurance workspace for small software teams. It brings projects, requirements, test cases, manual test runs, bug tracking, coverage analytics, and a deterministic launch-readiness score into one place — with AI assistance for drafting test cases and reviewing quality risks.

The goal is simple: stop shipping on gut feeling. ShipSure tells you what is covered, what failed, what is still broken, and whether the release should be **GO** or **NO-GO**.

## Features

### Authentication & security
- Email/password sign-up, email confirmation, login and logout via Supabase Auth.
- Protected dashboard and server-side route guards.
- Row-Level Security on all six application tables — every row is scoped to its owner.
- Ownership always derived from the authenticated Supabase user, never from client input.
- Append-only execution history: `test_executions` allows `SELECT` and `INSERT` only — no `UPDATE`, no `DELETE`.

### Project workspace
- Dashboard with live counts: projects, test cases, passed/failed executions, open bugs, and latest readiness.
- Full project CRUD with confirmation before deletion.
- Project dossier with requirement coverage, execution outcomes, bug severity, and latest-status test metrics.
- Loading, empty, success, and error states throughout.

### Requirements & AI test cases
- Per-project requirements with priorities and linked test-case counts.
- AI test-case generation with Gemini from the project description, selected requirements, optional instructions, and a requested count.
- Draft review: edit, remove, and save only the cases you approve.

### Test execution & bugs
- Test cases with search, filters, sorting, and pagination.
- Manual execution as `PASSED`, `FAILED`, or `BLOCKED`; every run is stored as immutable history.
- Bug tracking with severity and status filters, reproduction steps, and optional links to test cases.

### Analytics & release readiness
- Requirement-coverage donut, execution-outcome chart, and bug-severity distribution (Recharts).
- Deterministic readiness engine: score, factors, blocking reasons, and a fixed **GO / NO-GO** decision.
- AI Quality Intelligence: risks, missing coverage, recurring failures, and recommendations — advisory only, it cannot override the deterministic decision.
- Persisted readiness reports with detail pages and downloadable HTML export.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack) |
| UI | React 19, Tailwind CSS 4, shadcn/ui, Base UI, Lucide icons |
| Language | TypeScript (strict) |
| Data & Auth | Supabase (PostgreSQL, Row-Level Security, SSR auth) |
| AI | Google Gemini via `@google/genai` (server-side only) |
| Validation | Zod |
| Charts | Recharts |
| Hosting | Vercel-compatible |

## Quick Start

**Prerequisites:** Node.js 20.9+ (22 or 24 recommended) and npm.

```bash
# 1. Clone and install
git clone https://github.com/Dimpal241/shipsure.git
cd shipsure
npm install

# 2. Configure environment variables
cp .env.example .env.local
# Fill in the Supabase values, and optionally GEMINI_API_KEY

# 3. Create the database schema
# Paste supabase/schema.sql into the Supabase SQL Editor and run it

# 4. Start the app
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), create an account, confirm the email, and sign in.

## Environment Variables

| Variable | Required | Exposed to browser | Purpose |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Yes | Supabase anon key; access is constrained by RLS |
| `GEMINI_API_KEY` | For AI features | **No** | Server-side Gemini key |
| `GEMINI_MODEL` | No | **No** | Model override; defaults to `gemini-3.5-flash` |

> Never commit `.env.local` or use a Supabase service-role key in client code. Only the URL and anon key may be public.

## Database Setup

- **New project:** run [`supabase/schema.sql`](supabase/schema.sql) in the Supabase SQL Editor. It creates the six tables, foreign keys, indexes, and RLS policies.
- **Existing database:** also apply [`supabase/migrations/20261210_remove_test_executions_delete_policy.sql`](supabase/migrations/20261210_remove_test_executions_delete_policy.sql) to drop the legacy DELETE policy on `test_executions`.

| Table | Purpose |
| --- | --- |
| `projects` | Project metadata and ownership |
| `requirements` | Requirement backlog per project |
| `test_cases` | Test cases, optionally linked to requirements |
| `test_executions` | Append-only run history |
| `bugs` | Defect tracking, optionally linked to test cases |
| `quality_reports` | Persisted readiness reports and metric snapshots |

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm start` | Serve the production build |
| `npm test` | Run the Node test suite (89 tests) |
| `npm run lint` | Run ESLint |
| `npx tsc --noEmit` | Type-check without emitting |

## Project Structure

```text
src/
  app/
    (auth)/              login and signup
    (dashboard)/         dashboard, projects, requirements, bugs,
                         test cases, readiness and reports
    api/                 authenticated route handlers
    auth/callback/       Supabase email-confirmation callback
  components/            app shell, feature UI, charts, shared UI
  lib/
    ai/  gemini/         prompts, parsing and model client
    analytics/           coverage calculations
    dashboard/           dashboard metrics
    readiness/           deterministic engine and report HTML
    supabase/            browser, server and proxy clients
    validations/         Zod schemas
supabase/
  schema.sql             full schema with RLS
  migrations/            safe incremental migrations
tests/                   Node test suites (stages 2–7)
docs/                    architecture, API, schema and test reports
```

## Quality Gates

All four gates are expected to pass before a merge:

```bash
npm test
npm run lint
npx tsc --noEmit
npm run build
```

Current status (2026-12-11): **89/89 tests pass**; lint, TypeScript, and the production build pass.

## Verification Status

- **Static & unit:** schemas, coverage math, readiness engine, AI response parsing, report escaping, and route guards are covered by automated tests.
- **Live Supabase:** all six tables and expected columns present; anonymous writes are rejected by RLS (`42501`).
- **Live Gemini:** server-side generation verified with the configured key; Zod still enforces all limits on model output.
- **Authenticated flows:** AI draft generation/save, readiness transitions, and report persist/view/download verified in the browser.
- **Not yet verified with two accounts:** cross-user RLS isolation. See [`docs/TESTING_REPORT.md`](docs/TESTING_REPORT.md) for the full matrix.

## Documentation

| Document | Contents |
| --- | --- |
| [Architecture](docs/ARCHITECTURE.md) | System design, data flow, and module boundaries |
| [Database Schema](docs/DATABASE_SCHEMA.md) | Tables, relationships, indexes, and RLS policies |
| [API Documentation](docs/API_DOCUMENTATION.md) | Route handlers, validation, and error contracts |
| [Testing Report](docs/TESTING_REPORT.md) | Static, unit, live, and security verification |
| [Development Log](docs/DEVELOPMENT_LOG.md) | Stage-by-stage implementation history |
| [AI Session History](docs/AI_SESSION_HISTORY.md) | How AI assistance was used during development |

## Deployment

ShipSure runs on any Node.js host that supports Next.js 16; Vercel is the simplest option.

1. Import [Dimpal241/shipsure](https://github.com/Dimpal241/shipsure) into Vercel.
2. Add the environment variables from the table above (`GEMINI_API_KEY` only if you want AI features).
3. Apply `supabase/schema.sql` (and the migration for an existing database).
4. Deploy. The AI quality route sets `maxDuration = 60` for Gemini calls.

The production deployment is live at [shipsure-mqq6.vercel.app](https://shipsure-mqq6.vercel.app/).

## Author

Built by [Dimpal241](https://github.com/Dimpal241).

If ShipSure is useful to you, consider starring the [repository](https://github.com/Dimpal241/shipsure).
