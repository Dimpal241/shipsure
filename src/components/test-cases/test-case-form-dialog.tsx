"use client";

import { useState } from "react";
import { AlertCircle, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type {
  RequirementOption,
  TestCaseRecord,
} from "@/lib/test-cases/metrics";
import {
  categoryLabels,
  priorityLabels,
} from "@/lib/test-cases/labels";
import {
  createTestCaseSchema,
  stepsFromText,
  testCaseCategoryOptions,
  testCasePriorityValues,
  updateTestCaseSchema,
  type TestCaseCategory,
  type TestCasePriority,
} from "@/lib/validations/test-case";
import { normalizeSteps } from "@/lib/test-cases/metrics";

interface TestCaseFormDialogProps {
  mode: "create" | "edit";
  projectId: string;
  requirements: RequirementOption[];
  initialTestCase?: TestCaseRecord;
  onClose: () => void;
  onSuccess: (testCase: TestCaseRecord) => void;
}

export function TestCaseFormDialog({
  mode,
  projectId,
  requirements,
  initialTestCase,
  onClose,
  onSuccess,
}: TestCaseFormDialogProps) {
  const isEdit = mode === "edit";

  const [title, setTitle] = useState(initialTestCase?.title ?? "");
  const [description, setDescription] = useState(
    initialTestCase?.description ?? ""
  );
  const [preconditions, setPreconditions] = useState(
    initialTestCase?.preconditions ?? ""
  );
  const [stepsText, setStepsText] = useState(
    normalizeSteps(initialTestCase?.steps).join("\n")
  );
  const [expectedResult, setExpectedResult] = useState(
    initialTestCase?.expected_result ?? ""
  );
  const [priority, setPriority] = useState<TestCasePriority>(
    initialTestCase?.priority ?? "medium"
  );
  const [category, setCategory] = useState<TestCaseCategory>(
    initialTestCase?.category ?? "functional"
  );
  const [requirementId, setRequirementId] = useState(
    initialTestCase?.requirement_id ?? ""
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const categoryOptions =
    initialTestCase &&
    !testCaseCategoryOptions.includes(initialTestCase.category)
      ? [...testCaseCategoryOptions, initialTestCase.category]
      : testCaseCategoryOptions;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);

    const payload = {
      title,
      description,
      preconditions,
      steps: stepsFromText(stepsText),
      expected_result: expectedResult,
      priority,
      category,
      requirement_id: requirementId,
    };

    const parsed = isEdit
      ? updateTestCaseSchema.safeParse(payload)
      : createTestCaseSchema.safeParse(payload);

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      const endpoint = isEdit
        ? `/api/test-cases/${initialTestCase?.id}`
        : `/api/projects/${projectId}/test-cases`;
      const response = await fetch(endpoint, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const result = (await response.json()) as {
        testCase?: TestCaseRecord;
        error?: string;
        issues?: Array<{ path: string; message: string }>;
      };

      if (!response.ok || !result.testCase) {
        const issueMessage = result.issues?.[0]?.message;
        setFormError(
          issueMessage
            ? `${result.error ?? "Failed to save test case."} ${issueMessage}`
            : (result.error ?? "Failed to save test case.")
        );
        return;
      }

      onSuccess(result.testCase);
    } catch {
      setFormError("Network error while saving test case. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="test-case-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(48,37,34,0.55)] p-4 backdrop-blur-[2px]"
    >
      <div className="max-h-[calc(100vh-2rem)] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--line)] bg-[var(--paper-bright)] p-6 text-[var(--ink)] shadow-[0_40px_80px_-40px_rgba(48,37,34,0.6)] sm:p-7">
        <div className="mb-5 flex items-start justify-between">
          <div>
            <p className="eyebrow">{isEdit ? "Revise case" : "New case"}</p>
            <h2
              id="test-case-dialog-title"
              className="mt-1.5 font-heading text-2xl text-[var(--brown)]"
            >
              {isEdit ? "Edit Test Case" : "Create Test Case"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-md p-1 text-[var(--ink-soft)] hover:bg-[#efe5d2] hover:text-[var(--brown)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {formError && (
          <div
            role="alert"
            className="tone-critical mb-4 flex items-start gap-2 rounded-lg border border-[#a64d45]/25 p-3 text-sm"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label htmlFor="test-case-title" className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]">
              Title <span className="text-[#8f3d36]">*</span>
            </label>
            <input
              id="test-case-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. User can sign in with valid credentials"
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.title)}
              className="flex h-10 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--paper-bright)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-soft)]/70 focus-visible:border-[var(--gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]/35 disabled:opacity-50"
            />
            {fieldErrors.title && (
              <p className="text-xs text-[#8f3d36]">{fieldErrors.title}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="test-case-description"
              className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]"
            >
              Description
            </label>
            <textarea
              id="test-case-description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short summary of the scenario under test..."
              disabled={isSubmitting}
              className="flex w-full rounded-lg border border-[var(--line-strong)] bg-[var(--paper-bright)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-soft)]/70 focus-visible:border-[var(--gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]/35 disabled:opacity-50"
            />
            {fieldErrors.description && (
              <p className="text-xs text-[#8f3d36]">
                {fieldErrors.description}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="test-case-preconditions"
              className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]"
            >
              Preconditions
            </label>
            <textarea
              id="test-case-preconditions"
              rows={2}
              value={preconditions}
              onChange={(e) => setPreconditions(e.target.value)}
              placeholder="Account exists, service is running, etc."
              disabled={isSubmitting}
              className="flex w-full rounded-lg border border-[var(--line-strong)] bg-[var(--paper-bright)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-soft)]/70 focus-visible:border-[var(--gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]/35 disabled:opacity-50"
            />
            {fieldErrors.preconditions && (
              <p className="text-xs text-[#8f3d36]">
                {fieldErrors.preconditions}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="test-case-steps" className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]">
              Test Steps{" "}
              <span className="text-[11px] font-normal normal-case tracking-normal text-[var(--ink-soft)]">
                (one step per line)
              </span>
            </label>
            <textarea
              id="test-case-steps"
              rows={4}
              value={stepsText}
              onChange={(e) => setStepsText(e.target.value)}
              placeholder={"Open the login page\nEnter valid credentials\nSubmit the form"}
              disabled={isSubmitting}
              className="flex w-full rounded-lg border border-[var(--line-strong)] bg-[var(--paper-bright)] px-3 py-2 font-mono text-sm text-[var(--ink)] placeholder:text-[var(--ink-soft)]/70 focus-visible:border-[var(--gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]/35 disabled:opacity-50"
            />
            {fieldErrors.steps && (
              <p className="text-xs text-[#8f3d36]">{fieldErrors.steps}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="test-case-expected-result"
              className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]"
            >
              Expected Result <span className="text-[#8f3d36]">*</span>
            </label>
            <textarea
              id="test-case-expected-result"
              rows={2}
              value={expectedResult}
              onChange={(e) => setExpectedResult(e.target.value)}
              placeholder="User is redirected to the dashboard with an active session."
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.expected_result)}
              className="flex w-full rounded-lg border border-[var(--line-strong)] bg-[var(--paper-bright)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-soft)]/70 focus-visible:border-[var(--gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]/35 disabled:opacity-50"
            />
            {fieldErrors.expected_result && (
              <p className="text-xs text-[#8f3d36]">
                {fieldErrors.expected_result}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="test-case-priority"
                className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]"
              >
                Priority
              </label>
              <select
                id="test-case-priority"
                value={priority}
                onChange={(e) =>
                  setPriority(e.target.value as TestCasePriority)
                }
                disabled={isSubmitting}
                className="flex h-10 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--paper-bright)] px-3 py-2 text-sm text-[var(--brown)] focus-visible:border-[var(--gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]/35 disabled:opacity-50"
              >
                {testCasePriorityValues.map((value) => (
                  <option key={value} value={value}>
                    {priorityLabels[value]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="test-case-category"
                className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]"
              >
                Category
              </label>
              <select
                id="test-case-category"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as TestCaseCategory)
                }
                disabled={isSubmitting}
                className="flex h-10 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--paper-bright)] px-3 py-2 text-sm text-[var(--brown)] focus-visible:border-[var(--gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]/35 disabled:opacity-50"
              >
                {categoryOptions.map((value) => (
                  <option key={value} value={value}>
                    {categoryLabels[value]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="test-case-requirement"
              className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]"
            >
              Associated Requirement
            </label>
            <select
              id="test-case-requirement"
              value={requirementId}
              onChange={(e) => setRequirementId(e.target.value)}
              disabled={isSubmitting || requirements.length === 0}
              className="flex h-10 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--paper-bright)] px-3 py-2 text-sm text-[var(--brown)] focus-visible:border-[var(--gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]/35 disabled:opacity-50"
            >
              <option value="">
                {requirements.length === 0
                  ? "No requirements available"
                  : "No requirement"}
              </option>
              {requirements.map((requirement) => (
                <option key={requirement.id} value={requirement.id}>
                  {requirement.title}
                </option>
              ))}
            </select>
            {fieldErrors.requirement_id && (
              <p className="text-xs text-[#8f3d36]">
                {fieldErrors.requirement_id}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : isEdit ? (
                "Save Changes"
              ) : (
                "Create Test Case"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
