"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bug,
  ExternalLink,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Toast, type ToastMessage } from "@/components/test-cases/toast";
import { formatDateUtc } from "@/lib/date-format";
import {
  bugSeverityBadgeClasses,
  bugSeverityLabels,
  bugStatusBadgeClasses,
  bugStatusLabels,
} from "@/lib/bugs/labels";
import type { ProjectRecord } from "@/lib/dashboard/metrics";
import type { BugRecord, TestCaseOption } from "@/lib/supabase/bugs";
import {
  bugSeverityValues,
  bugStatusValues,
  type BugSeverity,
  type BugStatus,
} from "@/lib/validations/bug";
import { DeleteBugDialog } from "./delete-bug-dialog";
import { BugFormDialog } from "./bug-form-dialog";

interface BugsClientProps {
  project: ProjectRecord;
  initialBugs: BugRecord[];
  testCases: TestCaseOption[];
}

type SeverityFilter = BugSeverity | "all";
type StatusFilter = BugStatus | "all";

export function BugsClient({
  project,
  initialBugs,
  testCases,
}: BugsClientProps) {
  const [bugs, setBugs] = useState<BugRecord[]>(initialBugs);
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editingBug, setEditingBug] = useState<BugRecord | null>(null);
  const [deletingBug, setDeletingBug] = useState<BugRecord | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const filteredBugs = useMemo(
    () =>
      bugs.filter(
        (bug) =>
          (severityFilter === "all" || bug.severity === severityFilter) &&
          (statusFilter === "all" || bug.status === statusFilter)
      ),
    [bugs, severityFilter, statusFilter]
  );

  const activeBugs = bugs.filter(
    (bug) => bug.status === "open" || bug.status === "in_progress"
  ).length;
  const criticalBugs = bugs.filter(
    (bug) =>
      bug.severity === "critical" &&
      (bug.status === "open" || bug.status === "in_progress")
  ).length;

  function handleCreated(bug: BugRecord) {
    setBugs((current) => [bug, ...current]);
    setShowCreateDialog(false);
    setToast({ message: "Bug logged.", variant: "success" });
  }

  function handleUpdated(bug: BugRecord) {
    setBugs((current) =>
      current.map((item) => (item.id === bug.id ? bug : item))
    );
    setEditingBug(null);
    setToast({ message: "Bug updated.", variant: "success" });
  }

  function handleDeleted(bugId: string) {
    setBugs((current) => current.filter((item) => item.id !== bugId));
    setDeletingBug(null);
    setToast({ message: "Bug deleted.", variant: "success" });
  }

  const hasFilters = severityFilter !== "all" || statusFilter !== "all";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          href={`/projects/${project.id}`}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to {project.name}
        </Link>
      </div>

      <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-6 text-card-foreground shadow-xs sm:flex-row sm:items-start">
        <div>
          <div className="flex items-center gap-2">
            <Bug className="h-5 w-5 text-primary" />
            <h1 className="text-2xl font-bold tracking-tight">Bug Tracking</h1>
          </div>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Log defects found during testing, track severity and status, and
            link bugs to the test case that surfaced them.
          </p>
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
            <span>
              <span className="font-semibold text-foreground">
                {bugs.length}
              </span>{" "}
              total
            </span>
            <span>
              <span className="font-semibold text-foreground">
                {activeBugs}
              </span>{" "}
              open / in progress
            </span>
            <span>
              <span className="font-semibold text-destructive">
                {criticalBugs}
              </span>{" "}
              unresolved critical
            </span>
          </div>
        </div>

        <Button
          size="sm"
          className="shrink-0"
          onClick={() => setShowCreateDialog(true)}
        >
          <Plus className="h-3.5 w-3.5" />
          Log Bug
        </Button>
      </div>

      <section className="overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-xs">
        <div className="flex flex-col gap-3 border-b border-border px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-semibold">
            Bugs
            <span className="ml-2 text-xs font-normal text-muted-foreground">
              {filteredBugs.length} shown
            </span>
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-xs text-muted-foreground" htmlFor="severity-filter">
              Severity
            </label>
            <select
              id="severity-filter"
              value={severityFilter}
              onChange={(event) =>
                setSeverityFilter(event.target.value as SeverityFilter)
              }
              className="h-8 rounded-lg border border-input bg-background px-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="all">All</option>
              {bugSeverityValues.map((value) => (
                <option key={value} value={value}>
                  {bugSeverityLabels[value]}
                </option>
              ))}
            </select>

            <label className="ml-1 text-xs text-muted-foreground" htmlFor="status-filter">
              Status
            </label>
            <select
              id="status-filter"
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as StatusFilter)
              }
              className="h-8 rounded-lg border border-input bg-background px-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="all">All</option>
              {bugStatusValues.map((value) => (
                <option key={value} value={value}>
                  {bugStatusLabels[value]}
                </option>
              ))}
            </select>

            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSeverityFilter("all");
                  setStatusFilter("all");
                }}
                className="text-xs font-medium text-primary hover:underline"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {bugs.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
            <Bug className="h-8 w-8 text-muted-foreground" />
            <div>
              <p className="text-sm font-medium">No bugs logged yet</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Log defects as you execute test cases to keep track of release
                risk.
              </p>
            </div>
            <Button size="sm" onClick={() => setShowCreateDialog(true)}>
              <Plus className="h-3.5 w-3.5" />
              Log First Bug
            </Button>
          </div>
        ) : filteredBugs.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-muted-foreground">
            No bugs match the selected filters.
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {filteredBugs.map((bug) => (
              <li
                key={bug.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{bug.title}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${bugSeverityBadgeClasses[bug.severity]}`}
                    >
                      {bugSeverityLabels[bug.severity]}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${bugStatusBadgeClasses[bug.status]}`}
                    >
                      {bugStatusLabels[bug.status]}
                    </span>
                  </div>
                  {bug.description ? (
                    <p className="line-clamp-2 max-w-3xl whitespace-pre-line text-sm text-muted-foreground">
                      {bug.description}
                    </p>
                  ) : (
                    <p className="text-sm italic text-muted-foreground">
                      No description or reproduction steps provided.
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    {bug.test_cases && (
                      <Link
                        href={`/projects/${project.id}/test-cases/${bug.test_cases.id}`}
                        className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                      >
                        {bug.test_cases.title}
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    )}
                    <span>Created {formatDateUtc(bug.created_at)}</span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setEditingBug(bug)}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => setDeletingBug(bug)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {showCreateDialog && (
        <BugFormDialog
          mode="create"
          projectId={project.id}
          testCases={testCases}
          onClose={() => setShowCreateDialog(false)}
          onSuccess={handleCreated}
        />
      )}

      {editingBug && (
        <BugFormDialog
          mode="edit"
          projectId={project.id}
          testCases={testCases}
          initialBug={editingBug}
          onClose={() => setEditingBug(null)}
          onSuccess={handleUpdated}
        />
      )}

      {deletingBug && (
        <DeleteBugDialog
          bug={deletingBug}
          onClose={() => setDeletingBug(null)}
          onDeleted={handleDeleted}
        />
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
