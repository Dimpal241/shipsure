import type {
  TestCaseCategory,
  TestCasePriority,
  TestExecutionStatus,
} from "@/lib/validations/test-case";

export const priorityLabels: Record<TestCasePriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical",
};

export const prioritySortOrder: Record<TestCasePriority, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export const categoryLabels: Record<TestCaseCategory, string> = {
  functional: "Functional",
  ui: "UI",
  integration: "Integration",
  performance: "Performance",
  security: "Security",
  other: "Other",
};

export const executionStatusLabels: Record<TestExecutionStatus, string> = {
  passed: "Passed",
  failed: "Failed",
  blocked: "Blocked",
};

export function formatDateTimeUtc(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(new Date(iso));
}
