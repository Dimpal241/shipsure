# Database Schema

> Implemented in `supabase/schema.sql`. The live Supabase project contains all six tables and the expected columns (verified 2026-12-10); the SQL file has been executed against it.

## Tables

### 1. `projects`
- `id` (`uuid`, PK, default `gen_random_uuid()`)
- `user_id` (`uuid`, FK → `auth.users(id)` ON DELETE CASCADE, not null)
- `name` (`text`, not null, non-empty check)
- `description` (`text`)
- `app_url` (`text`)
- `status` (`text`, check in `('active', 'archived')`, default `'active'`)
- `created_at` (`timestamptz`, default `now()`)
- `updated_at` (`timestamptz`, default `now()`, auto-updated via trigger)

### 2. `requirements`
- `id` (`uuid`, PK, default `gen_random_uuid()`)
- `project_id` (`uuid`, FK → `projects(id)` ON DELETE CASCADE, not null)
- `title` (`text`, not null, non-empty check)
- `description` (`text`)
- `priority` (`text`, check in `('high', 'medium', 'low')`, default `'medium'`)
- `created_at` (`timestamptz`, default `now()`)
- `updated_at` (`timestamptz`, default `now()`, auto-updated via trigger)

### 3. `test_cases`
- `id` (`uuid`, PK, default `gen_random_uuid()`)
- `project_id` (`uuid`, FK → `projects(id)` ON DELETE CASCADE, not null)
- `requirement_id` (`uuid`, FK → `requirements(id)` ON DELETE SET NULL, nullable)
- `title` (`text`, not null, non-empty check)
- `description` (`text`)
- `preconditions` (`text`)
- `steps` (`jsonb`, default `'[]'`; stores an array of step strings, entered one-per-line in the UI)
- `expected_result` (`text`, not null, non-empty check)
- `priority` (`text`, check in `('low', 'medium', 'high', 'critical')`, default `'medium'`)
- `category` (`text`, check in `('functional', 'ui', 'api', 'edge_case', 'integration', 'performance', 'security', 'other')`, default `'functional'`; `api` and `edge_case` are legacy values retained for existing records)
- `source` (`text`, check in `('manual', 'ai')`, default `'manual'`)
- `created_at` (`timestamptz`, default `now()`)
- `updated_at` (`timestamptz`, default `now()`, auto-updated via trigger)

### 4. `test_executions` (Append-Only History)
- `id` (`uuid`, PK, default `gen_random_uuid()`)
- `test_case_id` (`uuid`, FK → `test_cases(id)` ON DELETE CASCADE, not null)
- `status` (`text`, check in `('passed', 'failed', 'blocked')`, not null)
- `execution_notes` (`text`)
- `executed_at` (`timestamptz`, default `now()`)
- `executed_by` (`uuid`, FK → `auth.users(id)` ON DELETE CASCADE, not null)

### 5. `bugs`
- `id` (`uuid`, PK, default `gen_random_uuid()`)
- `project_id` (`uuid`, FK → `projects(id)` ON DELETE CASCADE, not null)
- `test_case_id` (`uuid`, FK → `test_cases(id)` ON DELETE SET NULL, nullable)
- `title` (`text`, not null, non-empty check)
- `description` (`text`)
- `severity` (`text`, check in `('critical', 'high', 'medium', 'low')`, default `'medium'`)
- `status` (`text`, check in `('open', 'in_progress', 'resolved', 'closed')`, default `'open'`)
- `created_at` (`timestamptz`, default `now()`)
- `updated_at` (`timestamptz`, default `now()`, auto-updated via trigger)

### 6. `quality_reports`
- `id` (`uuid`, PK, default `gen_random_uuid()`)
- `project_id` (`uuid`, FK → `projects(id)` ON DELETE CASCADE, not null)
- `readiness_score` (`integer`, check `0..100`, not null)
- `decision` (`text`, check in `('GO', 'NO_GO')`, not null)
- `summary` (`text`)
- `recommendations` (`jsonb`, default `'[]'`)
- `metrics_snapshot` (`jsonb`, default `'{}'`)
- `created_at` (`timestamptz`, default `now()`)

## Row-Level Security (RLS)
- RLS is enabled on all six tables.
- `projects`: `SELECT`, `INSERT`, `UPDATE`, `DELETE` gated by `user_id = auth.uid()`.
- `requirements`, `test_cases`, `bugs`, `quality_reports`: `SELECT`, `INSERT`, `UPDATE`, `DELETE` gated by `EXISTS` ownership check on `projects.user_id = auth.uid()`. `test_cases` and `bugs` also verify in `WITH CHECK` that optional `requirement_id` / `test_case_id` belong to the same `project_id`.
- `test_executions`: `SELECT` and `INSERT` (`executed_by = auth.uid()` + parent project ownership) only. Neither `UPDATE` nor `DELETE` policies are granted so execution history remains strictly append-only (enforced via `supabase/schema.sql` and `supabase/migrations/20261210_remove_test_executions_delete_policy.sql`).

## Migrations

- `supabase/migrations/20261210_remove_test_executions_delete_policy.sql` — drops the historical `test_executions` delete policy (append-only enforcement).
- `supabase/migrations/20261210_stage4_expand_test_case_enums.sql` — additive Stage 4 migration that recreates `test_cases_priority_check` with `low | medium | high | critical` and `test_cases_category_check` with `functional | ui | api | edge_case | integration | performance | security | other`. All previously valid values are retained, so existing rows remain valid and no data is remapped or deleted. Tables, columns, RLS policies, and foreign keys are untouched.

`supabase/schema.sql` reflects the post-migration constraints for fresh installs.

> **Application status (2026-12-10):** the Stage 4 SQL migration file has not been applied by this project session. It is unnecessary for the current live database if the tables were created from the updated `schema.sql`, which already contains the final priority/category lists. Whether a standalone migration was run cannot be determined from the outside.
>
> **Live verification snapshot:** with the public anon key, all six tables returned `200` for column-select queries (all expected columns present), and anonymous inserts were rejected with `401` / code `42501` ("new row violates row-level security policy") on every table. Constraint values, foreign keys, indexes, triggers, and individual policy definitions **cannot be introspected with the anon key** and remain `NOT VERIFIED` live.
