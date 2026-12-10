import {
  computeTestCaseMetrics,
  emptyTestCaseMetrics,
  getLatestExecutionMap,
  type ProjectRef,
  type RequirementOption,
  type TestCaseMetrics,
  type TestCaseRecord,
  type TestCaseWithLatest,
  type TestExecutionRecord,
} from "@/lib/test-cases/metrics";
import { isSupabaseConfigured } from "./env";
import { createClient } from "./server";

interface OwnedProjectResult {
  project: ProjectRef | null;
  error: string | null;
}

interface OwnedTestCaseResult {
  testCase: TestCaseRecord | null;
  error: string | null;
}

const NOT_CONFIGURED =
  "Supabase environment variables are not configured.";

export async function getOwnedProject(
  userId: string,
  projectId: string
): Promise<OwnedProjectResult> {
  if (!isSupabaseConfigured()) {
    return { project: null, error: NOT_CONFIGURED };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .select("id, name, description")
    .eq("id", projectId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    return { project: null, error: error.message };
  }

  return { project: (data as ProjectRef | null) ?? null, error: null };
}

/**
 * Loads a test case and verifies ownership through its parent project.
 * Missing or cross-user records resolve to `testCase: null` (treated as 404).
 */
export async function getOwnedTestCase(
  userId: string,
  testCaseId: string
): Promise<OwnedTestCaseResult> {
  if (!isSupabaseConfigured()) {
    return { testCase: null, error: NOT_CONFIGURED };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("test_cases")
    .select("*, requirements(id, title)")
    .eq("id", testCaseId)
    .maybeSingle();

  if (error) {
    return { testCase: null, error: error.message };
  }

  if (!data) {
    return { testCase: null, error: null };
  }

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("id")
    .eq("id", data.project_id)
    .eq("user_id", userId)
    .maybeSingle();

  if (projectError) {
    return { testCase: null, error: projectError.message };
  }

  if (!project) {
    return { testCase: null, error: null };
  }

  return { testCase: data as TestCaseRecord, error: null };
}

export async function listRequirementOptions(
  projectId: string
): Promise<{ requirements: RequirementOption[]; error: string | null }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("requirements")
    .select("id, title")
    .eq("project_id", projectId)
    .order("title", { ascending: true });

  if (error) {
    return { requirements: [], error: error.message };
  }

  return { requirements: (data ?? []) as RequirementOption[], error: null };
}

export interface GenerationRequirement {
  id: string;
  title: string;
  description: string | null;
}

/**
 * Loads only requirements that belong to the given project. The caller compares
 * the returned IDs with the requested IDs to reject cross-project references.
 */
export async function getRequirementsForGeneration(
  projectId: string,
  requirementIds: string[]
): Promise<{ requirements: GenerationRequirement[]; error: string | null }> {
  if (requirementIds.length === 0) {
    return { requirements: [], error: null };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("requirements")
    .select("id, title, description")
    .eq("project_id", projectId)
    .in("id", requirementIds);

  if (error) {
    return { requirements: [], error: error.message };
  }

  return {
    requirements: (data ?? []) as GenerationRequirement[],
    error: null,
  };
}

export async function listProjectTestCases(
  userId: string,
  projectId: string
): Promise<{
  testCases: TestCaseWithLatest[];
  executions: TestExecutionRecord[];
  error: string | null;
}> {
  if (!isSupabaseConfigured()) {
    return { testCases: [], executions: [], error: NOT_CONFIGURED };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("test_cases")
    .select("*, requirements(id, title)")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });

  if (error) {
    return { testCases: [], executions: [], error: error.message };
  }

  const testCases = (data ?? []) as TestCaseRecord[];
  if (testCases.length === 0) {
    return { testCases: [], executions: [], error: null };
  }

  const { data: executions, error: executionError } = await supabase
    .from("test_executions")
    .select(
      "id, test_case_id, status, execution_notes, executed_at, executed_by"
    )
    .in(
      "test_case_id",
      testCases.map((tc) => tc.id)
    )
    .order("executed_at", { ascending: false });

  if (executionError) {
    return { testCases: [], executions: [], error: executionError.message };
  }

  const executionRecords = (executions ?? []) as TestExecutionRecord[];
  const latest = getLatestExecutionMap(executionRecords);

  return {
    testCases: testCases.map((testCase) => ({
      ...testCase,
      latestExecution: latest.get(testCase.id) ?? null,
    })),
    executions: executionRecords,
    error: null,
  };
}

export async function getProjectTestCaseWorkspace(
  userId: string,
  projectId: string
): Promise<{
  project: ProjectRef | null;
  requirements: RequirementOption[];
  testCases: TestCaseWithLatest[];
  metrics: TestCaseMetrics;
  error: string | null;
}> {
  const owned = await getOwnedProject(userId, projectId);
  if (owned.error) {
    return {
      project: null,
      requirements: [],
      testCases: [],
      metrics: emptyTestCaseMetrics,
      error: owned.error,
    };
  }

  if (!owned.project) {
    return {
      project: null,
      requirements: [],
      testCases: [],
      metrics: emptyTestCaseMetrics,
      error: null,
    };
  }

  const [cases, requirements] = await Promise.all([
    listProjectTestCases(userId, projectId),
    listRequirementOptions(projectId),
  ]);

  const error = cases.error || requirements.error;
  if (error) {
    return {
      project: owned.project,
      requirements: [],
      testCases: [],
      metrics: emptyTestCaseMetrics,
      error,
    };
  }

  const metrics = computeTestCaseMetrics(cases.testCases, cases.executions);

  return {
    project: owned.project,
    requirements: requirements.requirements,
    testCases: cases.testCases,
    metrics,
    error: null,
  };
}

export async function getTestCaseDetail(
  userId: string,
  projectId: string,
  testCaseId: string
): Promise<{
  project: ProjectRef | null;
  testCase: TestCaseRecord | null;
  executions: TestExecutionRecord[];
  requirements: RequirementOption[];
  error: string | null;
}> {
  const owned = await getOwnedProject(userId, projectId);
  if (owned.error) {
    return {
      project: null,
      testCase: null,
      executions: [],
      requirements: [],
      error: owned.error,
    };
  }

  if (!owned.project) {
    return {
      project: null,
      testCase: null,
      executions: [],
      requirements: [],
      error: null,
    };
  }

  const supabase = await createClient();
  const { data: testCase, error: testCaseError } = await supabase
    .from("test_cases")
    .select("*, requirements(id, title)")
    .eq("id", testCaseId)
    .eq("project_id", projectId)
    .maybeSingle();

  if (testCaseError) {
    return {
      project: owned.project,
      testCase: null,
      executions: [],
      requirements: [],
      error: testCaseError.message,
    };
  }

  if (!testCase) {
    return {
      project: owned.project,
      testCase: null,
      executions: [],
      requirements: [],
      error: null,
    };
  }

  const [executionsRes, requirements] = await Promise.all([
    supabase
      .from("test_executions")
      .select(
        "id, test_case_id, status, execution_notes, executed_at, executed_by"
      )
      .eq("test_case_id", testCaseId)
      .order("executed_at", { ascending: false }),
    listRequirementOptions(projectId),
  ]);

  const error = executionsRes.error?.message || requirements.error;

  return {
    project: owned.project,
    testCase: testCase as TestCaseRecord,
    executions: (executionsRes.data ?? []) as TestExecutionRecord[],
    requirements: requirements.requirements,
    error,
  };
}

export async function getProjectTestCaseMetrics(
  userId: string,
  projectId: string
): Promise<{ metrics: TestCaseMetrics; error: string | null }> {
  const owned = await getOwnedProject(userId, projectId);
  if (owned.error) {
    return { metrics: emptyTestCaseMetrics, error: owned.error };
  }

  if (!owned.project) {
    return { metrics: emptyTestCaseMetrics, error: null };
  }

  const supabase = await createClient();
  const { data: testCases, error: casesError } = await supabase
    .from("test_cases")
    .select("id")
    .eq("project_id", projectId);

  if (casesError) {
    return { metrics: emptyTestCaseMetrics, error: casesError.message };
  }

  const ids = (testCases ?? []).map((tc) => tc.id);
  if (ids.length === 0) {
    return { metrics: emptyTestCaseMetrics, error: null };
  }

  const { data: executions, error: executionError } = await supabase
    .from("test_executions")
    .select(
      "id, test_case_id, status, execution_notes, executed_at, executed_by"
    )
    .in("test_case_id", ids);

  if (executionError) {
    return { metrics: emptyTestCaseMetrics, error: executionError.message };
  }

  return {
    metrics: computeTestCaseMetrics(
      ids.map((id) => ({ id })),
      (executions ?? []) as TestExecutionRecord[]
    ),
    error: null,
  };
}

export async function countTestCaseExecutions(
  testCaseId: string
): Promise<{ count: number; error: string | null }> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("test_executions")
    .select("id", { count: "exact", head: true })
    .eq("test_case_id", testCaseId);

  if (error) {
    return { count: 0, error: error.message };
  }

  return { count: count ?? 0, error: null };
}

export async function requirementBelongsToProject(
  projectId: string,
  requirementId: string
): Promise<{ valid: boolean; error: string | null }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("requirements")
    .select("id")
    .eq("id", requirementId)
    .eq("project_id", projectId)
    .maybeSingle();

  if (error) {
    return { valid: false, error: error.message };
  }

  return { valid: Boolean(data), error: null };
}
