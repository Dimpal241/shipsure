"use client";

import { useState } from "react";
import { AlertCircle, AlertTriangle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { BugRecord } from "@/lib/supabase/bugs";

interface DeleteBugDialogProps {
  bug: BugRecord;
  onClose: () => void;
  onDeleted: (bugId: string) => void;
}

export function DeleteBugDialog({ bug, onClose, onDeleted }: DeleteBugDialogProps) {
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  async function handleDelete() {
    setError(null);
    setIsDeleting(true);
    try {
      const response = await fetch(`/api/bugs/${bug.id}`, {
        method: "DELETE",
      });
      const result = (await response.json()) as {
        deleted?: boolean;
        error?: string;
      };

      if (!response.ok || !result.deleted) {
        setError(result.error ?? "Failed to delete bug.");
        return;
      }

      onDeleted(bug.id);
    } catch {
      setError("Network error while deleting bug. Please try again.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-bug-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 text-card-foreground shadow-lg">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h2 id="delete-bug-title" className="text-lg font-semibold">
              Delete Bug
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Are you sure you want to delete{" "}
              <span className="font-medium text-foreground">{bug.title}</span>?
              This action cannot be undone.
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-6 flex items-center justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isDeleting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleDelete}
            disabled={isDeleting}
          >
            {isDeleting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Deleting...
              </>
            ) : (
              "Delete Bug"
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
