import { z } from "zod";

export const requirementPriorityValues = ["low", "medium", "high"] as const;
export type RequirementPriority = (typeof requirementPriorityValues)[number];

export const createRequirementSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Requirement title is required.")
    .max(200, "Title must be 200 characters or fewer."),
  description: z
    .string()
    .trim()
    .max(5000, "Description must be 5000 characters or fewer.")
    .optional()
    .default(""),
  priority: z.enum(requirementPriorityValues).optional().default("medium"),
});

export const updateRequirementSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Requirement title cannot be empty.")
      .max(200, "Title must be 200 characters or fewer.")
      .optional(),
    description: z
      .string()
      .trim()
      .max(5000, "Description must be 5000 characters or fewer.")
      .optional(),
    priority: z.enum(requirementPriorityValues).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided to update.",
  });

export type CreateRequirementInput = z.infer<typeof createRequirementSchema>;
export type UpdateRequirementInput = z.infer<typeof updateRequirementSchema>;
