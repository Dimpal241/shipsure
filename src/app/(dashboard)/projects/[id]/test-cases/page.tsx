import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { TestCasesClient } from "@/components/test-cases/test-cases-client";
import { getProjectTestCaseWorkspace } from "@/lib/supabase/test-cases";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { isValidUuid } from "@/lib/validations/project";

interface TestCasesPageProps {
  params: Promise<{ id: string }>;
}

async function TestCasesContent({ params }: TestCasesPageProps) {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const { id } = await params;
  if (!isValidUuid(id)) {
    notFound();
  }

  const { project, requirements, testCases, metrics, error } =
    await getProjectTestCaseWorkspace(user.id, id);

  if (error) {
    throw new Error(error);
  }

  if (!project) {
    notFound();
  }

  return (
    <TestCasesClient
      project={project}
      requirements={requirements}
      initialTestCases={testCases}
      initialMetrics={metrics}
    />
  );
}

export default function TestCasesPage({ params }: TestCasesPageProps) {
  return (
    <Suspense
      fallback={
        <div className="text-sm text-muted-foreground">Loading test cases...</div>
      }
    >
      <TestCasesContent params={params} />
    </Suspense>
  );
}
