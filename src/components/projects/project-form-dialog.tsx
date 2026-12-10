"use client";

import { useState } from "react";
import { AlertCircle, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ProjectRecord } from "@/lib/dashboard/metrics";
import {
  createProjectSchema,
  type ProjectStatus,
  updateProjectSchema,
} from "@/lib/validations/project";

interface ProjectFormDialogProps {
  mode: "create" | "edit";
  initialProject?: ProjectRecord;
  onClose: () => void;
  onSuccess: (project: ProjectRecord) => void;
}

export function ProjectFormDialog({
  mode,
  initialProject,
  onClose,
  onSuccess,
}: ProjectFormDialogProps) {
  const isEdit = mode === "edit";

  const [name, setName] = useState(initialProject?.name ?? "");
  const [description, setDescription] = useState(
    initialProject?.description ?? ""
  );
  const [appUrl, setAppUrl] = useState(initialProject?.app_url ?? "");
  const [status, setStatus] = useState<ProjectStatus>(
    initialProject?.status ?? "active"
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);

    const payload = {
      name,
      description,
      app_url: appUrl,
      status,
    };

    const parsed = isEdit
      ? updateProjectSchema.safeParse(payload)
      : createProjectSchema.safeParse(payload);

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
        ? `/api/projects/${initialProject?.id}`
        : "/api/projects";
      const response = await fetch(endpoint, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const result = (await response.json()) as {
        project?: ProjectRecord;
        error?: string;
      };

      if (!response.ok || !result.project) {
        setFormError(result.error ?? "Failed to save project.");
        return;
      }

      onSuccess(result.project);
    } catch {
      setFormError("Network error while saving project. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(48,37,34,0.55)] p-4 backdrop-blur-[2px]"
    >
      <div className="max-h-[calc(100vh-2rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-[var(--line)] bg-[var(--paper-bright)] p-6 text-[var(--ink)] shadow-[0_40px_80px_-40px_rgba(48,37,34,0.6)] sm:p-7">
        <div className="mb-5 flex items-start justify-between">
          <div>
            <p className="eyebrow">{isEdit ? "Revise entry" : "New entry"}</p>
            <h2
              id="project-dialog-title"
              className="mt-1.5 font-heading text-2xl text-[var(--brown)]"
            >
              {isEdit ? "Edit Project" : "Create New Project"}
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
            <label htmlFor="project-name" className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]">
              Project Name <span className="text-[#8f3d36]">*</span>
            </label>
            <input
              id="project-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. ShipSure Web App"
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.name)}
              className="flex h-10 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--paper-bright)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-soft)]/70 focus-visible:border-[var(--gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]/35 disabled:opacity-50"
            />
            {fieldErrors.name && (
              <p className="text-xs text-[#8f3d36]">{fieldErrors.name}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="project-description"
              className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]"
            >
              Description
            </label>
            <textarea
              id="project-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief overview of what this application does..."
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
            <label htmlFor="project-app-url" className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]">
              Application URL
            </label>
            <input
              id="project-app-url"
              type="url"
              value={appUrl}
              onChange={(e) => setAppUrl(e.target.value)}
              placeholder="https://app.example.com"
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.app_url)}
              className="flex h-10 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--paper-bright)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-soft)]/70 focus-visible:border-[var(--gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]/35 disabled:opacity-50"
            />
            {fieldErrors.app_url && (
              <p className="text-xs text-[#8f3d36]">{fieldErrors.app_url}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="project-status" className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]">
              Status
            </label>
            <select
              id="project-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as ProjectStatus)}
              disabled={isSubmitting}
              className="flex h-10 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--paper-bright)] px-3 py-2 text-sm text-[var(--brown)] focus-visible:border-[var(--gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]/35 disabled:opacity-50"
            >
              <option value="active">Active</option>
              <option value="archived">Archived</option>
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
                "Create Project"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
