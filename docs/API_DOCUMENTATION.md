# API Documentation

## Implemented Routes (Stage 2)

| Method | Route | Description | Auth |
| :--- | :--- | :--- | :--- |
| `GET` | `/auth/callback` | Exchanges Supabase PKCE/email-confirmation `code` for a session and redirects to `/dashboard` (or `/login?error=...`). | Public (OAuth/Email callback) |

## Planned Routes (Stages 3–6)

| Method | Route | Description | Stage |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Application health check | Stage 3 |
| `GET`, `POST` | `/api/projects` | List user's projects / Create project | Stage 3 |
| `GET`, `PATCH`, `DELETE` | `/api/projects/[id]` | Get project details / Update / Delete | Stage 3 |
| `GET`, `POST` | `/api/projects/[id]/test-cases` | List or create test cases | Stage 4 |
| `PATCH`, `DELETE` | `/api/test-cases/[id]` | Update test case / Delete | Stage 4 |
| `POST` | `/api/test-cases/[id]/executions` | Record immutable test execution | Stage 4 |
| `GET`, `POST` | `/api/projects/[id]/bugs` | List or create bugs | Stage 5 |
| `PATCH`, `DELETE` | `/api/bugs/[id]` | Update bug status/severity / Delete | Stage 5 |
| `POST` | `/api/ai/generate-tests` | Generate test cases via Gemini & persist | Stage 4 |
| `POST` | `/api/ai/analyze-readiness` | Compute readiness score + Gemini analysis | Stage 6 |
