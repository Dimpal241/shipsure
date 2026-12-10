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
  "inline-flex shrink-0 items-center rounded-full border border-black/[0.04] px-2.5 py-0.5 text-[11px] font-medium";

const priorityStyles: Record<TestCasePriority, string> = {
  critical: "tone-critical",
  high: "tone-warning",
  medium: "tone-burgundy",
  low: "tone-muted",
};

const statusStyles: Record<TestExecutionStatus, string> = {
  passed: "tone-success",
  failed: "tone-critical",
  blocked: "tone-warning",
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
    <span className={`${badgeBase} tone-muted`}>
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
      <span className={`${badgeBase} tone-muted`}>Not executed</span>
    );
  }

  return (
    <span className={`${badgeBase} ${statusStyles[status]}`}>
      {executionStatusLabels[status]}
    </span>
  );
}
