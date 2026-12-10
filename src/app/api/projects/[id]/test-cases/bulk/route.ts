import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient, getAuthenticatedUser } from "@/lib/supabase/server";
import {
  getOwnedProject,
  getRequirementsForGeneration,
} from "@/lib/supabase/test-cases";
import { bulkSaveTestCasesSchema } from "@/lib/validations/ai";
import {
  normalizeRequirementId,
  type CreateTestCaseInput,
} from "@/lib/validations/test-case";
import { isValidUuid } from "@/lib/validations/project";

interface RouteContext {
  params: Promise<{ id: string }>;
}

function buildInsertRow(projectId: string, testCase: CreateTestCaseInput) {
  return {
    project_id: projectId,
    requirement_id: normalizeRequirementId(testCase.requirement_id),
    title: testCase.title,
    description: testCase.description || null,
    preconditions: testCase.preconditions || null,
    steps: testCase.steps,
    expected_result: testCase.expected_result,
    priority: testCase.priority,
    category: testCase.category,
    source: "ai" as const,
  };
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

  const parsed = bulkSaveTestCasesSchema.safeParse(body);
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

  const requirementIds = [
    ...new Set(
      parsed.data.testCases
        .map((testCase) => normalizeRequirementId(testCase.requirement_id))
        .filter((value): value is string => Boolean(value))
    ),
  ];

  const requirementsResult = await getRequirementsForGeneration(
    id,
    requirementIds
  );
  if (requirementsResult.error) {
    return NextResponse.json(
      { error: requirementsResult.error },
      { status: 500 }
    );
  }
  if (requirementsResult.requirements.length !== requirementIds.length) {
    return NextResponse.json(
      { error: "One or more requirements do not belong to this project." },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("test_cases")
    .insert(parsed.data.testCases.map((testCase) => buildInsertRow(id, testCase)))
    .select("*, requirements(id, title)");

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ testCases: data ?? [] }, { status: 201 });
}
