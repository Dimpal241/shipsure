"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FolderKanban,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import type { ProjectRecord } from "@/lib/dashboard/metrics";
import { DeleteProjectDialog } from "./delete-project-dialog";
import { ProjectFormDialog } from "./project-form-dialog";

interface ProjectsClientProps {
  initialProjects: ProjectRecord[];
  initialError: string | null;
}

export function ProjectsClient({
  initialProjects,
  initialError,
}: ProjectsClientProps) {
  const router = useRouter();
  const [projects, setProjects] = useState<ProjectRecord[]>(initialProjects);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectRecord | null>(
    null
  );
  const [deletingProject, setDeletingProject] = useState<ProjectRecord | null>(
    null
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  function handleCreated(project: ProjectRecord) {
    setProjects((prev) => [project, ...prev]);
    setShowCreateDialog(false);
    setStatusMessage(`Project "${project.name}" created.`);
    router.refresh();
  }

  function handleUpdated(updated: ProjectRecord) {
    setProjects((prev) =>
      prev.map((p) => (p.id === updated.id ? updated : p))
    );
    setEditingProject(null);
    setStatusMessage(`Project "${updated.name}" updated.`);
    router.refresh();
  }

  function handleDeleted(projectId: string) {
    const deleted = projects.find((p) => p.id === projectId);
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
    setDeletingProject(null);
    setStatusMessage(
      deleted ? `Project "${deleted.name}" deleted.` : "Project deleted."
    );
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Projects</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create and manage applications tracked in ShipSure.
          </p>
        </div>

        <Button onClick={() => setShowCreateDialog(true)}>
          <Plus className="h-4 w-4" />
          New Project
        </Button>
      </div>

      {initialError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Failed to load projects: {initialError}</span>
        </div>
      )}

      {statusMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-2.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-300"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{statusMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-xs underline underline-offset-2"
          >
            Dismiss
          </button>
        </div>
      )}

      {projects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-muted/30 p-12 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <FolderKanban className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-semibold">No projects yet</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            Create your first project to organize test cases, track bugs, and
            evaluate release readiness.
          </p>
          <Button
            className="mt-5"
            onClick={() => setShowCreateDialog(true)}
          >
            <Plus className="h-4 w-4" />
            Create First Project
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <div
              key={project.id}
              className="flex flex-col justify-between rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xs"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <Link
                    href={`/projects/${project.id}`}
                    className="text-base font-semibold hover:text-primary hover:underline"
                  >
                    {project.name}
                  </Link>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      project.status === "active"
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {project.status}
                  </span>
                </div>

                <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                  {project.description || "No description provided."}
                </p>

                {project.app_url && (
                  <a
                    href={project.app_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center gap-1 text-xs text-primary hover:underline"
                  >
                    <span className="truncate max-w-[220px]">
                      {project.app_url}
                    </span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                )}
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-border/60 pt-3">
                <Link
                  href={`/projects/${project.id}`}
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  View Details
                </Link>

                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setEditingProject(project)}
                    aria-label={`Edit ${project.name}`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setDeletingProject(project)}
                    aria-label={`Delete ${project.name}`}
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreateDialog && (
        <ProjectFormDialog
          mode="create"
          onClose={() => setShowCreateDialog(false)}
          onSuccess={handleCreated}
        />
      )}

      {editingProject && (
        <ProjectFormDialog
          mode="edit"
          initialProject={editingProject}
          onClose={() => setEditingProject(null)}
          onSuccess={handleUpdated}
        />
      )}

      {deletingProject && (
        <DeleteProjectDialog
          project={deletingProject}
          onClose={() => setDeletingProject(null)}
          onDeleted={handleDeleted}
        />
      )}
    </div>
  );
}
