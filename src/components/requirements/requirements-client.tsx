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
import { Eyebrow } from "@/components/ui/editorial";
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
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--ink-soft)] transition-colors hover:text-[var(--burgundy)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to {project.name}
        </Link>
      </div>

      <div className="paper-panel flex flex-col justify-between gap-5 rounded-xl p-6 sm:flex-row sm:items-start">
        <div>
          <Eyebrow>The brief</Eyebrow>
          <div className="mt-2 flex items-center gap-2.5">
            <ListChecks className="h-5 w-5 text-[var(--burgundy)]" />
            <h1 className="font-heading text-3xl leading-tight text-[var(--brown)]">
              Requirements
            </h1>
          </div>
          <p className="script mt-1 max-w-2xl text-sm">
            Track the behaviors this project must satisfy. Requirements can be
            selected as input for AI test case generation.
          </p>
          <div className="mt-4 flex flex-wrap gap-x-7 gap-y-2 text-xs text-[var(--ink-soft)]">
            <span className="inline-flex items-baseline gap-1.5">
              <span className="serif-number text-lg text-[var(--brown)]">
                {summary.total}
              </span>
              total
            </span>
            <span className="inline-flex items-baseline gap-1.5">
              <span className="serif-number text-lg text-[var(--brown)]">
                {summary.covered}
              </span>
              covered by test cases
            </span>
            <span className="inline-flex items-baseline gap-1.5">
              <span className="serif-number text-lg text-[var(--brown)]">
                {summary.coveragePercent === null
                  ? "N/A"
                  : `${summary.coveragePercent}%`}
              </span>
              coverage
            </span>
            <span className="inline-flex items-baseline gap-1.5">
              <span className="serif-number text-lg text-[var(--brown)]">
                {summary.linkedTestCases}
              </span>
              linked test cases
            </span>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Link
            href={`/projects/${project.id}/test-cases`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <Sparkles className="h-3.5 w-3.5 text-[var(--burgundy)]" />
            Generate Test Cases
          </Link>
          <Button size="sm" onClick={() => setShowCreateDialog(true)}>
            <Plus className="h-3.5 w-3.5" />
            New Requirement
          </Button>
        </div>
      </div>

      <section className="paper-panel overflow-hidden rounded-xl">
        <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-3">
          <h2 className="font-heading text-lg text-[var(--brown)]">
            All Requirements
          </h2>
          <Link
            href={`/projects/${project.id}/test-cases`}
            className="gold-link"
          >
            Manage test cases
          </Link>
        </div>

        {requirements.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
            <ListChecks className="h-8 w-8 text-[var(--gold)]" />
            <div>
              <p className="font-heading text-lg text-[var(--brown)]">
                No requirements yet
              </p>
              <p className="script mt-0.5 text-sm">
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
          <ul className="divide-y divide-[var(--line)]">
            {requirements.map((requirement) => (
              <li
                key={requirement.id}
                className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-[#faf4e8]/70 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-[var(--brown)]">
                      {requirement.title}
                    </span>
                    <span
                      className={`rounded-full border border-black/[0.04] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] ${requirementPriorityBadgeClasses[requirement.priority]}`}
                    >
                      {requirementPriorityLabels[requirement.priority]}
                    </span>
                  </div>
                  {requirement.description ? (
                    <p className="line-clamp-2 max-w-3xl text-sm leading-relaxed text-[var(--ink-soft)]">
                      {requirement.description}
                    </p>
                  ) : (
                    <p className="font-editorial text-sm italic text-[var(--ink-soft)]">
                      No description provided.
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--ink-soft)]">
                    <span className="inline-flex items-center gap-1">
                      <ClipboardCheck className="h-3 w-3" />
                      {requirement.test_case_count} test case
                      {requirement.test_case_count === 1 ? "" : "s"}
                    </span>
                    <span className="font-mono">
                      Created {formatDateUtc(requirement.created_at)}
                    </span>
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
