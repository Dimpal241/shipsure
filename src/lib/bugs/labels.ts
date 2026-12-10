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
  critical: "bg-red-500/10 text-red-700 dark:text-red-300",
  high: "bg-orange-500/10 text-orange-700 dark:text-orange-300",
  medium: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  low: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
};

export const bugStatusBadgeClasses: Record<BugStatus, string> = {
  open: "bg-red-500/10 text-red-700 dark:text-red-300",
  in_progress: "bg-blue-500/10 text-blue-700 dark:text-blue-300",
  resolved: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  closed: "bg-muted text-muted-foreground",
};
