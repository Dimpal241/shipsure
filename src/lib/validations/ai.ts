import { z } from "zod";
import { isValidUuid } from "./project.ts";
import {
  createTestCaseSchema,
  testCaseCategoryValues,
  testCasePriorityValues,
  type TestCaseCategory,
  type TestCasePriority,
} from "./test-case.ts";

export interface GeneratedTestCaseDraft {
  title: string;
  description: string;
  preconditions: string;
  steps: string[];
  expected_result: string;
  priority: TestCasePriority;
  category: TestCaseCategory;
  requirement_id: string | null;
}

export function normalizeGeneratedCategory(value: string): string {
  const normalized = value.trim().toLowerCase().replace(/[\s-]+/g, "_");

  if (normalized === "usability" || normalized === "ui") {
    return "ui";
  }
  if (
    normalized === "edge_case" ||
    normalized === "edgecase" ||
    normalized === "edge_cases" ||
    normalized === "edge"
  ) {
    return "boundary";
  }

  return normalized;
}

export function normalizeGeneratedPriority(value: string): string {
  return value.trim().toLowerCase();
}

const generatedCategoryField = z.preprocess(
  (value) =>
    typeof value === "string" ? normalizeGeneratedCategory(value) : value,
  z.enum(testCaseCategoryValues)
);

const generatedPriorityField = z.preprocess(
  (value) =>
    typeof value === "string" ? normalizeGeneratedPriority(value) : value,
  z.enum(testCasePriorityValues)
);

/**
 * Shape of a single test case returned by Gemini. Generated text is validated
 * before it reaches the frontend or the database.
 */
export const aiGeneratedTestCaseSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Generated title is required.")
    .max(200, "Generated title must be 200 characters or fewer."),
  description: z
    .string()
    .trim()
    .max(5000, "Generated description must be 5000 characters or fewer.")
    .optional()
    .default(""),
  preconditions: z
    .string()
    .trim()
    .max(5000, "Generated preconditions must be 5000 characters or fewer.")
    .optional()
    .default(""),
  steps: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Generated steps cannot contain empty entries.")
        .max(500, "Each generated step must be 500 characters or fewer.")
    )
    .min(1, "A generated test case must have at least one step.")
    .max(50, "A generated test case can have at most 50 steps."),
  expected_result: z
    .string()
    .trim()
    .min(1, "Generated expected result is required.")
    .max(5000, "Generated expected result must be 5000 characters or fewer."),
  priority: generatedPriorityField,
  category: generatedCategoryField,
  requirement_index: z.preprocess(
    (value) => (value === null || value === undefined ? 0 : value),
    z.number().int().min(0).max(20)
  ),
});

export const aiGenerationResponseSchema = z.object({
  test_cases: z
    .array(aiGeneratedTestCaseSchema)
    .min(1, "Gemini must return at least one test case.")
    .max(12, "Gemini returned too many test cases."),
  assumptions: z
    .array(z.string().trim().min(1).max(300))
    .max(5)
    .optional()
    .default([]),
});

export const generateTestCasesRequestSchema = z.object({
  context: z
    .string()
    .trim()
    .max(5000, "Context must be 5000 characters or fewer.")
    .optional()
    .default(""),
  instructions: z
    .string()
    .trim()
    .max(2000, "Instructions must be 2000 characters or fewer.")
    .optional()
    .default(""),
  requirementIds: z
    .array(
      z.string().refine(isValidUuid, {
        message: "Requirement IDs must be valid UUIDs.",
      })
    )
    .max(20, "Select at most 20 requirements.")
    .optional()
    .default([]),
  count: z
    .number()
    .int()
    .min(1, "Request at least 1 test case.")
    .max(10, "Request at most 10 test cases.")
    .optional()
    .default(5),
});

export const bulkSaveTestCasesSchema = z.object({
  testCases: z
    .array(createTestCaseSchema)
    .min(1, "Select at least one test case to save.")
    .max(20, "Save at most 20 test cases at once."),
});

export type AiGeneratedTestCase = z.infer<typeof aiGeneratedTestCaseSchema>;
export type GenerateTestCasesRequest = z.infer<
  typeof generateTestCasesRequestSchema
>;

export function toGeneratedDraft(
  testCase: AiGeneratedTestCase,
  requirements: Array<{ id: string }>
): GeneratedTestCaseDraft {
  const index = testCase.requirement_index;
  const requirementId =
    index >= 1 && index <= requirements.length
      ? requirements[index - 1].id
      : null;

  return {
    title: testCase.title,
    description: testCase.description,
    preconditions: testCase.preconditions,
    steps: testCase.steps,
    expected_result: testCase.expected_result,
    priority: testCase.priority,
    category: testCase.category,
    requirement_id: requirementId,
  };
}
