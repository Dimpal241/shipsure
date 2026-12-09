# Database Schema

> Planned Supabase PostgreSQL schema (to be implemented in Stage 2).

## Tables

### 1. `projects`
- `id` (`uuid`, PK, default `gen_random_uuid()`)
- `user_id` (`uuid`, FK → `auth.users.id`, not null)
- `name` (`text`, not null)
- `description` (`text`)
- `app_url` (`text`, optional)
- `tech_stack` (`text`, optional)
- `created_at` (`timestamptz`, default `now()`)
- `updated_at` (`timestamptz`, default `now()`)

### 2. `test_cases`
- `id` (`uuid`, PK, default `gen_random_uuid()`)
- `project_id` (`uuid`, FK → `projects.id` ON DELETE CASCADE, not null)
- `title` (`text`, not null)
- `description` (`text`)
- `steps` (`jsonb`, default `'[]'`)
- `expected_result` (`text`, not null)
- `priority` (`text`, check in `('low', 'medium', 'high', 'critical')`, default `'medium'`)
- `status` (`text`, check in `('pending', 'passed', 'failed', 'blocked')`, default `'pending'`)
- `actual_result` (`text`, nullable)
- `source` (`text`, check in `('manual', 'ai')`, default `'manual'`)
- `executed_at` (`timestamptz`, nullable)
- `created_at` (`timestamptz`, default `now()`)

### 3. `bugs`
- `id` (`uuid`, PK, default `gen_random_uuid()`)
- `project_id` (`uuid`, FK → `projects.id` ON DELETE CASCADE, not null)
- `test_case_id` (`uuid`, FK → `test_cases.id` ON DELETE SET NULL, nullable)
- `title` (`text`, not null)
- `description` (`text`)
- `severity` (`text`, check in `('low', 'medium', 'high', 'critical')`, default `'medium'`)
- `status` (`text`, check in `('open', 'in_progress', 'resolved', 'closed')`, default `'open'`)
- `created_at` (`timestamptz`, default `now()`)
- `updated_at` (`timestamptz`, default `now()`)

### 4. `ai_analyses`
- `id` (`uuid`, PK, default `gen_random_uuid()`)
- `project_id` (`uuid`, FK → `projects.id` ON DELETE CASCADE, not null)
- `readiness_score` (`integer`, 0–100, not null)
- `decision` (`text`, check in `('GO', 'NO-GO')`, not null)
- `summary` (`text`, not null)
- `recommendations` (`jsonb`, default `'[]'`)
- `risk_areas` (`jsonb`, default `'[]'`)
- `created_at` (`timestamptz`, default `now()`)

## Security
- Row-Level Security (RLS) will be enabled on all tables so users can only access rows belonging to their own projects (`user_id = auth.uid()`).
