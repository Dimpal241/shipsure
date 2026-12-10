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
| `POST` | `/api/projects/[id]/test-cases/generate` | Generate AI test case drafts with Gemini from a description and/or selected requirements; returns drafts without saving. | Required (`401` if unauthenticated) |
| `POST` | `/api/projects/[id]/test-cases/bulk` | Save reviewed AI-generated test cases in one validated batch (`source = 'ai'`, `201` created). | Required (`401` if unauthenticated) |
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

- `POST /api/projects/[id]/test-cases` body: `{ title, description?, preconditions?, steps?: string[], expected_result, priority?: "low"|"medium"|"high"|"critical", category?: "functional"|"negative"|"boundary"|"security"|"performance"|"ui"|"integration"|"edge_case"|"other"|"api", requirement_id?: uuid|null }`. Response: `{ testCase }`. The UI exposes Functional, Negative, Boundary, Security, Performance, and Usability (`ui`); the remaining values are accepted only for legacy rows.
- `PATCH /api/test-cases/[id]` body: any subset of the create fields; empty objects are rejected. Response: `{ testCase }`.
- `GET /api/projects/[id]/test-cases` response: `{ testCases, metrics }` where `metrics` contains `totalTestCases`, `executedTestCases`, `passed`, `failed`, `blocked`, `notExecuted`, `passRate`, plus historical `totalExecutions` and historical passed/failed/blocked counts.
- `POST /api/test-cases/[id]/executions` body: `{ status: "passed"|"failed"|"blocked", notes?: string }`. Response: `{ execution }` with `executed_by` taken from the session.

### Append-only execution endpoint

`/api/test-cases/[id]/executions` implements **only** `POST`. `GET`, `PUT`, `PATCH`, and `DELETE` return `405 Method Not Allowed`, matching the RLS policies that grant only `SELECT` and `INSERT` on `test_executions`. Each execution call inserts a new row; historical executions are never updated or overwritten.

## Stage 5 — AI Test Case Generation

### `POST /api/projects/[id]/test-cases/generate`

Request body:

```json
{
  "context": "Checkout flow for a subscription app",
  "requirementIds": ["<uuid>", "<uuid>"],
  "instructions": "Focus on expired sessions",
  "count": 5
}
```

- `context` (optional, ≤5000 chars), `requirementIds` (optional, ≤20 valid UUIDs), `instructions` (optional, ≤2000 chars), `count` (optional integer 1–10, default 5).
- The project's stored description and the selected requirements are added to the prompt server-side.
- If there is no stored description, no context, and no selected requirement, the endpoint returns `400` asking for more context.
- Selected requirement IDs are verified against the owned project before any Gemini call; cross-project IDs return `400`.
- Gemini is called server-side with `responseMimeType: "application/json"` and a JSON schema. The response is parsed and validated with Zod; malformed output is rejected.
- **Nothing is written to the database by this endpoint.** Response: `{ testCases, assumptions }`, where each draft contains `title`, `description`, `preconditions`, `steps[]`, `expected_result`, `priority`, `category`, and `requirement_id` (mapped from the selected requirements, or `null`). Categories are normalized server-side to `functional`, `negative`, `boundary`, `security`, `performance`, or `ui` (`usability` → `ui`, edge-case variants → `boundary`); anything else fails validation instead of being saved.

| Status | Meaning |
| :--- | :--- |
| `400` | Invalid payload, invalid requirement IDs, or insufficient context. |
| `401` | No authenticated session. |
| `404` | Project missing or owned by another user. |
| `429` | Gemini rate limit reached. |
| `502` | Gemini API failure or a response that failed validation. |
| `503` | Supabase or `GEMINI_API_KEY` is not configured. |

### `POST /api/projects/[id]/test-cases/bulk`

Request body: `{ "testCases": CreateTestCase[] }` (1–20 cases, each validated by the same `createTestCaseSchema` used for manual creation).

- Every requirement ID is verified to belong to the owned project.
- Rows are inserted with `project_id` from the route and `source = "ai"`.
- Response `201`: `{ testCases }` with joined `requirements(id, title)`.

## Stage 6 — Requirements, Bugs and Analytics

### `GET` / `POST /api/projects/[id]/requirements`

- `GET`: list the project's requirements (newest first) with a `test_case_count` per requirement.
- `POST` body: `{ "title": string(1–200), "description"?: string(≤5000), "priority"?: "low" | "medium" | "high" }`. Defaults: `description = ""`, `priority = "medium"`. Response `201`: `{ requirement: { ...row, test_case_count: 0 } }`.
- Requires auth, a valid project UUID, and project ownership (`404` for foreign/missing projects). Invalid JSON or payload returns `400`; no Supabase configuration returns `503`.

### `PATCH` / `DELETE /api/requirements/[id]`

- `PATCH` accepts any subset of `title`, `description`, `priority`; an empty object is rejected (`400`).
- `DELETE` returns `{ deleted: true, id }`. Test cases linked via `requirement_id` are kept and unlinked by the `ON DELETE SET NULL` foreign key.
- Both verify requirement ownership through the parent project and return `404` when not found or not owned.

### `GET` / `POST /api/projects/[id]/bugs`

- `GET`: list the project's bugs (newest first) with joined `test_cases(id, title)`.
- `POST` body: `{ "title": string(1–200), "description"?: string(≤5000), "severity"?: "critical" | "high" | "medium" | "low", "status"?: "open" | "in_progress" | "resolved" | "closed", "test_case_id"?: uuid | "" | null }`. Defaults: `description = ""`, `severity = "medium"`, `status = "open"`.
- A non-empty `test_case_id` must belong to the same project, otherwise `400` ("Linked test case does not belong to this project."). Response `201`: `{ bug }` with the joined test case.
- Reproduction steps are stored in `description`; the schema has no dedicated column.

### `PATCH` / `DELETE /api/bugs/[id]`

- `PATCH` accepts any subset of the create fields (including clearing `test_case_id` with `""` or `null`) and re-validates linked test-case ownership against the bug's project.
- `DELETE` returns `{ deleted: true, id }`.
- Both verify ownership through `projects.user_id = auth.uid()` and return `404` for foreign/missing bugs.

## Stage 7 — AI Quality Intelligence & Release Readiness

### `POST /api/projects/[id]/readiness`

- Computes the deterministic readiness assessment and persists it as a row in `quality_reports`.
- No request body. Response `201`: `{ report: { id, project_id, readiness_score, decision, summary, recommendations, metrics_snapshot, created_at }, readiness: { decision, score, threshold, coveragePercent, passRate, factors, counts, blockingReasons, recommendations, summary } }`.
- `readiness_score` is derived only from deterministic inputs: requirement coverage (max 40 pts), execution pass rate (max 40 pts), and open-bug burden (max 20 pts, penalties critical ×20, high ×4, medium ×2, low ×1, capped at 20). The decision is `NO_GO` when any critical bug is open/in progress or the score is below `70`.
- `metrics_snapshot` stores `toReadinessSnapshot(readiness)` (counts, factor points, blocking reasons) so reports can be re-rendered later without recomputation.
- Requires auth, a valid project UUID, and project ownership (`404` otherwise); `503` without Supabase configuration.

### `POST /api/projects/[id]/quality-intelligence`

- Runs Gemini quality analysis over the project's real requirements, latest execution statuses, and open bugs. No request body.
- Response `200`: `{ analysis: { summary, risks[], missing_coverage[], recurring_failures[], recommendations[] }, readiness: { decision, score, threshold } }`. The `readiness` block is the deterministic result passed to the model as read-only context; AI output can never change it.
- Gemini errors map to `503` (`not_configured`), `429` (`rate_limited`, including transient `503 UNAVAILABLE` upstream overloads), and `502` (`invalid_response`, `api_error`).
- The route returns `400` when the project has no requirements, test cases, or bugs. `export const maxDuration = 60` for Vercel. Requires auth + ownership; the API key never leaves the server.

## Planned Routes (Stage 7+)

No routes are currently planned; Stages 1–7 are implemented. The former `/api/ai/analyze-readiness` plan was delivered as the two project-scoped routes above.

## Verification Status (2026-12-10)

- **VERIFIED (runtime):** unauthenticated `GET`/`POST`/`PATCH`/`DELETE` calls to every Stage 3–4 endpoint return `401`; `GET`/`PUT`/`PATCH`/`DELETE` on `/executions` return `405`; unauthenticated `/dashboard`, `/projects`, and test-case pages return `307` to `/login?redirectedFrom=...`; `/`, `/login`, `/signup` return `200`.
- **VERIFIED (static/unit):** validation, ownership checks, append-only handler absence, RLS policy source, and delete-blocking `409` logic.
- **NOT VERIFIED (live):** manual test-case create/update/delete, execution inserts, and cross-user ownership isolation. No second disposable account is configured. Authenticated project create/delete and AI batch-create were verified on 2026-12-10 (see Stage 5 verification).

### Stage 5 verification

- **VERIFIED (runtime):** unauthenticated `POST` to `/generate` and `/bulk` returns `401`; `GET` on both returns `405`; the test-case page redirects unauthenticated users.
- **VERIFIED (unit/mocked):** request validation, Gemini response parsing, malformed-output rejection, missing key, API failure/rate-limit mapping, requirement-index mapping, bulk-save validation, category normalization (`usability`/edge-case aliases), and schema/migration parity for all ten stored category values. No real Gemini requests are made in tests.
- **VERIFIED (live, service layer):** `GEMINI_API_KEY` is configured; a direct server-side `generateTestCases()` call succeeded (`gemini-3.5-flash`, 3 drafts).
- **VERIFIED (live, authenticated, 2026-12-10):** a disposable account generated 5 drafts from a project description (no requirements), edited one title, removed one draft, toggled selection, and bulk-saved 4 cases. The store returned 4 rows with `source="ai"`, categories `functional`/`negative`/`boundary`/`ui`, correct `project_id`, and complete steps/expected results. Invalid payloads returned `400`; unauthenticated calls returned `401`.
- **NOT VERIFIED / BLOCKED:** requirement-based generation (no requirement creation UI/API exists in Stages 1–5) and cross-user ownership isolation (needs a second independent signed-in session).

### Stage 6 verification

- **VERIFIED (unit/static):** requirement and bug Zod schemas (defaults, trimming, enum and UUID rejection, non-empty updates), deterministic coverage math (`null` for zero requirements, foreign links ignored), bug severity counts, dashboard metric aggregation, and route source assertions for `503`/`401`/`400`/`404` handling, project ownership helpers, linked-test-case confinement, and absence of service-role keys.
- **VERIFIED (browser E2E):** see the Stage 6 section in `docs/TESTING_REPORT.md` for the performed UI checks (requirements CRUD, bug CRUD + filters, charts).
- **NOT VERIFIED live:** cross-user ownership rejection (needs a second independent account); this remains enforced by route helpers and RLS and covered by static assertions.

### Stage 7 verification

- **VERIFIED (unit):** readiness engine math (critical bug forces `NO_GO`, resolved critical does not block, in-progress critical blocks, latest execution wins with ID tie-break, bug penalties cap at 20, threshold boundary 70 GO / 69 NO_GO, `null` coverage/pass rate when data is absent), snapshot round-trip, AI response parsing (fenced JSON, invalid JSON, schema mismatch), mocked Gemini success/not-configured/rate-limit/API-error paths, and report HTML escaping.
- **VERIFIED (runtime, unauthenticated):** `POST /readiness` and `POST /quality-intelligence` return `401`; readiness pages redirect to `/login` (`307`).
- **VERIFIED (live, authenticated, 2026-12-10):** readiness page rendered `GO` at `76/100`; live Gemini analysis returned `200` and rendered risks/missing coverage/recurring failures/recommendations without altering the decision; transient Gemini `503` surfaced as a friendly retry message; creating a Critical bug flipped the page to `NO_GO` at `60/100` with a critical blocking reason; the report persisted (201) and rendered on its detail page; download produced no errors.
