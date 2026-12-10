import { isSupabaseConfigured } from "./env";
import { createClient } from "./server";

const NOT_CONFIGURED =
  "Supabase environment variables are not configured.";

export interface BugRecord {
  id: string;
  project_id: string;
  test_case_id: string | null;
  title: string;
  description: string | null;
  severity: "critical" | "high" | "medium" | "low";
  status: "open" | "in_progress" | "resolved" | "closed";
  created_at: string;
  updated_at: string;
  test_cases?: { id: string; title: string } | null;
}

export async function getOwnedBug(
  userId: string,
  bugId: string
): Promise<{ bug: BugRecord | null; error: string | null }> {
  if (!isSupabaseConfigured()) {
    return { bug: null, error: NOT_CONFIGURED };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bugs")
    .select("*, test_cases(id, title)")
    .eq("id", bugId)
    .maybeSingle();

  if (error) {
    return { bug: null, error: error.message };
  }

  if (!data) {
    return { bug: null, error: null };
  }

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("id")
    .eq("id", (data as BugRecord).project_id)
    .eq("user_id", userId)
    .maybeSingle();

  if (projectError) {
    return { bug: null, error: projectError.message };
  }

  if (!project) {
    return { bug: null, error: null };
  }

  return { bug: data as BugRecord, error: null };
}

export async function listProjectBugs(
  projectId: string
): Promise<{ bugs: BugRecord[]; error: string | null }> {
  if (!isSupabaseConfigured()) {
    return { bugs: [], error: NOT_CONFIGURED };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bugs")
    .select("*, test_cases(id, title)")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });

  if (error) {
    return { bugs: [], error: error.message };
  }

  return { bugs: (data ?? []) as BugRecord[], error: null };
}

export interface TestCaseOption {
  id: string;
  title: string;
}

export async function listProjectTestCaseOptions(
  projectId: string
): Promise<{ testCases: TestCaseOption[]; error: string | null }> {
  if (!isSupabaseConfigured()) {
    return { testCases: [], error: NOT_CONFIGURED };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("test_cases")
    .select("id, title")
    .eq("project_id", projectId)
    .order("title", { ascending: true });

  if (error) {
    return { testCases: [], error: error.message };
  }

  return { testCases: (data ?? []) as TestCaseOption[], error: null };
}

export async function testCaseBelongsToProject(
  projectId: string,
  testCaseId: string
): Promise<{ valid: boolean; error: string | null }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("test_cases")
    .select("id")
    .eq("id", testCaseId)
    .eq("project_id", projectId)
    .maybeSingle();

  if (error) {
    return { valid: false, error: error.message };
  }

  return { valid: Boolean(data), error: null };
}
