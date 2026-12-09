import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { TestCaseDetailClient } from "@/components/test-cases/test-case-detail-client";
import { getTestCaseDetail } from "@/lib/supabase/test-cases";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { isValidUuid } from "@/lib/validations/project";

interface TestCaseDetailPageProps {
  params: Promise<{ id: string; testCaseId: string }>;
}

async function TestCaseDetailContent({ params }: TestCaseDetailPageProps) {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const { id, testCaseId } = await params;
  if (!isValidUuid(id) || !isValidUuid(testCaseId)) {
    notFound();
  }

  const { project, testCase, executions, requirements, error } =
    await getTestCaseDetail(user.id, id, testCaseId);

  if (error) {
    throw new Error(error);
  }

  if (!project || !testCase) {
    notFound();
  }

  return (
    <TestCaseDetailClient
      project={project}
      initialTestCase={testCase}
      executions={executions}
      requirements={requirements}
      currentUserId={user.id}
      currentUserEmail={user.email ?? "User"}
    />
  );
}

export default function TestCaseDetailPage({
  params,
}: TestCaseDetailPageProps) {
  return (
    <Suspense
      fallback={
        <div className="text-sm text-muted-foreground">
          Loading test case details...
        </div>
      }
    >
      <TestCaseDetailContent params={params} />
    </Suspense>
  );
}
