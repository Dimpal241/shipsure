import { isSupabaseConfigured } from "./env";
import { createClient } from "./server";

const NOT_CONFIGURED =
  "Supabase environment variables are not configured.";

export interface RequirementRecord {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  priority: "low" | "medium" | "high";
  created_at: string;
  updated_at: string;
}

export interface RequirementWithCoverage extends RequirementRecord {
  test_case_count: number;
}

export async function getOwnedRequirement(
  userId: string,
  requirementId: string
): Promise<{ requirement: RequirementRecord | null; error: string | null }> {
  if (!isSupabaseConfigured()) {
    return { requirement: null, error: NOT_CONFIGURED };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("requirements")
    .select("*")
    .eq("id", requirementId)
    .maybeSingle();

  if (error) {
    return { requirement: null, error: error.message };
  }

  if (!data) {
    return { requirement: null, error: null };
  }

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("id")
    .eq("id", (data as RequirementRecord).project_id)
    .eq("user_id", userId)
    .maybeSingle();

  if (projectError) {
    return { requirement: null, error: projectError.message };
  }

  if (!project) {
    return { requirement: null, error: null };
  }

  return { requirement: data as RequirementRecord, error: null };
}

export async function listProjectRequirements(
  projectId: string
): Promise<{ requirements: RequirementWithCoverage[]; error: string | null }> {
  if (!isSupabaseConfigured()) {
    return { requirements: [], error: NOT_CONFIGURED };
  }

  const supabase = await createClient();
  const [requirementsRes, testCasesRes] = await Promise.all([
    supabase
      .from("requirements")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false }),
    supabase
      .from("test_cases")
      .select("id, requirement_id")
      .eq("project_id", projectId),
  ]);

  const error = requirementsRes.error?.message || testCasesRes.error?.message;
  if (error) {
    return { requirements: [], error };
  }

  const counts = new Map<string, number>();
  for (const testCase of testCasesRes.data ?? []) {
    if (testCase.requirement_id) {
      counts.set(
        testCase.requirement_id,
        (counts.get(testCase.requirement_id) ?? 0) + 1
      );
    }
  }

  return {
    requirements: ((requirementsRes.data ?? []) as RequirementRecord[]).map(
      (requirement) => ({
        ...requirement,
        test_case_count: counts.get(requirement.id) ?? 0,
      })
    ),
    error: null,
  };
}

export async function countRequirementTestCases(
  requirementId: string
): Promise<{ count: number; error: string | null }> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("test_cases")
    .select("id", { count: "exact", head: true })
    .eq("requirement_id", requirementId);

  if (error) {
    return { count: 0, error: error.message };
  }

  return { count: count ?? 0, error: null };
}
