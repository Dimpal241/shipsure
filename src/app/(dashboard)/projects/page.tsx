import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ProjectsClient } from "@/components/projects/projects-client";
import { listUserProjects } from "@/lib/supabase/projects";
import { getAuthenticatedUser } from "@/lib/supabase/server";

async function ProjectsListContent() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const { projects, error } = await listUserProjects(user.id);

  return <ProjectsClient initialProjects={projects} initialError={error} />;
}

export default function ProjectsPage() {
  return (
    <Suspense
      fallback={
        <div className="text-sm text-muted-foreground">Loading projects...</div>
      }
    >
      <ProjectsListContent />
    </Suspense>
  );
}
