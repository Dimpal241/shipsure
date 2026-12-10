import { isSupabaseConfigured } from "./env";
import { createClient } from "./server";
import { getOwnedProject } from "./test-cases";
import type { ProjectRef } from "@/lib/test-cases/metrics";

const NOT_CONFIGURED =
  "Supabase environment variables are not configured.";

export interface QualityRequirement {
  id: string;
  title: string;
  description: string | null;
}

export interface QualityTestCase {
  id: string;
  title: string;
  requirement_id: string | null;
}

export interface QualityExecution {
  id: string;
  test_case_id: string;
  status: "passed" | "failed" | "blocked";
  executed_at: string;
}

export interface QualityBug {
  id: string;
  title: string;
  description: string | null;
  severity: "critical" | "high" | "medium" | "low";
  status: "open" | "in_progress" | "resolved" | "closed";
}

export interface QualityReportRecord {
  id: string;
  project_id: string;
  readiness_score: number;
  decision: "GO" | "NO_GO";
  summary: string | null;
  recommendations: string[];
  metrics_snapshot: unknown;
  created_at: string;
}

export interface ProjectQualitySnapshot {
  project: ProjectRef | null;
  requirements: QualityRequirement[];
  testCases: QualityTestCase[];
  executions: QualityExecution[];
  bugs: QualityBug[];
  reports: QualityReportRecord[];
  error: string | null;
}

const EMPTY_SNAPSHOT: ProjectQualitySnapshot = {
  project: null,
  requirements: [],
  testCases: [],
  executions: [],
  bugs: [],
  reports: [],
  error: null,
};

export async function getProjectQualitySnapshot(
  userId: string,
  projectId: string
): Promise<ProjectQualitySnapshot> {
  if (!isSupabaseConfigured()) {
    return { ...EMPTY_SNAPSHOT, error: NOT_CONFIGURED };
  }

  const owned = await getOwnedProject(userId, projectId);
  if (owned.error) {
    return { ...EMPTY_SNAPSHOT, error: owned.error };
  }
  if (!owned.project) {
    return EMPTY_SNAPSHOT;
  }

  const supabase = await createClient();

  const [requirementsRes, testCasesRes, bugsRes, reportsRes] =
    await Promise.all([
      supabase
        .from("requirements")
        .select("id, title, description")
        .eq("project_id", projectId)
        .order("created_at", { ascending: true }),
      supabase
        .from("test_cases")
        .select("id, title, requirement_id")
        .eq("project_id", projectId),
      supabase
        .from("bugs")
        .select("id, title, description, severity, status")
        .eq("project_id", projectId),
      supabase
        .from("quality_reports")
        .select(
          "id, project_id, readiness_score, decision, summary, recommendations, metrics_snapshot, created_at"
        )
        .eq("project_id", projectId)
        .order("created_at", { ascending: false })
        .limit(5),
    ]);

  const firstError =
    requirementsRes.error?.message ||
    testCasesRes.error?.message ||
    bugsRes.error?.message ||
    reportsRes.error?.message ||
    null;

  if (firstError) {
    return { ...EMPTY_SNAPSHOT, project: owned.project, error: firstError };
  }

  const testCases = (testCasesRes.data ?? []) as QualityTestCase[];
  let executions: QualityExecution[] = [];

  if (testCases.length > 0) {
    const { data, error } = await supabase
      .from("test_executions")
      .select("id, test_case_id, status, executed_at")
      .in(
        "test_case_id",
        testCases.map((testCase) => testCase.id)
      );

    if (error) {
      return {
        ...EMPTY_SNAPSHOT,
        project: owned.project,
        error: error.message,
      };
    }
    executions = (data ?? []) as QualityExecution[];
  }

  return {
    project: owned.project,
    requirements: (requirementsRes.data ?? []) as QualityRequirement[],
    testCases,
    executions,
    bugs: (bugsRes.data ?? []) as QualityBug[],
    reports: (reportsRes.data ?? []) as QualityReportRecord[],
    error: null,
  };
}

export async function getOwnedQualityReport(
  userId: string,
  projectId: string,
  reportId: string
): Promise<{
  project: ProjectRef | null;
  report: QualityReportRecord | null;
  error: string | null;
}> {
  if (!isSupabaseConfigured()) {
    return { project: null, report: null, error: NOT_CONFIGURED };
  }

  const owned = await getOwnedProject(userId, projectId);
  if (owned.error) {
    return { project: null, report: null, error: owned.error };
  }
  if (!owned.project) {
    return { project: null, report: null, error: null };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("quality_reports")
    .select(
      "id, project_id, readiness_score, decision, summary, recommendations, metrics_snapshot, created_at"
    )
    .eq("id", reportId)
    .eq("project_id", projectId)
    .maybeSingle();

  if (error) {
    return { project: owned.project, report: null, error: error.message };
  }

  return {
    project: owned.project,
    report: (data as QualityReportRecord | null) ?? null,
    error: null,
  };
}

export async function saveQualityReport(
  projectId: string,
  payload: {
    readiness_score: number;
    decision: "GO" | "NO_GO";
    summary: string;
    recommendations: string[];
    metrics_snapshot: unknown;
  }
): Promise<{ report: QualityReportRecord | null; error: string | null }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("quality_reports")
    .insert({
      project_id: projectId,
      readiness_score: payload.readiness_score,
      decision: payload.decision,
      summary: payload.summary,
      recommendations: payload.recommendations,
      metrics_snapshot: payload.metrics_snapshot,
    })
    .select(
      "id, project_id, readiness_score, decision, summary, recommendations, metrics_snapshot, created_at"
    )
    .single();

  if (error) {
    return { report: null, error: error.message };
  }

  return { report: data as QualityReportRecord, error: null };
}
