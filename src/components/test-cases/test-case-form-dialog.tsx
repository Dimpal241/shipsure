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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-border bg-card p-6 text-card-foreground shadow-lg">
        <div className="mb-5 flex items-center justify-between">
          <h2 id="test-case-dialog-title" className="text-lg font-semibold">
            {isEdit ? "Edit Test Case" : "Create Test Case"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {formError && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label htmlFor="test-case-title" className="text-sm font-medium">
              Title <span className="text-destructive">*</span>
            </label>
            <input
              id="test-case-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. User can sign in with valid credentials"
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.title)}
              className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            />
            {fieldErrors.title && (
              <p className="text-xs text-destructive">{fieldErrors.title}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="test-case-description"
              className="text-sm font-medium"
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
              className="flex w-full rounded-lg border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            />
            {fieldErrors.description && (
              <p className="text-xs text-destructive">
                {fieldErrors.description}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="test-case-preconditions"
              className="text-sm font-medium"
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
              className="flex w-full rounded-lg border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            />
            {fieldErrors.preconditions && (
              <p className="text-xs text-destructive">
                {fieldErrors.preconditions}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="test-case-steps" className="text-sm font-medium">
              Test Steps{" "}
              <span className="font-normal text-muted-foreground">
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
              className="flex w-full rounded-lg border border-input bg-background px-3 py-2 font-mono text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            />
            {fieldErrors.steps && (
              <p className="text-xs text-destructive">{fieldErrors.steps}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="test-case-expected-result"
              className="text-sm font-medium"
            >
              Expected Result <span className="text-destructive">*</span>
            </label>
            <textarea
              id="test-case-expected-result"
              rows={2}
              value={expectedResult}
              onChange={(e) => setExpectedResult(e.target.value)}
              placeholder="User is redirected to the dashboard with an active session."
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.expected_result)}
              className="flex w-full rounded-lg border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            />
            {fieldErrors.expected_result && (
              <p className="text-xs text-destructive">
                {fieldErrors.expected_result}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="test-case-priority"
                className="text-sm font-medium"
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
                className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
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
                className="text-sm font-medium"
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
                className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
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
              className="text-sm font-medium"
            >
              Associated Requirement
            </label>
            <select
              id="test-case-requirement"
              value={requirementId}
              onChange={(e) => setRequirementId(e.target.value)}
              disabled={isSubmitting || requirements.length === 0}
              className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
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
              <p className="text-xs text-destructive">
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
