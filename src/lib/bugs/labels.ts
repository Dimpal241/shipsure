import type { BugSeverity, BugStatus } from "@/lib/validations/bug";

export const bugSeverityLabels: Record<BugSeverity, string> = {
  critical: "Critical",
  high: "High",
  medium: "Medium",
  low: "Low",
};

export const bugStatusLabels: Record<BugStatus, string> = {
  open: "Open",
  in_progress: "In Progress",
  resolved: "Resolved",
  closed: "Closed",
};

export const bugSeverityBadgeClasses: Record<BugSeverity, string> = {
  critical: "tone-critical",
  high: "tone-terracotta",
  medium: "tone-warning",
  low: "tone-success",
};

export const bugStatusBadgeClasses: Record<BugStatus, string> = {
  open: "tone-critical",
  in_progress: "tone-burgundy",
  resolved: "tone-success",
  closed: "tone-muted",
};
