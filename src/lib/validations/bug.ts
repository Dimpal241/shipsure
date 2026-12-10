import { z } from "zod";
import { isValidUuid } from "./project.ts";

export const bugSeverityValues = [
  "critical",
  "high",
  "medium",
  "low",
] as const;
export type BugSeverity = (typeof bugSeverityValues)[number];

export const bugStatusValues = [
  "open",
  "in_progress",
  "resolved",
  "closed",
] as const;
export type BugStatus = (typeof bugStatusValues)[number];

const testCaseIdSchema = z
  .union([
    z.literal(""),
    z.null(),
    z.string().refine(isValidUuid, {
      message: "Test case ID must be a valid UUID.",
    }),
  ])
  .optional();

export const createBugSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Bug title is required.")
    .max(200, "Title must be 200 characters or fewer."),
  description: z
    .string()
    .trim()
    .max(5000, "Description must be 5000 characters or fewer.")
    .optional()
    .default(""),
  severity: z.enum(bugSeverityValues).optional().default("medium"),
  status: z.enum(bugStatusValues).optional().default("open"),
  test_case_id: testCaseIdSchema.default(""),
});

export const updateBugSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Bug title cannot be empty.")
      .max(200, "Title must be 200 characters or fewer.")
      .optional(),
    description: z
      .string()
      .trim()
      .max(5000, "Description must be 5000 characters or fewer.")
      .optional(),
    severity: z.enum(bugSeverityValues).optional(),
    status: z.enum(bugStatusValues).optional(),
    test_case_id: testCaseIdSchema,
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided to update.",
  });

export type CreateBugInput = z.infer<typeof createBugSchema>;
export type UpdateBugInput = z.infer<typeof updateBugSchema>;

export function normalizeBugTestCaseId(
  value: string | null | undefined
): string | null {
  return value ? value : null;
}
