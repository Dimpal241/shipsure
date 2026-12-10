import { z } from "zod";
import { isValidUuid } from "./project.ts";

export const testCasePriorityValues = [
  "low",
  "medium",
  "high",
  "critical",
] as const;
export type TestCasePriority = (typeof testCasePriorityValues)[number];

export const testCaseCategoryValues = [
  "functional",
  "negative",
  "boundary",
  "security",
  "performance",
  "ui",
  "integration",
  "edge_case",
  "other",
  "api",
] as const;
export type TestCaseCategory = (typeof testCaseCategoryValues)[number];

/** Categories offered in the UI. Legacy values remain valid for stored rows. */
export const testCaseCategoryOptions: readonly TestCaseCategory[] = [
  "functional",
  "negative",
  "boundary",
  "security",
  "performance",
  "ui",
];

export const testExecutionStatusValues = [
  "passed",
  "failed",
  "blocked",
] as const;
export type TestExecutionStatus = (typeof testExecutionStatusValues)[number];

const requirementIdSchema = z
  .union([
    z.literal(""),
    z.null(),
    z.string().refine(isValidUuid, {
      message: "Requirement ID must be a valid UUID.",
    }),
  ])
  .optional();

const stepsSchema = z
  .array(
    z
      .string()
      .trim()
      .min(1, "Test steps cannot contain empty entries.")
      .max(500, "Each test step must be 500 characters or fewer.")
  )
  .max(50, "A test case can have at most 50 steps.");

export const createTestCaseSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Test case title is required.")
    .max(200, "Title must be 200 characters or fewer."),
  description: z
    .string()
    .trim()
    .max(5000, "Description must be 5000 characters or fewer.")
    .optional()
    .default(""),
  preconditions: z
    .string()
    .trim()
    .max(5000, "Preconditions must be 5000 characters or fewer.")
    .optional()
    .default(""),
  steps: stepsSchema.optional().default([]),
  expected_result: z
    .string()
    .trim()
    .min(1, "Expected result is required.")
    .max(5000, "Expected result must be 5000 characters or fewer."),
  priority: z.enum(testCasePriorityValues).optional().default("medium"),
  category: z.enum(testCaseCategoryValues).optional().default("functional"),
  requirement_id: requirementIdSchema.default(""),
});

export const updateTestCaseSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Test case title cannot be empty.")
      .max(200, "Title must be 200 characters or fewer.")
      .optional(),
    description: z
      .string()
      .trim()
      .max(5000, "Description must be 5000 characters or fewer.")
      .optional(),
    preconditions: z
      .string()
      .trim()
      .max(5000, "Preconditions must be 5000 characters or fewer.")
      .optional(),
    steps: stepsSchema.optional(),
    expected_result: z
      .string()
      .trim()
      .min(1, "Expected result cannot be empty.")
      .max(5000, "Expected result must be 5000 characters or fewer.")
      .optional(),
    priority: z.enum(testCasePriorityValues).optional(),
    category: z.enum(testCaseCategoryValues).optional(),
    requirement_id: requirementIdSchema,
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided to update.",
  });

export const executionSchema = z.object({
  status: z.enum(testExecutionStatusValues),
  notes: z
    .string()
    .trim()
    .max(2000, "Execution notes must be 2000 characters or fewer.")
    .optional()
    .default(""),
});

export type CreateTestCaseInput = z.infer<typeof createTestCaseSchema>;
export type UpdateTestCaseInput = z.infer<typeof updateTestCaseSchema>;
export type ExecutionInput = z.infer<typeof executionSchema>;

export function normalizeRequirementId(
  value: string | null | undefined
): string | null {
  return value ? value : null;
}

export function stepsFromText(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}
