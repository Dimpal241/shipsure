import type {
  TestCaseCategory,
  TestCasePriority,
  TestExecutionStatus,
} from "@/lib/validations/test-case";

export interface ProjectRef {
  id: string;
  name: string;
  description?: string | null;
}

export interface RequirementOption {
  id: string;
  title: string;
}

export interface TestCaseRecord {
  id: string;
  project_id: string;
  requirement_id: string | null;
  title: string;
  description: string | null;
  preconditions: string | null;
  steps: unknown;
  expected_result: string;
  priority: TestCasePriority;
  category: TestCaseCategory;
  source: "manual" | "ai";
  created_at: string;
  updated_at: string;
  requirements?: { id: string; title: string } | null;
}

export interface TestExecutionRecord {
  id: string;
  test_case_id: string;
  status: TestExecutionStatus;
  execution_notes: string | null;
  executed_at: string;
  executed_by: string;
}

export interface TestCaseWithLatest extends TestCaseRecord {
  latestExecution: TestExecutionRecord | null;
}

export interface TestCaseMetrics {
  totalTestCases: number;
  executedTestCases: number;
  passedTestCases: number;
  failedTestCases: number;
  blockedTestCases: number;
  notExecutedTestCases: number;
  totalExecutions: number;
  historicalPassed: number;
  historicalFailed: number;
  historicalBlocked: number;
  passRate: number | null;
}

export const emptyTestCaseMetrics: TestCaseMetrics = {
  totalTestCases: 0,
  executedTestCases: 0,
  passedTestCases: 0,
  failedTestCases: 0,
  blockedTestCases: 0,
  notExecutedTestCases: 0,
  totalExecutions: 0,
  historicalPassed: 0,
  historicalFailed: 0,
  historicalBlocked: 0,
  passRate: null,
};

export function normalizeSteps(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter((step): step is string => typeof step === "string")
    .map((step) => step.trim())
    .filter((step) => step.length > 0);
}

/**
 * Returns the most recent execution per test case. Callers may pass rows in any
 * order; on identical timestamps the first encountered record is kept.
 */
export function getLatestExecutionMap(
  executions: TestExecutionRecord[]
): Map<string, TestExecutionRecord> {
  const latest = new Map<string, TestExecutionRecord>();

  for (const execution of executions) {
    const current = latest.get(execution.test_case_id);
    if (
      !current ||
      new Date(execution.executed_at).getTime() >
        new Date(current.executed_at).getTime()
    ) {
      latest.set(execution.test_case_id, execution);
    }
  }

  return latest;
}

/**
 * Current status metrics use the latest execution per test case. Historical
 * execution counts stay separate and never determine "current" pass/fail.
 */
export function computeTestCaseMetrics(
  testCases: Array<{ id: string }>,
  executions: TestExecutionRecord[]
): TestCaseMetrics {
  const latest = getLatestExecutionMap(executions);

  let passedTestCases = 0;
  let failedTestCases = 0;
  let blockedTestCases = 0;
  let notExecutedTestCases = 0;

  for (const testCase of testCases) {
    const latestExecution = latest.get(testCase.id);

    if (!latestExecution) {
      notExecutedTestCases += 1;
    } else if (latestExecution.status === "passed") {
      passedTestCases += 1;
    } else if (latestExecution.status === "failed") {
      failedTestCases += 1;
    } else {
      blockedTestCases += 1;
    }
  }

  const executedTestCases = testCases.length - notExecutedTestCases;

  return {
    totalTestCases: testCases.length,
    executedTestCases,
    passedTestCases,
    failedTestCases,
    blockedTestCases,
    notExecutedTestCases,
    totalExecutions: executions.length,
    historicalPassed: executions.filter((e) => e.status === "passed").length,
    historicalFailed: executions.filter((e) => e.status === "failed").length,
    historicalBlocked: executions.filter((e) => e.status === "blocked").length,
    passRate:
      executedTestCases > 0
        ? Math.round((passedTestCases / executedTestCases) * 100)
        : null,
  };
}
