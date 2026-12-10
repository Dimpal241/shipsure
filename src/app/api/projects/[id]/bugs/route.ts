import { NextResponse } from "next/server";
import { getOwnedProject } from "@/lib/supabase/test-cases";
import {
  listProjectBugs,
  testCaseBelongsToProject,
} from "@/lib/supabase/bugs";
import { createClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import {
  createBugSchema,
  normalizeBugTestCaseId,
} from "@/lib/validations/bug";
import { isValidUuid } from "@/lib/validations/project";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json(
      { error: "Invalid project ID format." },
      { status: 400 }
    );
  }

  const owned = await getOwnedProject(user.id, id);
  if (owned.error) {
    return NextResponse.json({ error: owned.error }, { status: 500 });
  }
  if (!owned.project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  const result = await listProjectBugs(id);
  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: 500 });
  }

  return NextResponse.json({ bugs: result.bugs });
}

export async function POST(request: Request, context: RouteContext) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json(
      { error: "Invalid project ID format." },
      { status: 400 }
    );
  }

  const owned = await getOwnedProject(user.id, id);
  if (owned.error) {
    return NextResponse.json({ error: owned.error }, { status: 500 });
  }
  if (!owned.project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = createBugSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed.",
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 }
    );
  }

  const testCaseId = normalizeBugTestCaseId(parsed.data.test_case_id);
  if (testCaseId) {
    const linked = await testCaseBelongsToProject(id, testCaseId);
    if (linked.error) {
      return NextResponse.json({ error: linked.error }, { status: 500 });
    }
    if (!linked.valid) {
      return NextResponse.json(
        { error: "Linked test case does not belong to this project." },
        { status: 400 }
      );
    }
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bugs")
    .insert({
      project_id: id,
      test_case_id: testCaseId,
      title: parsed.data.title,
      description: parsed.data.description || null,
      severity: parsed.data.severity,
      status: parsed.data.status,
    })
    .select("*, test_cases(id, title)")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ bug: data }, { status: 201 });
}
