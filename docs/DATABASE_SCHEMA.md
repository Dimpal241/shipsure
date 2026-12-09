# Database Schema

> Implemented in `supabase/schema.sql` (Stage 2). Ready to apply in Supabase SQL Editor.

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
- `steps` (`jsonb`, default `'[]'`)
- `expected_result` (`text`, not null, non-empty check)
- `priority` (`text`, check in `('high', 'medium', 'low')`, default `'medium'`)
- `category` (`text`, check in `('functional', 'ui', 'api', 'edge_case')`, default `'functional'`)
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
