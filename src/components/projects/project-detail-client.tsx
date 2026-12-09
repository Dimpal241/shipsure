"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bug,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Pencil,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import type { ProjectRecord } from "@/lib/dashboard/metrics";
import type { ProjectStats } from "@/lib/supabase/projects";
import { DeleteProjectDialog } from "./delete-project-dialog";
import { ProjectFormDialog } from "./project-form-dialog";

interface ProjectDetailClientProps {
  initialProject: ProjectRecord;
  stats: ProjectStats;
}

export function ProjectDetailClient({
  initialProject,
  stats,
}: ProjectDetailClientProps) {
  const router = useRouter();
  const [project, setProject] = useState<ProjectRecord>(initialProject);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  function handleUpdated(updated: ProjectRecord) {
    setProject(updated);
    setShowEditDialog(false);
    setStatusMessage("Project details updated.");
    router.refresh();
  }

  function handleDeleted() {
    router.push("/projects");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          href="/projects"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Projects
        </Link>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="flex items-center justify-between rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-300"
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

      <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-6 text-card-foreground shadow-xs sm:flex-row sm:items-start">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight">
              {project.name}
            </h1>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                project.status === "active"
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {project.status}
            </span>
          </div>

          <p className="max-w-2xl text-sm text-muted-foreground">
            {project.description || "No description provided."}
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-muted-foreground">
            {project.app_url && (
              <a
                href={project.app_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
              >
                {project.app_url}
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
            <span>
              Created {new Date(project.created_at).toLocaleDateString()}
            </span>
            <span>
              Updated {new Date(project.updated_at).toLocaleDateString()}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowEditDialog(true)}
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => setShowDeleteDialog(true)}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </Button>
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">
              Test Cases
            </span>
            <ClipboardCheck className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 text-2xl font-bold">{stats.testCasesCount}</p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">
              Passed / Failed Runs
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold">
            <span className="text-emerald-600">
              {stats.passedExecutionsCount}
            </span>{" "}
            /{" "}
            <span className="text-destructive">
              {stats.failedExecutionsCount}
            </span>
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">
              Open Bugs
            </span>
            <Bug className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-bold">{stats.openBugsCount}</p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">
              Latest Readiness
            </span>
            <ShieldCheck className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 text-2xl font-bold">
            {stats.latestReadinessScore !== null
              ? `${stats.latestReadinessScore}/100`
              : "N/A"}
          </p>
          {stats.latestDecision && (
            <p className="mt-0.5 text-xs text-muted-foreground">
              Decision: {stats.latestDecision}
            </p>
          )}
        </div>
      </section>

      <div className="rounded-xl border border-dashed border-border bg-muted/30 p-6 text-center">
        <p className="text-sm font-medium">
          Test Case Management, Execution, Bug Tracking &amp; AI Quality
          Analysis
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          These workspace modules will be enabled in Stages 4–6.
        </p>
        <Link
          href="/dashboard"
          className={`${buttonVariants({ variant: "outline", size: "sm" })} mt-4`}
        >
          Return to Dashboard
        </Link>
      </div>

      {showEditDialog && (
        <ProjectFormDialog
          mode="edit"
          initialProject={project}
          onClose={() => setShowEditDialog(false)}
          onSuccess={handleUpdated}
        />
      )}

      {showDeleteDialog && (
        <DeleteProjectDialog
          project={project}
          onClose={() => setShowDeleteDialog(false)}
          onDeleted={handleDeleted}
        />
      )}
    </div>
  );
}
