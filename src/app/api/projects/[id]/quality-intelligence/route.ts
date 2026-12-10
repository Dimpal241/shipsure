import { NextResponse } from "next/server";
import {
  buildQualityAnalysisInput,
  generateQualityAnalysis,
} from "@/lib/ai/quality-intelligence";
import { computeReleaseReadiness } from "@/lib/readiness/engine";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getProjectQualitySnapshot } from "@/lib/supabase/quality";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { isValidUuid } from "@/lib/validations/project";

export const maxDuration = 60;

interface RouteContext {
  params: Promise<{ id: string }>;
}

const ERROR_STATUS: Record<string, number> = {
  not_configured: 503,
  rate_limited: 429,
  invalid_response: 502,
  api_error: 502,
};

export async function POST(_request: Request, context: RouteContext) {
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

  const snapshot = await getProjectQualitySnapshot(user.id, id);
  if (snapshot.error) {
    return NextResponse.json({ error: snapshot.error }, { status: 500 });
  }
  if (!snapshot.project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  if (
    snapshot.requirements.length === 0 &&
    snapshot.testCases.length === 0 &&
    snapshot.bugs.length === 0
  ) {
    return NextResponse.json(
      {
        error:
          "Add requirements, test cases, or bugs before running AI quality analysis.",
      },
      { status: 400 }
    );
  }

  const readiness = computeReleaseReadiness({
    projectName: snapshot.project.name,
    requirements: snapshot.requirements.map((r) => ({ id: r.id })),
    testCases: snapshot.testCases.map((tc) => ({
      id: tc.id,
      requirement_id: tc.requirement_id,
    })),
    executions: snapshot.executions.map((execution) => ({
      id: execution.id,
      test_case_id: execution.test_case_id,
      status: execution.status,
      executed_at: execution.executed_at,
    })),
    bugs: snapshot.bugs.map((bug) => ({
      id: bug.id,
      title: bug.title,
      severity: bug.severity,
      status: bug.status,
    })),
  });

  const result = await generateQualityAnalysis(
    buildQualityAnalysisInput(snapshot, readiness)
  );

  if (result.error) {
    return NextResponse.json(
      { error: result.error.message, code: result.error.code },
      { status: ERROR_STATUS[result.error.code] ?? 502 }
    );
  }

  return NextResponse.json({
    analysis: result.analysis,
    readiness: {
      decision: readiness.decision,
      score: readiness.score,
      threshold: readiness.threshold,
    },
  });
}
