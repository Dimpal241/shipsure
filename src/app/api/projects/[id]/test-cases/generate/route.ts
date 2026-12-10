import { NextResponse } from "next/server";
import { generateTestCases } from "@/lib/ai/gemini";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import {
  getOwnedProject,
  getRequirementsForGeneration,
} from "@/lib/supabase/test-cases";
import { generateTestCasesRequestSchema } from "@/lib/validations/ai";
import { isValidUuid } from "@/lib/validations/project";

interface RouteContext {
  params: Promise<{ id: string }>;
}

const ERROR_STATUS: Record<string, number> = {
  not_configured: 503,
  rate_limited: 429,
  invalid_response: 502,
  api_error: 502,
};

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

  const parsed = generateTestCasesRequestSchema.safeParse(body);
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

  const requirementIds = [...new Set(parsed.data.requirementIds)];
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
      { error: "One or more selected requirements do not belong to this project." },
      { status: 400 }
    );
  }

  const hasContext =
    Boolean(parsed.data.context) ||
    Boolean(owned.project.description?.trim()) ||
    requirementsResult.requirements.length > 0;

  if (!hasContext) {
    return NextResponse.json(
      {
        error:
          "Provide a project description, additional context, or select at least one requirement before generating test cases.",
      },
      { status: 400 }
    );
  }

  const result = await generateTestCases({
    projectName: owned.project.name,
    projectDescription: owned.project.description ?? null,
    context: parsed.data.context,
    instructions: parsed.data.instructions,
    requirements: requirementsResult.requirements,
    count: parsed.data.count,
  });

  if (result.error) {
    return NextResponse.json(
      { error: result.error.message, code: result.error.code },
      { status: ERROR_STATUS[result.error.code] ?? 502 }
    );
  }

  // Drafts are returned for review and are never saved automatically.
  return NextResponse.json({
    testCases: result.drafts,
    assumptions: result.assumptions,
  });
}
