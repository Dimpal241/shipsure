import { NextResponse } from "next/server";
import {
  computeReleaseReadiness,
  toReadinessSnapshot,
} from "@/lib/readiness/engine";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import {
  getProjectQualitySnapshot,
  saveQualityReport,
} from "@/lib/supabase/quality";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { isValidUuid } from "@/lib/validations/project";

interface RouteContext {
  params: Promise<{ id: string }>;
}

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

  const saved = await saveQualityReport(id, {
    readiness_score: readiness.score,
    decision: readiness.decision,
    summary: readiness.summary,
    recommendations: readiness.recommendations,
    metrics_snapshot: toReadinessSnapshot(readiness),
  });

  if (saved.error) {
    return NextResponse.json({ error: saved.error }, { status: 500 });
  }

  return NextResponse.json(
    { report: saved.report, readiness },
    { status: 201 }
  );
}
