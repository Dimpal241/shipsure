import type { RequirementPriority } from "@/lib/validations/requirement";

export const requirementPriorityLabels: Record<RequirementPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

export const requirementPriorityBadgeClasses: Record<
  RequirementPriority,
  string
> = {
  low: "bg-slate-500/10 text-slate-600 dark:text-slate-300",
  medium: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  high: "bg-red-500/10 text-red-700 dark:text-red-300",
};
