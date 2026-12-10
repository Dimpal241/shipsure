import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { ReleaseReadinessClient } from "@/components/readiness/release-readiness-client";
import { computeReleaseReadiness } from "@/lib/readiness/engine";
import { getProjectQualitySnapshot } from "@/lib/supabase/quality";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { isValidUuid } from "@/lib/validations/project";

interface ReadinessPageProps {
  params: Promise<{ id: string }>;
}

async function ReadinessContent({ params }: ReadinessPageProps) {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const { id } = await params;
  if (!isValidUuid(id)) {
    notFound();
  }

  const snapshot = await getProjectQualitySnapshot(user.id, id);
  if (snapshot.error) {
    throw new Error(snapshot.error);
  }
  if (!snapshot.project) {
    notFound();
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

  return (
    <ReleaseReadinessClient
      project={snapshot.project}
      readiness={readiness}
      initialReports={snapshot.reports}
    />
  );
}

export default function ReadinessPage({ params }: ReadinessPageProps) {
  return (
    <Suspense
      fallback={
        <div className="text-sm text-muted-foreground">
          Loading release readiness...
        </div>
      }
    >
      <ReadinessContent params={params} />
    </Suspense>
  );
}
