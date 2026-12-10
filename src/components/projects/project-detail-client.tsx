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
  ListChecks,
  Pencil,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  BugSeverityChart,
  CoverageDonut,
  ExecutionOutcomeChart,
} from "@/components/analytics/coverage-charts";
import { formatDateUtc } from "@/lib/date-format";
import type { TestCaseMetrics } from "@/lib/test-cases/metrics";
import type { ProjectRecord } from "@/lib/dashboard/metrics";
import type { ProjectStats } from "@/lib/supabase/projects";
import { DeleteProjectDialog } from "./delete-project-dialog";
import { ProjectFormDialog } from "./project-form-dialog";

interface ProjectDetailClientProps {
  initialProject: ProjectRecord;
  stats: ProjectStats;
  testCaseMetrics: TestCaseMetrics;
}

export function ProjectDetailClient({
  initialProject,
  stats,
  testCaseMetrics,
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
            <span>Created {formatDateUtc(project.created_at)}</span>
            <span>Updated {formatDateUtc(project.updated_at)}</span>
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
              Execution Records (Historical)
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
          <p className="mt-0.5 text-xs text-muted-foreground">
            Passed / failed across all runs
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

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link
          href={`/projects/${project.id}/requirements`}
          className="group rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xs transition-colors hover:border-primary/50"
        >
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <ListChecks className="h-4 w-4 text-primary" />
              Requirements
            </h2>
            <ArrowLeft className="h-4 w-4 rotate-180 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
          </div>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Create and manage the behaviors this project must satisfy, then
            generate test cases from selected requirements.
          </p>
        </Link>

        <Link
          href={`/projects/${project.id}/bugs`}
          className="group rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xs transition-colors hover:border-primary/50"
        >
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <Bug className="h-4 w-4 text-primary" />
              Bug Tracking
            </h2>
            <ArrowLeft className="h-4 w-4 rotate-180 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
          </div>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Log defects with severity, status, and reproduction steps, and link
            them to the test cases that surfaced them.
          </p>
        </Link>

        <Link
          href={`/projects/${project.id}/readiness`}
          className="group rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xs transition-colors hover:border-primary/50"
        >
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <ShieldCheck className="h-4 w-4 text-primary" />
              Release Readiness
            </h2>
            <ArrowLeft className="h-4 w-4 rotate-180 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
          </div>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Evaluate GO / NO-GO from coverage, executions, and bugs, run AI
            quality analysis, and save downloadable readiness reports.
          </p>
        </Link>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xs">
          <h2 className="text-sm font-semibold">Requirement Coverage</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {stats.requirementsCovered} of {stats.requirementsCount} requirements
            covered by test cases
          </p>
          <CoverageDonut
            coverage={{
              totalRequirements: stats.requirementsCount,
              coveredRequirements: stats.requirementsCovered,
              uncoveredRequirements:
                stats.requirementsCount - stats.requirementsCovered,
              coveragePercent: stats.requirementCoveragePercent,
            }}
          />
        </div>

        <div className="rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xs">
          <h2 className="text-sm font-semibold">Execution Outcomes</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {stats.passedExecutionsCount} passed · {stats.failedExecutionsCount}{" "}
            failed · {stats.blockedExecutionsCount} blocked
          </p>
          <ExecutionOutcomeChart
            passed={stats.passedExecutionsCount}
            failed={stats.failedExecutionsCount}
            blocked={stats.blockedExecutionsCount}
          />
        </div>

        <div className="rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xs">
          <h2 className="text-sm font-semibold">Bug Severity Distribution</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {stats.openBugsCount} open or in progress
          </p>
          <BugSeverityChart counts={stats.bugSeverityCounts} />
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-xs">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold">Test Case Status</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Current status uses the latest execution per test case.
              Historical execution records are tracked separately.
            </p>
          </div>
          <Link
            href={`/projects/${project.id}/test-cases`}
            className={buttonVariants({ variant: "default", size: "sm" })}
          >
            <ClipboardCheck className="h-3.5 w-3.5" />
            Manage Test Cases
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: "Total Test Cases", value: testCaseMetrics.totalTestCases },
            { label: "Passed (latest)", value: testCaseMetrics.passedTestCases },
            { label: "Failed (latest)", value: testCaseMetrics.failedTestCases },
            {
              label: "Blocked (latest)",
              value: testCaseMetrics.blockedTestCases,
            },
            {
              label: "Not Executed",
              value: testCaseMetrics.notExecutedTestCases,
            },
            {
              label: "Pass Rate",
              value:
                testCaseMetrics.passRate === null
                  ? "N/A"
                  : `${testCaseMetrics.passRate}%`,
            },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-lg border border-border p-3"
            >
              <p className="text-xs font-medium text-muted-foreground">
                {item.label}
              </p>
              <p className="mt-1 text-xl font-bold">{item.value}</p>
            </div>
          ))}
        </div>

        <div className="mt-3 flex flex-col justify-between gap-2 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <p>
            {testCaseMetrics.totalExecutions} historical execution record
            {testCaseMetrics.totalExecutions === 1 ? "" : "s"} · pass rate is
            computed over executed test cases.
          </p>
          <Link
            href="/dashboard"
            className="font-medium text-primary hover:underline"
          >
            Return to Dashboard
          </Link>
        </div>
      </section>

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
