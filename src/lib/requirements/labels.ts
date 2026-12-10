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
  low: "tone-muted",
  medium: "tone-warning",
  high: "tone-critical",
};
