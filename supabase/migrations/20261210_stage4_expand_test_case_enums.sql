-- ============================================================================
-- ShipSure — Stage 4: Expand test_cases enumeration constraints (additive)
-- ============================================================================
-- Adds the 'critical' priority and the Stage 4 manual-testing categories.
-- Every previously valid value is retained so existing records remain valid;
-- no tables, columns, data, RLS policies, or foreign keys are modified.
-- Safe to run on a populated database: all existing rows still satisfy the
-- new constraints, therefore no record is remapped or deleted.
-- ============================================================================

BEGIN;

-- priority: low | medium | high | critical
ALTER TABLE public.test_cases
  DROP CONSTRAINT IF EXISTS test_cases_priority_check;

ALTER TABLE public.test_cases
  ADD CONSTRAINT test_cases_priority_check
  CHECK (priority IN ('low', 'medium', 'high', 'critical'));

-- category: functional | ui | integration | performance | security | other
-- (legacy 'api' and 'edge_case' values are preserved for backward compatibility)
ALTER TABLE public.test_cases
  DROP CONSTRAINT IF EXISTS test_cases_category_check;

ALTER TABLE public.test_cases
  ADD CONSTRAINT test_cases_category_check
  CHECK (
    category IN (
      'functional',
      'ui',
      'api',
      'edge_case',
      'integration',
      'performance',
      'security',
      'other'
    )
  );

COMMIT;
