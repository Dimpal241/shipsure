-- ============================================================================
-- Migration: Enforce strict append-only history on public.test_executions
-- Removes the DELETE RLS policy so test execution records can only be
-- inserted and selected by the owning project user (no UPDATE or DELETE).
-- ============================================================================

DROP POLICY IF EXISTS "test_executions_delete_own" ON public.test_executions;
