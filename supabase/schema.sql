-- ============================================================================
-- ShipSure — Supabase PostgreSQL Schema & Row-Level Security (Stage 2)
-- ============================================================================

-- Ensure pgcrypto is available for gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- Shared updated_at trigger function
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 1. projects
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) > 0),
  description TEXT,
  app_url TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_projects_user_id ON public.projects(user_id);

DROP TRIGGER IF EXISTS trg_projects_updated_at ON public.projects;
CREATE TRIGGER trg_projects_updated_at
  BEFORE UPDATE ON public.projects
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. requirements
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.requirements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(trim(title)) > 0),
  description TEXT,
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('high', 'medium', 'low')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_requirements_project_id ON public.requirements(project_id);

DROP TRIGGER IF EXISTS trg_requirements_updated_at ON public.requirements;
CREATE TRIGGER trg_requirements_updated_at
  BEFORE UPDATE ON public.requirements
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. test_cases
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.test_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  requirement_id UUID REFERENCES public.requirements(id) ON DELETE SET NULL,
  title TEXT NOT NULL CHECK (char_length(trim(title)) > 0),
  description TEXT,
  preconditions TEXT,
  steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  expected_result TEXT NOT NULL CHECK (char_length(trim(expected_result)) > 0),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  -- 'api', 'edge_case', 'integration', and 'other' are legacy values retained
  -- for backward compatibility; the UI offers functional, negative, boundary,
  -- security, performance, and usability (stored as 'ui').
  category TEXT NOT NULL DEFAULT 'functional' CHECK (category IN ('functional', 'negative', 'boundary', 'security', 'performance', 'ui', 'integration', 'edge_case', 'other', 'api')),
  source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'ai')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_test_cases_project_id ON public.test_cases(project_id);
CREATE INDEX IF NOT EXISTS idx_test_cases_requirement_id ON public.test_cases(requirement_id);

DROP TRIGGER IF EXISTS trg_test_cases_updated_at ON public.test_cases;
CREATE TRIGGER trg_test_cases_updated_at
  BEFORE UPDATE ON public.test_cases
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. test_executions (append-only execution history)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.test_executions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_case_id UUID NOT NULL REFERENCES public.test_cases(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('passed', 'failed', 'blocked')),
  execution_notes TEXT,
  executed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  executed_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_test_executions_test_case_id ON public.test_executions(test_case_id);
CREATE INDEX IF NOT EXISTS idx_test_executions_executed_by ON public.test_executions(executed_by);

-- ----------------------------------------------------------------------------
-- 5. bugs
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.bugs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  test_case_id UUID REFERENCES public.test_cases(id) ON DELETE SET NULL,
  title TEXT NOT NULL CHECK (char_length(trim(title)) > 0),
  description TEXT,
  severity TEXT NOT NULL DEFAULT 'medium' CHECK (severity IN ('critical', 'high', 'medium', 'low')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_bugs_project_id ON public.bugs(project_id);
CREATE INDEX IF NOT EXISTS idx_bugs_test_case_id ON public.bugs(test_case_id);

DROP TRIGGER IF EXISTS trg_bugs_updated_at ON public.bugs;
CREATE TRIGGER trg_bugs_updated_at
  BEFORE UPDATE ON public.bugs
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. quality_reports
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.quality_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  readiness_score INTEGER NOT NULL CHECK (readiness_score >= 0 AND readiness_score <= 100),
  decision TEXT NOT NULL CHECK (decision IN ('GO', 'NO_GO')),
  summary TEXT,
  recommendations JSONB NOT NULL DEFAULT '[]'::jsonb,
  metrics_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_quality_reports_project_id ON public.quality_reports(project_id);

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_executions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bugs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quality_reports ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- RLS Policies: projects
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "projects_select_own" ON public.projects;
CREATE POLICY "projects_select_own" ON public.projects
  FOR SELECT
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "projects_insert_own" ON public.projects;
CREATE POLICY "projects_insert_own" ON public.projects
  FOR INSERT
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "projects_update_own" ON public.projects;
CREATE POLICY "projects_update_own" ON public.projects
  FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "projects_delete_own" ON public.projects;
CREATE POLICY "projects_delete_own" ON public.projects
  FOR DELETE
  USING (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- RLS Policies: requirements
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "requirements_select_own" ON public.requirements;
CREATE POLICY "requirements_select_own" ON public.requirements
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = requirements.project_id AND p.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "requirements_insert_own" ON public.requirements;
CREATE POLICY "requirements_insert_own" ON public.requirements
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = requirements.project_id AND p.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "requirements_update_own" ON public.requirements;
CREATE POLICY "requirements_update_own" ON public.requirements
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = requirements.project_id AND p.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = requirements.project_id AND p.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "requirements_delete_own" ON public.requirements;
CREATE POLICY "requirements_delete_own" ON public.requirements
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = requirements.project_id AND p.user_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- RLS Policies: test_cases
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "test_cases_select_own" ON public.test_cases;
CREATE POLICY "test_cases_select_own" ON public.test_cases
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = test_cases.project_id AND p.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "test_cases_insert_own" ON public.test_cases;
CREATE POLICY "test_cases_insert_own" ON public.test_cases
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = test_cases.project_id AND p.user_id = auth.uid()
    )
    AND (
      test_cases.requirement_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.requirements r
        WHERE r.id = test_cases.requirement_id
          AND r.project_id = test_cases.project_id
      )
    )
  );

DROP POLICY IF EXISTS "test_cases_update_own" ON public.test_cases;
CREATE POLICY "test_cases_update_own" ON public.test_cases
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = test_cases.project_id AND p.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = test_cases.project_id AND p.user_id = auth.uid()
    )
    AND (
      test_cases.requirement_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.requirements r
        WHERE r.id = test_cases.requirement_id
          AND r.project_id = test_cases.project_id
      )
    )
  );

DROP POLICY IF EXISTS "test_cases_delete_own" ON public.test_cases;
CREATE POLICY "test_cases_delete_own" ON public.test_cases
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = test_cases.project_id AND p.user_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- RLS Policies: test_executions (append-only: SELECT and INSERT only; no UPDATE or DELETE)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "test_executions_select_own" ON public.test_executions;
CREATE POLICY "test_executions_select_own" ON public.test_executions
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.test_cases tc
      JOIN public.projects p ON p.id = tc.project_id
      WHERE tc.id = test_executions.test_case_id AND p.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "test_executions_insert_own" ON public.test_executions;
CREATE POLICY "test_executions_insert_own" ON public.test_executions
  FOR INSERT
  WITH CHECK (
    executed_by = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.test_cases tc
      JOIN public.projects p ON p.id = tc.project_id
      WHERE tc.id = test_executions.test_case_id AND p.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "test_executions_update_own" ON public.test_executions;
DROP POLICY IF EXISTS "test_executions_delete_own" ON public.test_executions;

-- ----------------------------------------------------------------------------
-- RLS Policies: bugs
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "bugs_select_own" ON public.bugs;
CREATE POLICY "bugs_select_own" ON public.bugs
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = bugs.project_id AND p.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "bugs_insert_own" ON public.bugs;
CREATE POLICY "bugs_insert_own" ON public.bugs
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = bugs.project_id AND p.user_id = auth.uid()
    )
    AND (
      bugs.test_case_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.test_cases tc
        WHERE tc.id = bugs.test_case_id
          AND tc.project_id = bugs.project_id
      )
    )
  );

DROP POLICY IF EXISTS "bugs_update_own" ON public.bugs;
CREATE POLICY "bugs_update_own" ON public.bugs
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = bugs.project_id AND p.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = bugs.project_id AND p.user_id = auth.uid()
    )
    AND (
      bugs.test_case_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.test_cases tc
        WHERE tc.id = bugs.test_case_id
          AND tc.project_id = bugs.project_id
      )
    )
  );

DROP POLICY IF EXISTS "bugs_delete_own" ON public.bugs;
CREATE POLICY "bugs_delete_own" ON public.bugs
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = bugs.project_id AND p.user_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- RLS Policies: quality_reports
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "quality_reports_select_own" ON public.quality_reports;
CREATE POLICY "quality_reports_select_own" ON public.quality_reports
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = quality_reports.project_id AND p.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "quality_reports_insert_own" ON public.quality_reports;
CREATE POLICY "quality_reports_insert_own" ON public.quality_reports
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = quality_reports.project_id AND p.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "quality_reports_update_own" ON public.quality_reports;
CREATE POLICY "quality_reports_update_own" ON public.quality_reports
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = quality_reports.project_id AND p.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = quality_reports.project_id AND p.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "quality_reports_delete_own" ON public.quality_reports;
CREATE POLICY "quality_reports_delete_own" ON public.quality_reports
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = quality_reports.project_id AND p.user_id = auth.uid()
    )
  );
