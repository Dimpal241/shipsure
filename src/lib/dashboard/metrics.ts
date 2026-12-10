import {
  computeRequirementCoverage,
  countBugSeverities,
  type BugSeverityCounts,
  type RequirementRef,
} from "../analytics/coverage.ts";

export interface ProjectRecord {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  app_url: string | null;
  status: "active" | "archived";
  created_at: string;
  updated_at: string;
}

export interface TestCaseSummaryRecord {
  id: string;
  project_id: string;
  title: string;
  requirement_id?: string | null;
  created_at: string;
}

export interface TestExecutionSummaryRecord {
  id: string;
  test_case_id: string;
  status: "passed" | "failed" | "blocked";
  executed_at: string;
}

export interface BugSummaryRecord {
  id: string;
  project_id: string;
  title: string;
  severity: "critical" | "high" | "medium" | "low";
  status: "open" | "in_progress" | "resolved" | "closed";
  created_at: string;
}

export interface QualityReportSummaryRecord {
  id: string;
  project_id: string;
  readiness_score: number;
  decision: "GO" | "NO_GO";
  created_at: string;
}

export interface ActivityItem {
  id: string;
  type: "project" | "test_case" | "execution" | "bug" | "quality_report";
  title: string;
  detail: string;
  timestamp: string;
}

export interface DashboardMetrics {
  totalProjects: number;
  activeProjects: number;
  totalTestCases: number;
  passedExecutions: number;
  failedExecutions: number;
  blockedExecutions: number;
  totalExecutions: number;
  openBugs: number;
  totalRequirements: number;
  coveredRequirements: number;
  requirementCoveragePercent: number | null;
  bugSeverityCounts: BugSeverityCounts;
  averageReadinessScore: number | null;
  goReportsCount: number;
  noGoReportsCount: number;
  totalReportsCount: number;
  recentActivity: ActivityItem[];
}

export function computeDashboardMetrics(input: {
  projects: ProjectRecord[];
  testCases: TestCaseSummaryRecord[];
  executions: TestExecutionSummaryRecord[];
  bugs: BugSummaryRecord[];
  qualityReports: QualityReportSummaryRecord[];
  requirements?: RequirementRef[];
}): DashboardMetrics {
  const { projects, testCases, executions, bugs, qualityReports } = input;
  const coverage = computeRequirementCoverage(
    input.requirements ?? [],
    testCases
  );
  const bugSeverityCounts = countBugSeverities(bugs);

  const activeProjects = projects.filter((p) => p.status === "active").length;
  const passedExecutions = executions.filter(
    (e) => e.status === "passed"
  ).length;
  const failedExecutions = executions.filter(
    (e) => e.status === "failed"
  ).length;
  const blockedExecutions = executions.filter(
    (e) => e.status === "blocked"
  ).length;
  const openBugs = bugs.filter(
    (b) => b.status === "open" || b.status === "in_progress"
  ).length;

  const goReportsCount = qualityReports.filter(
    (r) => r.decision === "GO"
  ).length;
  const noGoReportsCount = qualityReports.filter(
    (r) => r.decision === "NO_GO"
  ).length;
  const averageReadinessScore =
    qualityReports.length > 0
      ? Math.round(
          qualityReports.reduce((sum, r) => sum + r.readiness_score, 0) /
            qualityReports.length
        )
      : null;

  const projectNames = new Map(projects.map((p) => [p.id, p.name]));

  const activities: ActivityItem[] = [
    ...projects.map((p) => ({
      id: `project-${p.id}`,
      type: "project" as const,
      title: `Project: ${p.name}`,
      detail: `Status: ${p.status}`,
      timestamp: p.updated_at || p.created_at,
    })),
    ...testCases.map((tc) => ({
      id: `tc-${tc.id}`,
      type: "test_case" as const,
      title: `Test Case: ${tc.title}`,
      detail: projectNames.get(tc.project_id) ?? "Project",
      timestamp: tc.created_at,
    })),
    ...executions.map((ex) => ({
      id: `exec-${ex.id}`,
      type: "execution" as const,
      title: `Test Execution (${ex.status.toUpperCase()})`,
      detail: "Recorded execution result",
      timestamp: ex.executed_at,
    })),
    ...bugs.map((bug) => ({
      id: `bug-${bug.id}`,
      type: "bug" as const,
      title: `Bug: ${bug.title}`,
      detail: `${bug.severity} · ${bug.status.replace("_", " ")}`,
      timestamp: bug.created_at,
    })),
    ...qualityReports.map((qr) => ({
      id: `qr-${qr.id}`,
      type: "quality_report" as const,
      title: `Readiness Report: ${qr.decision} (${qr.readiness_score}/100)`,
      detail: projectNames.get(qr.project_id) ?? "Project",
      timestamp: qr.created_at,
    })),
  ]
    .sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    )
    .slice(0, 8);

  return {
    totalProjects: projects.length,
    activeProjects,
    totalTestCases: testCases.length,
    passedExecutions,
    failedExecutions,
    blockedExecutions,
    totalExecutions: executions.length,
    openBugs,
    totalRequirements: coverage.totalRequirements,
    coveredRequirements: coverage.coveredRequirements,
    requirementCoveragePercent: coverage.coveragePercent,
    bugSeverityCounts,
    averageReadinessScore,
    goReportsCount,
    noGoReportsCount,
    totalReportsCount: qualityReports.length,
    recentActivity: activities,
  };
}
