"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ClipboardCheck,
  ListChecks,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Toast, type ToastMessage } from "@/components/test-cases/toast";
import { formatDateUtc } from "@/lib/date-format";
import {
  requirementPriorityBadgeClasses,
  requirementPriorityLabels,
} from "@/lib/requirements/labels";
import type { ProjectRecord } from "@/lib/dashboard/metrics";
import type { RequirementWithCoverage } from "@/lib/supabase/requirements";
import { DeleteRequirementDialog } from "./delete-requirement-dialog";
import { RequirementFormDialog } from "./requirement-form-dialog";

interface RequirementsClientProps {
  project: ProjectRecord;
  initialRequirements: RequirementWithCoverage[];
}

export function RequirementsClient({
  project,
  initialRequirements,
}: RequirementsClientProps) {
  const [requirements, setRequirements] =
    useState<RequirementWithCoverage[]>(initialRequirements);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editingRequirement, setEditingRequirement] =
    useState<RequirementWithCoverage | null>(null);
  const [deletingRequirement, setDeletingRequirement] =
    useState<RequirementWithCoverage | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const summary = useMemo(() => {
    const total = requirements.length;
    const covered = requirements.filter((r) => r.test_case_count > 0).length;
    const linkedTestCases = requirements.reduce(
      (sum, r) => sum + r.test_case_count,
      0
    );
    return {
      total,
      covered,
      linkedTestCases,
      coveragePercent:
        total === 0 ? null : Math.round((covered / total) * 100),
    };
  }, [requirements]);

  function handleCreated(requirement: RequirementWithCoverage) {
    setRequirements((current) => [requirement, ...current]);
    setShowCreateDialog(false);
    setToast({ message: "Requirement created.", variant: "success" });
  }

  function handleUpdated(requirement: RequirementWithCoverage) {
    setRequirements((current) =>
      current.map((item) =>
        item.id === requirement.id ? { ...item, ...requirement } : item
      )
    );
    setEditingRequirement(null);
    setToast({ message: "Requirement updated.", variant: "success" });
  }

  function handleDeleted(requirementId: string) {
    setRequirements((current) =>
      current.filter((item) => item.id !== requirementId)
    );
    setDeletingRequirement(null);
    setToast({ message: "Requirement deleted.", variant: "success" });
  }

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
            <ListChecks className="h-5 w-5 text-primary" />
            <h1 className="text-2xl font-bold tracking-tight">Requirements</h1>
          </div>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Track the behaviors this project must satisfy. Requirements can be
            selected as input for AI test case generation.
          </p>
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
            <span>
              <span className="font-semibold text-foreground">
                {summary.total}
              </span>{" "}
              total
            </span>
            <span>
              <span className="font-semibold text-foreground">
                {summary.covered}
              </span>{" "}
              covered by test cases
            </span>
            <span>
              <span className="font-semibold text-foreground">
                {summary.coveragePercent === null
                  ? "N/A"
                  : `${summary.coveragePercent}%`}
              </span>{" "}
              coverage
            </span>
            <span>
              <span className="font-semibold text-foreground">
                {summary.linkedTestCases}
              </span>{" "}
              linked test cases
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            href={`/projects/${project.id}/test-cases`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Generate Test Cases
          </Link>
          <Button size="sm" onClick={() => setShowCreateDialog(true)}>
            <Plus className="h-3.5 w-3.5" />
            New Requirement
          </Button>
        </div>
      </div>

      <section className="overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-xs">
        <div className="flex items-center justify-between border-b border-border px-5 py-3">
          <h2 className="text-sm font-semibold">All Requirements</h2>
          <Link
            href={`/projects/${project.id}/test-cases`}
            className="text-xs font-medium text-primary hover:underline"
          >
            Manage test cases
          </Link>
        </div>

        {requirements.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
            <ListChecks className="h-8 w-8 text-muted-foreground" />
            <div>
              <p className="text-sm font-medium">No requirements yet</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Add a requirement to describe expected behavior, then generate
                test cases from it.
              </p>
            </div>
            <Button size="sm" onClick={() => setShowCreateDialog(true)}>
              <Plus className="h-3.5 w-3.5" />
              Add First Requirement
            </Button>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {requirements.map((requirement) => (
              <li
                key={requirement.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{requirement.title}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${requirementPriorityBadgeClasses[requirement.priority]}`}
                    >
                      {requirementPriorityLabels[requirement.priority]}
                    </span>
                  </div>
                  {requirement.description ? (
                    <p className="line-clamp-2 max-w-3xl text-sm text-muted-foreground">
                      {requirement.description}
                    </p>
                  ) : (
                    <p className="text-sm italic text-muted-foreground">
                      No description provided.
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <ClipboardCheck className="h-3 w-3" />
                      {requirement.test_case_count} test case
                      {requirement.test_case_count === 1 ? "" : "s"}
                    </span>
                    <span>Created {formatDateUtc(requirement.created_at)}</span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setEditingRequirement(requirement)}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => setDeletingRequirement(requirement)}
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
        <RequirementFormDialog
          mode="create"
          projectId={project.id}
          onClose={() => setShowCreateDialog(false)}
          onSuccess={handleCreated}
        />
      )}

      {editingRequirement && (
        <RequirementFormDialog
          mode="edit"
          projectId={project.id}
          initialRequirement={editingRequirement}
          onClose={() => setEditingRequirement(null)}
          onSuccess={handleUpdated}
        />
      )}

      {deletingRequirement && (
        <DeleteRequirementDialog
          requirement={deletingRequirement}
          onClose={() => setDeletingRequirement(null)}
          onDeleted={handleDeleted}
        />
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
