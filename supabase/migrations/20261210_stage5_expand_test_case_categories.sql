-- ============================================================================
-- ShipSure — Stage 5: Add Negative and Boundary test-case categories (additive)
-- ============================================================================
-- Adds 'negative' and 'boundary' to the test_cases category constraint.
-- Every previously valid value is retained, so existing records remain valid
-- and no data is remapped or deleted. Tables, columns, RLS policies, indexes,
-- and foreign keys are untouched. Safe to run on a populated database.
-- ============================================================================

BEGIN;

ALTER TABLE public.test_cases
  DROP CONSTRAINT IF EXISTS test_cases_category_check;

ALTER TABLE public.test_cases
  ADD CONSTRAINT test_cases_category_check
  CHECK (
    category IN (
      'functional',
      'negative',
      'boundary',
      'security',
      'performance',
      'ui',
      'integration',
      'edge_case',
      'other',
      'api'
    )
  );

COMMIT;
