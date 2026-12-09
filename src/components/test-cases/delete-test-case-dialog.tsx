"use client";

import { useState } from "react";
import { AlertCircle, AlertTriangle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface DeleteTestCaseDialogProps {
  testCase: { id: string; title: string };
  executionCount?: number;
  hasExecutionHistory?: boolean;
  onClose: () => void;
  onDeleted: (testCaseId: string) => void;
}

export function DeleteTestCaseDialog({
  testCase,
  executionCount,
  hasExecutionHistory,
  onClose,
  onDeleted,
}: DeleteTestCaseDialogProps) {
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const hasHistory =
    hasExecutionHistory ?? (executionCount !== undefined && executionCount > 0);

  async function handleDelete() {
    setError(null);
    setIsDeleting(true);
    try {
      const response = await fetch(`/api/test-cases/${testCase.id}`, {
        method: "DELETE",
      });
      const result = (await response.json()) as {
        deleted?: boolean;
        error?: string;
      };

      if (!response.ok || !result.deleted) {
        setError(result.error ?? "Failed to delete test case.");
        return;
      }

      onDeleted(testCase.id);
    } catch {
      setError("Network error while deleting test case. Please try again.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-test-case-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 text-card-foreground shadow-lg">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h2 id="delete-test-case-title" className="text-lg font-semibold">
              Delete Test Case
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Are you sure you want to delete{" "}
              <span className="font-medium text-foreground">
                {testCase.title}
              </span>
              ? This action cannot be undone.
            </p>
          </div>
        </div>

        {hasHistory && (
          <div
            role="note"
            className="mt-4 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-300"
          >
            This test case has
            {executionCount !== undefined
              ? ` ${executionCount} execution record${executionCount === 1 ? "" : "s"}`
              : " existing execution records"}
            . Execution history is append-only and is preserved, so this test
            case cannot be deleted.
          </div>
        )}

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
            disabled={isDeleting || hasHistory}
          >
            {isDeleting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Deleting...
              </>
            ) : (
              "Delete Test Case"
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
