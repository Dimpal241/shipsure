"use client";

import { useState } from "react";
import { AlertCircle, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { RequirementWithCoverage } from "@/lib/supabase/requirements";
import {
  createRequirementSchema,
  updateRequirementSchema,
  type RequirementPriority,
} from "@/lib/validations/requirement";

interface RequirementFormDialogProps {
  mode: "create" | "edit";
  projectId: string;
  initialRequirement?: RequirementWithCoverage;
  onClose: () => void;
  onSuccess: (requirement: RequirementWithCoverage) => void;
}

export function RequirementFormDialog({
  mode,
  projectId,
  initialRequirement,
  onClose,
  onSuccess,
}: RequirementFormDialogProps) {
  const isEdit = mode === "edit";

  const [title, setTitle] = useState(initialRequirement?.title ?? "");
  const [description, setDescription] = useState(
    initialRequirement?.description ?? ""
  );
  const [priority, setPriority] = useState<RequirementPriority>(
    initialRequirement?.priority ?? "medium"
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);

    const payload = { title, description, priority };
    const parsed = isEdit
      ? updateRequirementSchema.safeParse(payload)
      : createRequirementSchema.safeParse(payload);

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
        isEdit
          ? `/api/requirements/${initialRequirement?.id}`
          : `/api/projects/${projectId}/requirements`,
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(parsed.data),
        }
      );

      const result = (await response.json()) as {
        requirement?: RequirementWithCoverage;
        error?: string;
      };

      if (!response.ok || !result.requirement) {
        setFormError(result.error ?? "Failed to save requirement.");
        return;
      }

      onSuccess({
        ...result.requirement,
        test_case_count:
          result.requirement.test_case_count ??
          initialRequirement?.test_case_count ??
          0,
      });
    } catch {
      setFormError("Network error while saving requirement. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="requirement-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="w-full max-w-lg rounded-xl border border-border bg-card p-6 text-card-foreground shadow-lg">
        <div className="mb-5 flex items-center justify-between">
          <h2 id="requirement-dialog-title" className="text-lg font-semibold">
            {isEdit ? "Edit Requirement" : "New Requirement"}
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
            <label htmlFor="requirement-title" className="text-sm font-medium">
              Title <span className="text-destructive">*</span>
            </label>
            <input
              id="requirement-title"
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. User can export the readiness report as PDF"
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
              htmlFor="requirement-description"
              className="text-sm font-medium"
            >
              Description
            </label>
            <textarea
              id="requirement-description"
              rows={4}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Describe the expected behavior and acceptance criteria..."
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
              htmlFor="requirement-priority"
              className="text-sm font-medium"
            >
              Priority
            </label>
            <select
              id="requirement-priority"
              value={priority}
              onChange={(event) =>
                setPriority(event.target.value as RequirementPriority)
              }
              disabled={isSubmitting}
              className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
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
                "Create Requirement"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
