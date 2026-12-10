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
import { Eyebrow } from "@/components/ui/editorial";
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
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--ink-soft)] transition-colors hover:text-[var(--burgundy)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Projects
        </Link>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="tone-success flex items-center justify-between rounded-lg border border-[#647b59]/25 p-3 text-sm"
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

      <div className="paper-panel flex flex-col justify-between gap-5 rounded-xl p-6 sm:flex-row sm:items-start sm:p-7">
        <div className="space-y-2.5">
          <Eyebrow>Project dossier</Eyebrow>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-heading text-3xl leading-tight text-[var(--brown)]">
              {project.name}
            </h1>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] ${
                project.status === "active"
                  ? "tone-success"
                  : "tone-muted"
              }`}
            >
              {project.status}
            </span>
          </div>

          <p className="script max-w-2xl text-sm">
            {project.description || "No description provided."}
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px] text-[var(--ink-soft)]">
            {project.app_url && (
              <a
                href={project.app_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[var(--burgundy)] hover:underline"
              >
                {project.app_url}
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
            <span className="font-mono">
              Created {formatDateUtc(project.created_at)}
            </span>
            <span className="font-mono">
              Updated {formatDateUtc(project.updated_at)}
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
        <div className="paper-panel rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-[var(--ink-soft)]">
              Test Cases
            </span>
            <ClipboardCheck className="h-4 w-4 text-[var(--burgundy)]" />
          </div>
          <p className="serif-number mt-2 text-3xl text-[var(--brown)]">
            {stats.testCasesCount}
          </p>
        </div>

        <div className="paper-panel rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-[var(--ink-soft)]">
              Execution Records
            </span>
            <CheckCircle2 className="h-4 w-4 text-[var(--success)]" />
          </div>
          <p className="serif-number mt-2 text-3xl">
            <span className="text-[#4d5f43]">
              {stats.passedExecutionsCount}
            </span>{" "}
            <span className="text-[var(--line-strong)]">/</span>{" "}
            <span className="text-[#8f3d36]">
              {stats.failedExecutionsCount}
            </span>
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--ink-soft)]">
            Passed / failed across all runs
          </p>
        </div>

        <div className="paper-panel rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-[var(--ink-soft)]">
              Open Bugs
            </span>
            <Bug className="h-4 w-4 text-[var(--warning)]" />
          </div>
          <p className="serif-number mt-2 text-3xl text-[var(--brown)]">
            {stats.openBugsCount}
          </p>
        </div>

        <div className="paper-panel rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-[var(--ink-soft)]">
              Latest Readiness
            </span>
            <ShieldCheck className="h-4 w-4 text-[var(--burgundy)]" />
          </div>
          <p className="serif-number mt-2 text-3xl text-[var(--brown)]">
            {stats.latestReadinessScore !== null
              ? `${stats.latestReadinessScore}/100`
              : "N/A"}
          </p>
          {stats.latestDecision && (
            <p className="mt-0.5 text-[11px] text-[var(--ink-soft)]">
              Decision:{" "}
              <span
                className={`font-semibold ${
                  stats.latestDecision === "GO"
                    ? "text-[#4d5f43]"
                    : "text-[#8f3d36]"
                }`}
              >
                {stats.latestDecision === "GO" ? "GO" : "NO-GO"}
              </span>
            </p>
          )}
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link
          href={`/projects/${project.id}/requirements`}
          className="paper-panel group rounded-xl p-5 transition-colors hover:border-[var(--gold)]/70"
        >
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-heading text-lg text-[var(--brown)]">
              <ListChecks className="h-4 w-4 text-[var(--burgundy)]" />
              Requirements
            </h2>
            <ArrowLeft className="h-4 w-4 rotate-180 text-[var(--ink-soft)] transition-all group-hover:translate-x-0.5 group-hover:text-[var(--burgundy)]" />
          </div>
          <p className="mt-2 text-[13px] leading-relaxed text-[var(--ink-soft)]">
            Create and manage the behaviors this project must satisfy, then
            generate test cases from selected requirements.
          </p>
        </Link>

        <Link
          href={`/projects/${project.id}/bugs`}
          className="paper-panel group rounded-xl p-5 transition-colors hover:border-[var(--gold)]/70"
        >
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-heading text-lg text-[var(--brown)]">
              <Bug className="h-4 w-4 text-[var(--burgundy)]" />
              Bug Tracking
            </h2>
            <ArrowLeft className="h-4 w-4 rotate-180 text-[var(--ink-soft)] transition-all group-hover:translate-x-0.5 group-hover:text-[var(--burgundy)]" />
          </div>
          <p className="mt-2 text-[13px] leading-relaxed text-[var(--ink-soft)]">
            Log defects with severity, status and reproduction steps, and link
            them to the test cases that surfaced them.
          </p>
        </Link>

        <Link
          href={`/projects/${project.id}/readiness`}
          className="paper-panel group rounded-xl p-5 transition-colors hover:border-[var(--gold)]/70"
        >
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-heading text-lg text-[var(--brown)]">
              <ShieldCheck className="h-4 w-4 text-[var(--burgundy)]" />
              Release Readiness
            </h2>
            <ArrowLeft className="h-4 w-4 rotate-180 text-[var(--ink-soft)] transition-all group-hover:translate-x-0.5 group-hover:text-[var(--burgundy)]" />
          </div>
          <p className="mt-2 text-[13px] leading-relaxed text-[var(--ink-soft)]">
            Evaluate GO / NO-GO from coverage, executions and bugs, run AI
            quality analysis, and save downloadable readiness reports.
          </p>
        </Link>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <div className="paper-panel rounded-xl p-5">
          <h2 className="font-heading text-lg text-[var(--brown)]">
            Requirement Coverage
          </h2>
          <p className="script mt-0.5 text-xs">
            {stats.requirementsCovered} of {stats.requirementsCount}{" "}
            requirements covered by test cases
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

        <div className="paper-panel rounded-xl p-5">
          <h2 className="font-heading text-lg text-[var(--brown)]">
            Execution Outcomes
          </h2>
          <p className="script mt-0.5 text-xs">
            {stats.passedExecutionsCount} passed ·{" "}
            {stats.failedExecutionsCount} failed ·{" "}
            {stats.blockedExecutionsCount} blocked
          </p>
          <ExecutionOutcomeChart
            passed={stats.passedExecutionsCount}
            failed={stats.failedExecutionsCount}
            blocked={stats.blockedExecutionsCount}
          />
        </div>

        <div className="paper-panel rounded-xl p-5">
          <h2 className="font-heading text-lg text-[var(--brown)]">
            Bug Severity Distribution
          </h2>
          <p className="script mt-0.5 text-xs">
            {stats.openBugsCount} open or in progress
          </p>
          <BugSeverityChart counts={stats.bugSeverityCounts} />
        </div>
      </section>

      <section className="paper-panel rounded-xl p-6">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-heading text-lg text-[var(--brown)]">
              Test Case Status
            </h2>
            <p className="script mt-0.5 text-xs">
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
              className="paper-inset rounded-lg p-3"
            >
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--ink-soft)]">
                {item.label}
              </p>
              <p className="serif-number mt-1 text-2xl text-[var(--brown)]">
                {item.value}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-col justify-between gap-2 border-t border-[var(--line)] pt-3 text-[11px] text-[var(--ink-soft)] sm:flex-row sm:items-center">
          <p>
            {testCaseMetrics.totalExecutions} historical execution record
            {testCaseMetrics.totalExecutions === 1 ? "" : "s"} · pass rate is
            computed over executed test cases.
          </p>
          <Link href="/dashboard" className="gold-link">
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
