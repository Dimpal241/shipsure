import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { RequirementsClient } from "@/components/requirements/requirements-client";
import { listProjectRequirements } from "@/lib/supabase/requirements";
import { getUserProjectById } from "@/lib/supabase/projects";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { isValidUuid } from "@/lib/validations/project";

interface RequirementsPageProps {
  params: Promise<{ id: string }>;
}

async function RequirementsContent({ params }: RequirementsPageProps) {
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

  const { requirements, error } = await listProjectRequirements(id);
  if (error) {
    throw new Error(error);
  }

  return (
    <RequirementsClient project={project} initialRequirements={requirements} />
  );
}

export default function RequirementsPage({ params }: RequirementsPageProps) {
  return (
    <Suspense
      fallback={
        <div className="text-sm text-muted-foreground">
          Loading requirements...
        </div>
      }
    >
      <RequirementsContent params={params} />
    </Suspense>
  );
}
