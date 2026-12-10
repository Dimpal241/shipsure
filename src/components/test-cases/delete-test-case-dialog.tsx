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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(48,37,34,0.55)] p-4 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-md rounded-2xl border border-[var(--line)] bg-[var(--paper-bright)] p-6 text-[var(--ink)] shadow-[0_40px_80px_-40px_rgba(48,37,34,0.6)] sm:p-7">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#a64d45]/30 text-[#8f3d36]">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <p className="eyebrow">Before you delete</p>
            <h2
              id="delete-test-case-title"
              className="mt-1.5 font-heading text-2xl text-[var(--brown)]"
            >
              Delete Test Case
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-soft)]">
              Are you sure you want to delete{" "}
              <span className="font-medium text-[var(--brown)]">
                {testCase.title}
              </span>
              ? This action cannot be undone.
            </p>
          </div>
        </div>

        {hasHistory && (
          <div
            role="note"
            className="tone-warning mt-4 rounded-lg border border-[#c28a43]/25 p-3 text-sm"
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
            className="tone-critical mt-4 flex items-start gap-2 rounded-lg border border-[#a64d45]/25 p-3 text-sm"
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
