import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import {
  getOwnedProject,
  listProjectTestCases,
  requirementBelongsToProject,
} from "@/lib/supabase/test-cases";
import { createClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { computeTestCaseMetrics } from "@/lib/test-cases/metrics";
import {
  createTestCaseSchema,
  normalizeRequirementId,
} from "@/lib/validations/test-case";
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

  const result = await listProjectTestCases(user.id, id);
  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: 500 });
  }

  return NextResponse.json({
    testCases: result.testCases,
    metrics: computeTestCaseMetrics(result.testCases, result.executions),
  });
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

  const parsed = createTestCaseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed.",
        issues: parsed.error.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      },
      { status: 400 }
    );
  }

  const requirementId = normalizeRequirementId(parsed.data.requirement_id);
  if (requirementId) {
    const requirement = await requirementBelongsToProject(id, requirementId);
    if (requirement.error) {
      return NextResponse.json(
        { error: requirement.error },
        { status: 500 }
      );
    }
    if (!requirement.valid) {
      return NextResponse.json(
        { error: "Requirement does not belong to this project." },
        { status: 400 }
      );
    }
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("test_cases")
    .insert({
      project_id: id,
      requirement_id: requirementId,
      title: parsed.data.title,
      description: parsed.data.description || null,
      preconditions: parsed.data.preconditions || null,
      steps: parsed.data.steps,
      expected_result: parsed.data.expected_result,
      priority: parsed.data.priority,
      category: parsed.data.category,
      source: "manual",
    })
    .select("*, requirements(id, title)")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ testCase: data }, { status: 201 });
}
