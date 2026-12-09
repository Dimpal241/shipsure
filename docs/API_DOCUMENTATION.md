# API Documentation

## Implemented Routes (Stage 2–3)

| Method | Route | Description | Auth |
| :--- | :--- | :--- | :--- |
| `GET` | `/auth/callback` | Exchanges Supabase PKCE/email-confirmation `code` for a session and redirects to `/dashboard` (or `/login?error=...`). | Public (OAuth/Email callback) |
| `GET` | `/api/projects` | List authenticated user's projects ordered by `updated_at` desc. | Required (`401` if unauthenticated) |
| `POST` | `/api/projects` | Create a project (`user_id` derived server-side from `auth.uid()`, Zod validated). | Required (`401` if unauthenticated) |
| `GET` | `/api/projects/[id]` | Get single owned project + summary stats (`400` invalid UUID, `404` not found). | Required (`401` if unauthenticated) |
| `PATCH` | `/api/projects/[id]` | Update owned project fields (Zod validated). | Required (`401` if unauthenticated) |
| `DELETE` | `/api/projects/[id]` | Delete owned project. | Required (`401` if unauthenticated) |

## Planned Routes (Stages 4–6)

| Method | Route | Description | Stage |
| :--- | :--- | :--- | :--- |
| `GET`, `POST` | `/api/projects/[id]/test-cases` | List or create test cases | Stage 4 |
| `PATCH`, `DELETE` | `/api/test-cases/[id]` | Update test case / Delete | Stage 4 |
| `POST` | `/api/test-cases/[id]/executions` | Record immutable test execution | Stage 4 |
| `GET`, `POST` | `/api/projects/[id]/bugs` | List or create bugs | Stage 5 |
| `PATCH`, `DELETE` | `/api/bugs/[id]` | Update bug status/severity / Delete | Stage 5 |
| `POST` | `/api/ai/generate-tests` | Generate test cases via Gemini & persist | Stage 4 |
| `POST` | `/api/ai/analyze-readiness` | Compute readiness score + Gemini analysis | Stage 6 |
