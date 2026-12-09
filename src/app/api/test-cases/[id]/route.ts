import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import {
  countTestCaseExecutions,
  getOwnedTestCase,
  requirementBelongsToProject,
} from "@/lib/supabase/test-cases";
import { createClient, getAuthenticatedUser } from "@/lib/supabase/server";
import {
  normalizeRequirementId,
  updateTestCaseSchema,
} from "@/lib/validations/test-case";
import { isValidUuid } from "@/lib/validations/project";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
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
      { error: "Invalid test case ID format." },
      { status: 400 }
    );
  }

  const owned = await getOwnedTestCase(user.id, id);
  if (owned.error) {
    return NextResponse.json({ error: owned.error }, { status: 500 });
  }

  if (!owned.testCase) {
    return NextResponse.json({ error: "Test case not found." }, { status: 404 });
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

  const parsed = updateTestCaseSchema.safeParse(body);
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

  const updates: Record<string, unknown> = {};
  if (parsed.data.title !== undefined) updates.title = parsed.data.title;
  if (parsed.data.description !== undefined) {
    updates.description = parsed.data.description || null;
  }
  if (parsed.data.preconditions !== undefined) {
    updates.preconditions = parsed.data.preconditions || null;
  }
  if (parsed.data.steps !== undefined) updates.steps = parsed.data.steps;
  if (parsed.data.expected_result !== undefined) {
    updates.expected_result = parsed.data.expected_result;
  }
  if (parsed.data.priority !== undefined) updates.priority = parsed.data.priority;
  if (parsed.data.category !== undefined) updates.category = parsed.data.category;

  if (parsed.data.requirement_id !== undefined) {
    const requirementId = normalizeRequirementId(parsed.data.requirement_id);
    if (requirementId) {
      const requirement = await requirementBelongsToProject(
        owned.testCase.project_id,
        requirementId
      );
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
    updates.requirement_id = requirementId;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("test_cases")
    .update(updates)
    .eq("id", id)
    .select("*, requirements(id, title)")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json({ error: "Test case not found." }, { status: 404 });
  }

  return NextResponse.json({ testCase: data });
}

export async function DELETE(_request: Request, context: RouteContext) {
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
      { error: "Invalid test case ID format." },
      { status: 400 }
    );
  }

  const owned = await getOwnedTestCase(user.id, id);
  if (owned.error) {
    return NextResponse.json({ error: owned.error }, { status: 500 });
  }

  if (!owned.testCase) {
    return NextResponse.json({ error: "Test case not found." }, { status: 404 });
  }

  const executions = await countTestCaseExecutions(id);
  if (executions.error) {
    return NextResponse.json({ error: executions.error }, { status: 500 });
  }

  if (executions.count > 0) {
    return NextResponse.json(
      {
        error: `This test case has ${executions.count} execution record${
          executions.count === 1 ? "" : "s"
        }. Execution history is append-only, so test cases with execution history cannot be deleted.`,
      },
      { status: 409 }
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("test_cases")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json({ error: "Test case not found." }, { status: 404 });
  }

  return NextResponse.json({ deleted: true, id: data.id });
}
