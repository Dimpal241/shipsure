"use client";

import { useState } from "react";
import { AlertCircle, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { BugRecord, TestCaseOption } from "@/lib/supabase/bugs";
import {
  createBugSchema,
  updateBugSchema,
  type BugSeverity,
  type BugStatus,
} from "@/lib/validations/bug";

interface BugFormDialogProps {
  mode: "create" | "edit";
  projectId: string;
  testCases: TestCaseOption[];
  initialBug?: BugRecord;
  onClose: () => void;
  onSuccess: (bug: BugRecord) => void;
}

export function BugFormDialog({
  mode,
  projectId,
  testCases,
  initialBug,
  onClose,
  onSuccess,
}: BugFormDialogProps) {
  const isEdit = mode === "edit";

  const [title, setTitle] = useState(initialBug?.title ?? "");
  const [description, setDescription] = useState(initialBug?.description ?? "");
  const [severity, setSeverity] = useState<BugSeverity>(
    initialBug?.severity ?? "medium"
  );
  const [status, setStatus] = useState<BugStatus>(initialBug?.status ?? "open");
  const [testCaseId, setTestCaseId] = useState(initialBug?.test_case_id ?? "");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);

    const payload = { title, description, severity, status, test_case_id: testCaseId };
    const parsed = isEdit
      ? updateBugSchema.safeParse(payload)
      : createBugSchema.safeParse(payload);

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
      const response = await fetch(
        isEdit ? `/api/bugs/${initialBug?.id}` : `/api/projects/${projectId}/bugs`,
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(parsed.data),
        }
      );

      const result = (await response.json()) as {
        bug?: BugRecord;
        error?: string;
      };

      if (!response.ok || !result.bug) {
        setFormError(result.error ?? "Failed to save bug.");
        return;
      }

      onSuccess(result.bug);
    } catch {
      setFormError("Network error while saving bug. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bug-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(48,37,34,0.55)] p-4 backdrop-blur-[2px]"
    >
      <div className="max-h-[calc(100vh-2rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-[var(--line)] bg-[var(--paper-bright)] p-6 text-[var(--ink)] shadow-[0_40px_80px_-40px_rgba(48,37,34,0.6)] sm:p-7">
        <div className="mb-5 flex items-start justify-between">
          <div>
            <p className="eyebrow">{isEdit ? "Revise errata" : "New errata"}</p>
            <h2
              id="bug-dialog-title"
              className="mt-1.5 font-heading text-2xl text-[var(--brown)]"
            >
              {isEdit ? "Edit Bug" : "Log New Bug"}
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
            <label htmlFor="bug-title" className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]">
              Title <span className="text-[#8f3d36]">*</span>
            </label>
            <input
              id="bug-title"
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. Readiness score not updating after new execution"
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.title)}
              className="flex h-10 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--paper-bright)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-soft)]/70 focus-visible:border-[var(--gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]/35 disabled:opacity-50"
            />
            {fieldErrors.title && (
              <p className="text-xs text-[#8f3d36]">{fieldErrors.title}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="bug-description" className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]">
              Description &amp; Reproduction Steps
            </label>
            <textarea
              id="bug-description"
              rows={5}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder={"Steps to reproduce:\n1. ...\n2. ...\n\nExpected:\n...\n\nActual:\n..."}
              disabled={isSubmitting}
              className="flex w-full rounded-lg border border-[var(--line-strong)] bg-[var(--paper-bright)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-soft)]/70 focus-visible:border-[var(--gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]/35 disabled:opacity-50"
            />
            {fieldErrors.description && (
              <p className="text-xs text-[#8f3d36]">
                {fieldErrors.description}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="bug-severity" className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]">
                Severity
              </label>
              <select
                id="bug-severity"
                value={severity}
                onChange={(event) =>
                  setSeverity(event.target.value as BugSeverity)
                }
                disabled={isSubmitting}
                className="flex h-10 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--paper-bright)] px-3 py-2 text-sm text-[var(--brown)] focus-visible:border-[var(--gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]/35 disabled:opacity-50"
              >
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="bug-status" className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]">
                Status
              </label>
              <select
                id="bug-status"
                value={status}
                onChange={(event) => setStatus(event.target.value as BugStatus)}
                disabled={isSubmitting}
                className="flex h-10 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--paper-bright)] px-3 py-2 text-sm text-[var(--brown)] focus-visible:border-[var(--gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]/35 disabled:opacity-50"
              >
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="bug-test-case" className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]">
              Linked Test Case
            </label>
            <select
              id="bug-test-case"
              value={testCaseId}
              onChange={(event) => setTestCaseId(event.target.value)}
              disabled={isSubmitting}
              className="flex h-10 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--paper-bright)] px-3 py-2 text-sm text-[var(--brown)] focus-visible:border-[var(--gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]/35 disabled:opacity-50"
            >
              <option value="">No linked test case</option>
              {testCases.map((testCase) => (
                <option key={testCase.id} value={testCase.id}>
                  {testCase.title}
                </option>
              ))}
            </select>
            {fieldErrors.test_case_id && (
              <p className="text-xs text-[#8f3d36]">
                {fieldErrors.test_case_id}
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
                "Log Bug"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
