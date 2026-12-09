# Architecture

## Overview
ShipSure is a full-stack Next.js (App Router) application deployed on Vercel, backed by Supabase (PostgreSQL + Authentication) and the Google Gemini API.

## System Layers
1. **Presentation Layer (`src/app`, `src/components`)**
   - Next.js App Router pages (Server Components for initial data loading and auth guards; Client Components for interactive workflows).
   - Styled with Tailwind CSS v4 and `shadcn/ui` (`base-nova` style, Lucide icons).
   - Data visualization with Recharts (planned in Stage 6).

2. **API & Validation Layer (`src/app/api`, `src/lib/validations`)**
   - Next.js Route Handlers validate all incoming payloads and AI outputs using Zod schemas.
   - Authenticated via Supabase server client reading HTTP-only session cookies.

3. **Data & Auth Layer (`src/lib/supabase`, `supabase/`)**
   - Supabase Authentication (Email/Password).
   - Supabase PostgreSQL with Row-Level Security (RLS) scoped to `auth.uid()`.

4. **AI & Scoring Layer (`src/lib/gemini`, `src/lib/readiness.ts`)**
   - Server-only `@google/genai` integration (`GEMINI_API_KEY` never exposed to the client).
   - Deterministic readiness score (0–100) + `GO`/`NO-GO` decision paired with Gemini qualitative risk summaries and launch recommendations.

## Status
- **Stage 1:** Foundation initialized. Business logic, Supabase, and Gemini integrations are deferred to Stages 2–6.
