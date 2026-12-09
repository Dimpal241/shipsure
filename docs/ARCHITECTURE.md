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

4. **Validation & AI Layer (`src/lib/validations`, `src/lib/gemini`)**
   - Zod schemas in `src/lib/validations/auth.ts` validate login and signup inputs.
   - Gemini API and readiness scoring remain planned for Stages 4–6.
