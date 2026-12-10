"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ClipboardCheck,
  History,
  ListChecks,
  Loader2,
  Pencil,
  Target,
  Trash2,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/editorial";
import { DeleteTestCaseDialog } from "./delete-test-case-dialog";
import {
  CategoryBadge,
  ExecutionStatusBadge,
  PriorityBadge,
} from "./status-badge";
import { TestCaseFormDialog } from "./test-case-form-dialog";
import { Toast, type ToastMessage } from "./toast";
import {
  executionStatusLabels,
  formatDateTimeUtc,
} from "@/lib/test-cases/labels";import {
  computeTestCaseMetrics,
  getLatestExecutionMap,
  normalizeSteps,
} from "@/lib/test-cases/metrics";
import type {
  ProjectRef,
  RequirementOption,
  TestCaseRecord,
  TestExecutionRecord,
} from "@/lib/test-cases/metrics";
import {
  executionSchema,
  testExecutionStatusValues,
  type TestExecutionStatus,
} from "@/lib/validations/test-case";

interface TestCaseDetailClientProps {
  project: ProjectRef;
  initialTestCase: TestCaseRecord;
  executions: TestExecutionRecord[];
  requirements: RequirementOption[];
  currentUserId: string;
  currentUserEmail: string;
}

const statusButtonStyles: Record<
  TestExecutionStatus,
  { selected: string; idle: string }
> = {
  passed: {
    selected: "border-[#647b59] bg-[#647b59] text-[#fffdf7]",
    idle: "border-[var(--line-strong)] text-[var(--brown)] hover:border-[#647b59]/60 hover:bg-[#647b59]/10",
  },
  failed: {
    selected: "border-[#a64d45] bg-[#a64d45] text-[#fffdf7]",
    idle: "border-[var(--line-strong)] text-[var(--brown)] hover:border-[#a64d45]/60 hover:bg-[#a64d45]/10",
  },
  blocked: {
    selected: "border-[#c28a43] bg-[#c28a43] text-[#fffdf7]",
    idle: "border-[var(--line-strong)] text-[var(--brown)] hover:border-[#c28a43]/60 hover:bg-[#c28a43]/10",
  },
};

export function TestCaseDetailClient({
  project,
  initialTestCase,
  executions,
  requirements,
  currentUserId,
  currentUserEmail,
}: TestCaseDetailClientProps) {
  const router = useRouter();
  const [testCase, setTestCase] = useState<TestCaseRecord>(initialTestCase);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [status, setStatus] = useState<TestExecutionStatus | null>(null);
  const [notes, setNotes] = useState("");
  const [executionError, setExecutionError] = useState<string | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const dismissToast = useCallback(() => setToast(null), []);

  const latest = getLatestExecutionMap(executions).get(testCase.id) ?? null;
  const metrics = computeTestCaseMetrics([{ id: testCase.id }], executions);
  const steps = normalizeSteps(testCase.steps);

  function executedByLabel(execution: TestExecutionRecord) {
    return execution.executed_by === currentUserId
      ? currentUserEmail
      : `User ${execution.executed_by.slice(0, 8)}`;
  }

  async function handleRecordExecution(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setExecutionError(null);

    if (!status) {
      setExecutionError("Select an execution result before submitting.");
      return;
    }

    const parsed = executionSchema.safeParse({ status, notes });
    if (!parsed.success) {
      setExecutionError(
        parsed.error.issues[0]?.message ?? "Invalid execution details."
      );
      return;
    }

    setIsExecuting(true);
    try {
      const response = await fetch(`/api/test-cases/${testCase.id}/executions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const result = (await response.json()) as {
        execution?: TestExecutionRecord;
        error?: string;
      };

      if (!response.ok || !result.execution) {
        setExecutionError(result.error ?? "Failed to record execution.");
        return;
      }

      setToast({
        message: `Execution recorded as ${executionStatusLabels[parsed.data.status]}.`,
        variant: "success",
      });
      setStatus(null);
      setNotes("");
      router.refresh();
    } catch {
      setExecutionError(
        "Network error while recording execution. Please try again."
      );
    } finally {
      setIsExecuting(false);
    }
  }

  function handleUpdated(updated: TestCaseRecord) {
    setTestCase(updated);
    setShowEditDialog(false);
    setToast({
      message: `Test case "${updated.title}" updated.`,
      variant: "success",
    });
    router.refresh();
  }

  function handleDeleted() {
    router.push(`/projects/${project.id}/test-cases`);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          href={`/projects/${project.id}/test-cases`}
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--ink-soft)] transition-colors hover:text-[var(--burgundy)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Test Cases
        </Link>
      </div>

      <div className="paper-panel rounded-xl p-6 sm:p-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="min-w-0">
            <Eyebrow>Case record</Eyebrow>
            <div className="mt-2 flex flex-wrap items-center gap-2.5">
              <h1 className="font-heading text-2xl leading-tight text-[var(--brown)] sm:text-[2rem]">
                {testCase.title}
              </h1>
              <ExecutionStatusBadge status={latest?.status ?? null} />
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <PriorityBadge priority={testCase.priority} />
              <CategoryBadge category={testCase.category} />
              {testCase.requirements?.title && (
                <span className="tone-gold inline-flex items-center gap-1 rounded-full border border-black/[0.04] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.06em]">
                  <Target className="h-3 w-3" />
                  {testCase.requirements.title}
                </span>
              )}
            </div>
            <p className="mt-3 font-mono text-[11px] text-[var(--ink-soft)]">
              {project.name} · Created {formatDateTimeUtc(testCase.created_at)} ·
              Updated {formatDateTimeUtc(testCase.updated_at)}
            </p>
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
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="space-y-4 lg:col-span-2">
          <div className="paper-panel rounded-xl p-6">
            <h2 className="font-heading text-lg text-[var(--brown)]">
              Description
            </h2>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[var(--ink-soft)]">
              {testCase.description || "No description provided."}
            </p>

            <h3 className="mt-6 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-soft)]">
              Preconditions
            </h3>
            <p className="mt-1 whitespace-pre-wrap text-sm text-[var(--ink)]">
              {testCase.preconditions || "None specified."}
            </p>

            <div className="mt-6 flex items-center gap-2">
              <ListChecks className="h-4 w-4 text-[var(--burgundy)]" />
              <h3 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-soft)]">
                Test Steps
              </h3>
            </div>
            {steps.length === 0 ? (
              <p className="font-editorial mt-2 text-sm italic text-[var(--ink-soft)]">
                No steps provided.
              </p>
            ) : (
              <ol className="mt-3 space-y-2.5">
                {steps.map((step, index) => (
                  <li key={`${index}-${step}`} className="flex gap-3 text-sm">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--gold)]/50 text-[11px] font-semibold text-[#7d612f]">
                      {index + 1}
                    </span>
                    <span className="pt-0.5 text-[var(--ink)]">{step}</span>
                  </li>
                ))}
              </ol>
            )}

            <div className="paper-inset mt-6 rounded-lg p-4">
              <h3 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-soft)]">
                Expected Result
              </h3>
              <p className="mt-1 whitespace-pre-wrap text-sm text-[var(--ink)]">
                {testCase.expected_result}
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <div className="paper-panel rounded-xl p-6">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-[var(--burgundy)]" />
              <h2 className="font-heading text-lg text-[var(--brown)]">
                Execute Test
              </h2>
            </div>
            <p className="script mt-1 text-xs">
              Every submission appends a new execution record. Previous results
              are never overwritten.
            </p>

            <div className="paper-inset mt-4 rounded-lg p-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[var(--ink-soft)]">Latest result</span>
                <ExecutionStatusBadge status={latest?.status ?? null} />
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-[var(--ink-soft)]">
                  Total execution records
                </span>
                <span className="serif-number text-base text-[var(--brown)]">
                  {metrics.totalExecutions}
                </span>
              </div>
              <p className="mt-2 border-t border-[var(--line)] pt-2 text-[11px] text-[var(--ink-soft)]">
                Historical: {metrics.historicalPassed} passed ·{" "}
                {metrics.historicalFailed} failed · {metrics.historicalBlocked}{" "}
                blocked
              </p>
            </div>

            {executionError && (
              <div
                role="alert"
                className="tone-critical mt-4 flex items-start gap-2 rounded-lg border border-[#a64d45]/25 p-3 text-sm"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{executionError}</span>
              </div>
            )}

            <form onSubmit={handleRecordExecution} className="mt-4 space-y-4">
              <fieldset className="space-y-2">
                <legend className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-soft)]">
                  Result
                </legend>
                <div className="grid grid-cols-3 gap-2">
                  {testExecutionStatusValues.map((value) => {
                    const isSelected = status === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setStatus(value)}
                        disabled={isExecuting}
                        className={`h-9 rounded-lg border text-sm font-medium transition-colors disabled:opacity-50 ${
                          isSelected
                            ? statusButtonStyles[value].selected
                            : statusButtonStyles[value].idle
                        }`}
                      >
                        {executionStatusLabels[value]}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <div className="space-y-1.5">
                <label
                  htmlFor="execution-notes"
                  className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-soft)]"
                >
                  Execution Notes
                </label>
                <textarea
                  id="execution-notes"
                  rows={3}
                  maxLength={2000}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  disabled={isExecuting}
                  placeholder="What happened during this run?"
                  className="flex w-full rounded-lg border border-[var(--line-strong)] bg-[var(--paper-bright)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-soft)]/70 focus-visible:border-[var(--gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]/35 disabled:opacity-50"
                />
              </div>

              <Button type="submit" disabled={isExecuting} className="w-full">
                {isExecuting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Recording...
                  </>
                ) : (
                  "Record Execution"
                )}
              </Button>
            </form>
          </div>

          <div className="rounded-xl border border-[var(--line)] border-l-2 border-l-[var(--gold)] bg-[#faf4e8]/70 p-5 text-[11px] leading-relaxed text-[var(--ink-soft)]">
            <p className="font-semibold uppercase tracking-[0.12em] text-[var(--brown)]">
              Append-only history
            </p>
            <p className="mt-1.5">
              Test executions cannot be edited or deleted through the
              application. Test cases with execution history cannot be deleted.
            </p>
          </div>
        </section>
      </div>

      <section className="paper-panel rounded-xl">
        <div className="flex flex-col justify-between gap-2 border-b border-[var(--line)] p-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[var(--burgundy)]" />
            <h2 className="font-heading text-lg text-[var(--brown)]">
              Execution History
            </h2>
          </div>
          <p className="text-[11px] text-[var(--ink-soft)]">
            {executions.length} execution record
            {executions.length === 1 ? "" : "s"} · latest status shown above
          </p>
        </div>

        {executions.length === 0 ? (
          <div className="p-8 text-center">
            <p className="font-heading text-lg text-[var(--brown)]">
              No executions recorded yet
            </p>
            <p className="script mt-1 text-sm">
              Run this test to create the first immutable execution record.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--line)] bg-[#f4ebda] text-[10px] uppercase tracking-[0.14em] text-[var(--ink-soft)]">
                <tr>
                  <th scope="col" className="px-5 py-3 font-semibold">
                    Result
                  </th>
                  <th scope="col" className="px-5 py-3 font-semibold">
                    Notes
                  </th>
                  <th scope="col" className="px-5 py-3 font-semibold">
                    Executed By
                  </th>
                  <th scope="col" className="px-5 py-3 font-semibold">
                    Executed At
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {executions.map((execution) => (
                  <tr key={execution.id}>
                    <td className="px-5 py-3">
                      <ExecutionStatusBadge status={execution.status} />
                    </td>
                    <td className="max-w-md px-5 py-3 text-sm text-[var(--ink-soft)]">
                      <span className="whitespace-pre-wrap break-words">
                        {execution.execution_notes || "—"}
                      </span>
                    </td>
                    <td className="px-5 py-3 font-mono text-[11px] text-[var(--ink-soft)]">
                      {executedByLabel(execution)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 font-mono text-[11px] text-[var(--ink-soft)]">
                      {formatDateTimeUtc(execution.executed_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div>
        <Link
          href={`/projects/${project.id}`}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          Return to Project
        </Link>
      </div>

      {showEditDialog && (
        <TestCaseFormDialog
          mode="edit"
          projectId={project.id}
          requirements={requirements}
          initialTestCase={testCase}
          onClose={() => setShowEditDialog(false)}
          onSuccess={handleUpdated}
        />
      )}

      {showDeleteDialog && (
        <DeleteTestCaseDialog
          testCase={testCase}
          executionCount={executions.length}
          onClose={() => setShowDeleteDialog(false)}
          onDeleted={handleDeleted}
        />
      )}

      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}
