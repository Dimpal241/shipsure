# API Documentation

All routes return JSON. Authenticated routes derive `user_id` / `executed_by` from the Supabase session server-side and never accept an identity from the request body. RLS provides a second ownership gate at the database layer.

## Implemented Routes (Stage 2–4)

| Method | Route | Description | Auth |
| :--- | :--- | :--- | :--- |
| `GET` | `/auth/callback` | Exchanges Supabase PKCE/email-confirmation `code` for a session and redirects to `/dashboard` (or `/login?error=...`). | Public (OAuth/Email callback) |
| `GET` | `/api/projects` | List authenticated user's projects ordered by `updated_at` desc. | Required (`401` if unauthenticated) |
| `POST` | `/api/projects` | Create a project (`user_id` derived server-side from `auth.uid()`, Zod validated). | Required (`401` if unauthenticated) |
| `GET` | `/api/projects/[id]` | Get single owned project + summary stats (`400` invalid UUID, `404` not found). | Required (`401` if unauthenticated) |
| `PATCH` | `/api/projects/[id]` | Update owned project fields (Zod validated). | Required (`401` if unauthenticated) |
| `DELETE` | `/api/projects/[id]` | Delete owned project. | Required (`401` if unauthenticated) |
| `GET` | `/api/projects/[id]/test-cases` | List owned project's test cases (with latest execution per case) plus project-level latest-status metrics. | Required (`401` if unauthenticated) |
| `POST` | `/api/projects/[id]/test-cases` | Create a manual test case under the owned project (`201` created). | Required (`401` if unauthenticated) |
| `PATCH` | `/api/test-cases/[id]` | Update an owned test case (partial payload, Zod validated). | Required (`401` if unauthenticated) |
| `DELETE` | `/api/test-cases/[id]` | Delete an owned test case without execution history; returns `409` if any execution exists. | Required (`401` if unauthenticated) |
| `POST` | `/api/test-cases/[id]/executions` | Record one immutable execution (`passed` / `failed` / `blocked`) and return `201`. | Required (`401` if unauthenticated) |

### Stage 4 error conventions

| Status | Meaning |
| :--- | :--- |
| `400` | Invalid JSON, invalid UUID, or Zod validation failure (response includes `issues[]`). |
| `401` | No authenticated session (`{ "error": "Unauthorized" }`). |
| `404` | Project / test case does not exist **or is owned by another user** (ownership is indistinguishable from not-found). |
| `409` | `DELETE /api/test-cases/[id]` blocked because execution history exists. |
| `503` | Supabase environment variables are not configured. |

### Stage 4 request/response shapes

- `POST /api/projects/[id]/test-cases` body: `{ title, description?, preconditions?, steps?: string[], expected_result, priority?: "low"|"medium"|"high"|"critical", category?: "functional"|"ui"|"integration"|"performance"|"security"|"other", requirement_id?: uuid|null }`. Response: `{ testCase }`.
- `PATCH /api/test-cases/[id]` body: any subset of the create fields; empty objects are rejected. Response: `{ testCase }`.
- `GET /api/projects/[id]/test-cases` response: `{ testCases, metrics }` where `metrics` contains `totalTestCases`, `executedTestCases`, `passed`, `failed`, `blocked`, `notExecuted`, `passRate`, plus historical `totalExecutions` and historical passed/failed/blocked counts.
- `POST /api/test-cases/[id]/executions` body: `{ status: "passed"|"failed"|"blocked", notes?: string }`. Response: `{ execution }` with `executed_by` taken from the session.

### Append-only execution endpoint

`/api/test-cases/[id]/executions` implements **only** `POST`. `GET`, `PUT`, `PATCH`, and `DELETE` return `405 Method Not Allowed`, matching the RLS policies that grant only `SELECT` and `INSERT` on `test_executions`. Each execution call inserts a new row; historical executions are never updated or overwritten.

## Planned Routes (Stages 5–6)

| Method | Route | Description | Stage |
| :--- | :--- | :--- | :--- |
| `GET`, `POST` | `/api/projects/[id]/bugs` | List or create bugs | Stage 5 |
| `PATCH`, `DELETE` | `/api/bugs/[id]` | Update bug status/severity / Delete | Stage 5 |
| `POST` | `/api/ai/generate-tests` | Generate test cases via Gemini & persist | Stage 5 |
| `POST` | `/api/ai/analyze-readiness` | Compute readiness score + Gemini analysis | Stage 6 |

## Verification Status (2026-12-10)

- **VERIFIED (runtime):** unauthenticated `GET`/`POST`/`PATCH`/`DELETE` calls to every Stage 3–4 endpoint return `401`; `GET`/`PUT`/`PATCH`/`DELETE` on `/executions` return `405`; unauthenticated `/dashboard`, `/projects`, and test-case pages return `307` to `/login?redirectedFrom=...`; `/`, `/login`, `/signup` return `200`.
- **VERIFIED (static/unit):** validation, ownership checks, append-only handler absence, RLS policy source, and delete-blocking `409` logic.
- **NOT VERIFIED (live):** authenticated create/read/update/delete, execution inserts, ownership isolation between two users, and RLS behavior with a signed-in session. No disposable test accounts are configured.
