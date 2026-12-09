import type {
  TestCaseCategory,
  TestCasePriority,
  TestExecutionStatus,
} from "@/lib/validations/test-case";
import {
  categoryLabels,
  executionStatusLabels,
  priorityLabels,
} from "@/lib/test-cases/labels";

const badgeBase =
  "inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-medium";

const priorityStyles: Record<TestCasePriority, string> = {
  critical: "bg-destructive/10 text-destructive",
  high: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  medium: "bg-primary/10 text-primary",
  low: "bg-muted text-muted-foreground",
};

const statusStyles: Record<TestExecutionStatus, string> = {
  passed: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  failed: "bg-destructive/10 text-destructive",
  blocked: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
};

export function PriorityBadge({ priority }: { priority: TestCasePriority }) {
  return (
    <span className={`${badgeBase} ${priorityStyles[priority]}`}>
      {priorityLabels[priority]}
    </span>
  );
}

export function CategoryBadge({ category }: { category: TestCaseCategory }) {
  return (
    <span className={`${badgeBase} bg-muted text-muted-foreground`}>
      {categoryLabels[category]}
    </span>
  );
}

export function ExecutionStatusBadge({
  status,
}: {
  status: TestExecutionStatus | null;
}) {
  if (!status) {
    return (
      <span className={`${badgeBase} bg-muted text-muted-foreground`}>
        Not executed
      </span>
    );
  }

  return (
    <span className={`${badgeBase} ${statusStyles[status]}`}>
      {executionStatusLabels[status]}
    </span>
  );
}
