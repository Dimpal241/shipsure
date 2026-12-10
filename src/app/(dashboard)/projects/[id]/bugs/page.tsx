import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { BugsClient } from "@/components/bugs/bugs-client";
import {
  listProjectBugs,
  listProjectTestCaseOptions,
} from "@/lib/supabase/bugs";
import { getUserProjectById } from "@/lib/supabase/projects";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { isValidUuid } from "@/lib/validations/project";

interface BugsPageProps {
  params: Promise<{ id: string }>;
}

async function BugsContent({ params }: BugsPageProps) {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const { id } = await params;
  if (!isValidUuid(id)) {
    notFound();
  }

  const { project, error: projectError } = await getUserProjectById(user.id, id);
  if (projectError) {
    throw new Error(projectError);
  }

  if (!project) {
    notFound();
  }

  const [{ bugs, error: bugsError }, { testCases, error: testCasesError }] =
    await Promise.all([listProjectBugs(id), listProjectTestCaseOptions(id)]);

  if (bugsError || testCasesError) {
    throw new Error(bugsError ?? testCasesError ?? "Failed to load bugs.");
  }

  return (
    <BugsClient project={project} initialBugs={bugs} testCases={testCases} />
  );
}

export default function BugsPage({ params }: BugsPageProps) {
  return (
    <Suspense
      fallback={
        <div className="text-sm text-muted-foreground">Loading bugs...</div>
      }
    >
      <BugsContent params={params} />
    </Suspense>
  );
}
