import {
  computeRequirementCoverage,
  countBugSeverities,
  type BugSeverityCounts,
} from "@/lib/analytics/coverage";
import {
  computeDashboardMetrics,
  type BugSummaryRecord,
  type DashboardMetrics,
  type ProjectRecord,
  type QualityReportSummaryRecord,
  type TestCaseSummaryRecord,
  type TestExecutionSummaryRecord,
} from "@/lib/dashboard/metrics";
import { isSupabaseConfigured } from "./env";
import { createClient } from "./server";

export interface ProjectStats {
  testCasesCount: number;
  passedExecutionsCount: number;
  failedExecutionsCount: number;
  blockedExecutionsCount: number;
  openBugsCount: number;
  requirementsCount: number;
  requirementsCovered: number;
  requirementCoveragePercent: number | null;
  bugSeverityCounts: BugSeverityCounts;
  latestReadinessScore: number | null;
  latestDecision: "GO" | "NO_GO" | null;
}

export async function listUserProjects(userId: string): Promise<{
  projects: ProjectRecord[];
  error: string | null;
}> {
  if (!isSupabaseConfigured()) {
    return {
      projects: [],
      error: "Supabase environment variables are not configured.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });

  if (error) {
    return { projects: [], error: error.message };
  }

  return { projects: (data ?? []) as ProjectRecord[], error: null };
}

export async function getUserProjectById(
  userId: string,
  projectId: string
): Promise<{
  project: ProjectRecord | null;
  stats: ProjectStats;
  error: string | null;
}> {
  const emptyStats: ProjectStats = {
    testCasesCount: 0,
    passedExecutionsCount: 0,
    failedExecutionsCount: 0,
    blockedExecutionsCount: 0,
    openBugsCount: 0,
    requirementsCount: 0,
    requirementsCovered: 0,
    requirementCoveragePercent: null,
    bugSeverityCounts: { critical: 0, high: 0, medium: 0, low: 0 },
    latestReadinessScore: null,
    latestDecision: null,
  };

  if (!isSupabaseConfigured()) {
    return {
      project: null,
      stats: emptyStats,
      error: "Supabase environment variables are not configured.",
    };
  }

  const supabase = await createClient();
  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("*")
    .eq("id", projectId)
    .eq("user_id", userId)
    .maybeSingle();

  if (projectError) {
    return { project: null, stats: emptyStats, error: projectError.message };
  }

  if (!project) {
    return { project: null, stats: emptyStats, error: null };
  }

  const [testCasesRes, bugsRes, reportsRes, requirementsRes] = await Promise.all([
    supabase
      .from("test_cases")
      .select("id, requirement_id")
      .eq("project_id", projectId),
    supabase
      .from("bugs")
      .select("id, status, severity")
      .eq("project_id", projectId),
    supabase
      .from("quality_reports")
      .select("readiness_score, decision, created_at")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false })
      .limit(1),
    supabase
      .from("requirements")
      .select("id")
      .eq("project_id", projectId),
  ]);

  const testCaseIds = (testCasesRes.data ?? []).map((tc) => tc.id);
  let passedExecutionsCount = 0;
  let failedExecutionsCount = 0;
  let blockedExecutionsCount = 0;

  if (testCaseIds.length > 0) {
    const { data: executions } = await supabase
      .from("test_executions")
      .select("status")
      .in("test_case_id", testCaseIds);

    for (const ex of executions ?? []) {
      if (ex.status === "passed") passedExecutionsCount += 1;
      if (ex.status === "failed") failedExecutionsCount += 1;
      if (ex.status === "blocked") blockedExecutionsCount += 1;
    }
  }

  const bugs = bugsRes.data ?? [];
  const openBugsCount = bugs.filter(
    (b) => b.status === "open" || b.status === "in_progress"
  ).length;
  const latestReport = reportsRes.data?.[0] ?? null;
  const coverage = computeRequirementCoverage(
    requirementsRes.data ?? [],
    testCasesRes.data ?? []
  );

  return {
    project: project as ProjectRecord,
    stats: {
      testCasesCount: testCaseIds.length,
      passedExecutionsCount,
      failedExecutionsCount,
      blockedExecutionsCount,
      openBugsCount,
      requirementsCount: coverage.totalRequirements,
      requirementsCovered: coverage.coveredRequirements,
      requirementCoveragePercent: coverage.coveragePercent,
      bugSeverityCounts: countBugSeverities(
        bugs as { severity: BugSummaryRecord["severity"] }[]
      ),
      latestReadinessScore: latestReport?.readiness_score ?? null,
      latestDecision:
        (latestReport?.decision as "GO" | "NO_GO" | undefined) ?? null,
    },
    error: null,
  };
}

export async function getDashboardData(userId: string): Promise<{
  projects: ProjectRecord[];
  metrics: DashboardMetrics;
  error: string | null;
}> {
  const emptyMetrics = computeDashboardMetrics({
    projects: [],
    testCases: [],
    executions: [],
    bugs: [],
    qualityReports: [],
  });

  const { projects, error: projectsError } = await listUserProjects(userId);
  if (projectsError) {
    return { projects: [], metrics: emptyMetrics, error: projectsError };
  }

  if (projects.length === 0) {
    return { projects: [], metrics: emptyMetrics, error: null };
  }

  const supabase = await createClient();
  const projectIds = projects.map((p) => p.id);

  const [testCasesRes, bugsRes, reportsRes, requirementsRes] = await Promise.all([
    supabase
      .from("test_cases")
      .select("id, project_id, title, requirement_id, created_at")
      .in("project_id", projectIds),
    supabase
      .from("bugs")
      .select("id, project_id, title, severity, status, created_at")
      .in("project_id", projectIds),
    supabase
      .from("quality_reports")
      .select("id, project_id, readiness_score, decision, created_at")
      .in("project_id", projectIds),
    supabase
      .from("requirements")
      .select("id")
      .in("project_id", projectIds),
  ]);

  const queryError =
    testCasesRes.error?.message ||
    bugsRes.error?.message ||
    reportsRes.error?.message ||
    requirementsRes.error?.message ||
    null;

  if (queryError) {
    return { projects, metrics: emptyMetrics, error: queryError };
  }

  const testCases = (testCasesRes.data ?? []) as TestCaseSummaryRecord[];
  const testCaseIds = testCases.map((tc) => tc.id);

  let executions: TestExecutionSummaryRecord[] = [];
  if (testCaseIds.length > 0) {
    const executionsRes = await supabase
      .from("test_executions")
      .select("id, test_case_id, status, executed_at")
      .in("test_case_id", testCaseIds);

    if (executionsRes.error) {
      return {
        projects,
        metrics: emptyMetrics,
        error: executionsRes.error.message,
      };
    }

    executions = (executionsRes.data ?? []) as TestExecutionSummaryRecord[];
  }

  const metrics = computeDashboardMetrics({
    projects,
    testCases,
    executions,
    bugs: (bugsRes.data ?? []) as BugSummaryRecord[],
    qualityReports: (reportsRes.data ?? []) as QualityReportSummaryRecord[],
    requirements: (requirementsRes.data ?? []) as { id: string }[],
  });

  return { projects, metrics, error: null };
}
