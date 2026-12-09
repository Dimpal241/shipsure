import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { ProjectDetailClient } from "@/components/projects/project-detail-client";
import { getUserProjectById } from "@/lib/supabase/projects";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { isValidUuid } from "@/lib/validations/project";

interface ProjectDetailPageProps {
  params: Promise<{ id: string }>;
}

async function ProjectDetailContent({ params }: ProjectDetailPageProps) {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const { id } = await params;
  if (!isValidUuid(id)) {
    notFound();
  }

  const { project, stats, error } = await getUserProjectById(user.id, id);
  if (error) {
    throw new Error(error);
  }
  if (!project) {
    notFound();
  }

  return <ProjectDetailClient initialProject={project} stats={stats} />;
}

export default function ProjectDetailPage({ params }: ProjectDetailPageProps) {
  return (
    <Suspense
      fallback={
        <div className="text-sm text-muted-foreground">
          Loading project details...
        </div>
      }
    >
      <ProjectDetailContent params={params} />
    </Suspense>
  );
}
