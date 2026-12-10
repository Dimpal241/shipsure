import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import {
  computeTestCaseMetrics,
  getLatestExecutionMap,
  type TestExecutionRecord,
} from "../src/lib/test-cases/metrics.ts";
import { isValidUuid } from "../src/lib/validations/project.ts";
import {
  createTestCaseSchema,
  executionSchema,
  stepsFromText,
  testCaseCategoryOptions,
  testCaseCategoryValues,
  testCasePriorityValues,
  updateTestCaseSchema,
} from "../src/lib/validations/test-case.ts";
import { categoryLabels } from "../src/lib/test-cases/labels.ts";

const repoRoot = process.cwd();

function readSource(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), "utf8");
}

function execution(
  id: string,
  testCaseId: string,
  status: "passed" | "failed" | "blocked",
  executedAt: string
): TestExecutionRecord {
  return {
    id,
    test_case_id: testCaseId,
    status,
    execution_notes: null,
    executed_at: executedAt,
    executed_by: "user-1",
  };
}

test("createTestCaseSchema requires title and expected result", () => {
  const missingTitle = createTestCaseSchema.safeParse({
    expected_result: "User lands on dashboard.",
  });
  assert.equal(missingTitle.success, false);

  const missingExpected = createTestCaseSchema.safeParse({
    title: "Login works",
  });
  assert.equal(missingExpected.success, false);

  const blankExpected = createTestCaseSchema.safeParse({
    title: "Login works",
    expected_result: "   ",
  });
  assert.equal(blankExpected.success, false);
});

test("createTestCaseSchema applies safe defaults", () => {
  const parsed = createTestCaseSchema.safeParse({
    title: "Login works",
    expected_result: "User lands on dashboard.",
  });

  assert.equal(parsed.success, true);
  if (parsed.success) {
    assert.equal(parsed.data.priority, "medium");
    assert.equal(parsed.data.category, "functional");
    assert.deepEqual(parsed.data.steps, []);
    assert.equal(parsed.data.requirement_id, "");
    assert.equal(parsed.data.description, "");
    assert.equal(parsed.data.preconditions, "");
  }
});

test("test case priority and category enums accept Stage 4 values", () => {
  assert.deepEqual([...testCasePriorityValues], [
    "low",
    "medium",
    "high",
    "critical",
  ]);
  assert.deepEqual([...testCaseCategoryValues], [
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
  ]);

  for (const priority of testCasePriorityValues) {
    const parsed = createTestCaseSchema.safeParse({
      title: "Case",
      expected_result: "Outcome",
      priority,
    });
    assert.equal(parsed.success, true, `priority ${priority} should be valid`);
  }

  for (const category of testCaseCategoryValues) {
    const parsed = createTestCaseSchema.safeParse({
      title: "Case",
      expected_result: "Outcome",
      category,
    });
    assert.equal(parsed.success, true, `category ${category} should be valid`);
  }
});

test("UI exposes the six user-facing categories and labels cover every stored value", () => {
  assert.deepEqual([...testCaseCategoryOptions], [
    "functional",
    "negative",
    "boundary",
    "security",
    "performance",
    "ui",
  ]);
  assert.equal(categoryLabels.ui, "Usability");

  for (const category of testCaseCategoryValues) {
    assert.ok(categoryLabels[category], `missing label for ${category}`);
  }
});

test("createTestCaseSchema rejects invalid priority, category, and UUID", () => {
  const badPriority = createTestCaseSchema.safeParse({
    title: "Case",
    expected_result: "Outcome",
    priority: "urgent",
  });
  assert.equal(badPriority.success, false);

  const badCategory = createTestCaseSchema.safeParse({
    title: "Case",
    expected_result: "Outcome",
    category: "smoke",
  });
  assert.equal(badCategory.success, false);

  const badUuid = createTestCaseSchema.safeParse({
    title: "Case",
    expected_result: "Outcome",
    requirement_id: "not-a-uuid",
  });
  assert.equal(badUuid.success, false);

  const validUuid = createTestCaseSchema.safeParse({
    title: "Case",
    expected_result: "Outcome",
    requirement_id: "550e8400-e29b-41d4-a716-446655440000",
  });
  assert.equal(validUuid.success, true);
});

test("updateTestCaseSchema rejects empty updates and accepts partial changes", () => {
  assert.equal(updateTestCaseSchema.safeParse({}).success, false);

  assert.equal(
    updateTestCaseSchema.safeParse({ priority: "critical" }).success,
    true
  );
  assert.equal(
    updateTestCaseSchema.safeParse({ requirement_id: null }).success,
    true
  );
  assert.equal(
    updateTestCaseSchema.safeParse({ expected_result: "  " }).success,
    false
  );
});

test("executionSchema accepts only passed, failed, or blocked", () => {
  for (const status of ["passed", "failed", "blocked"] as const) {
    const parsed = executionSchema.safeParse({ status });
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.notes, "");
    }
  }

  assert.equal(executionSchema.safeParse({ status: "skipped" }).success, false);
  assert.equal(executionSchema.safeParse({}).success, false);
  assert.equal(
    executionSchema.safeParse({ status: "passed", notes: "x".repeat(2001) })
      .success,
    false
  );
});

test("stepsFromText splits, trims, and drops empty lines", () => {
  assert.deepEqual(
    stepsFromText("  Open page \n\n Enter password\r\nSubmit  \n"),
    ["Open page", "Enter password", "Submit"]
  );
});

test("isValidUuid rejects malformed test case IDs", () => {
  assert.equal(isValidUuid("550e8400-e29b-41d4-a716-446655440000"), true);
  assert.equal(isValidUuid("test-case-1"), false);
});

test("getLatestExecutionMap picks the newest execution per test case", () => {
  const executions = [
    execution("e1", "tc1", "failed", "2026-12-10T10:00:00Z"),
    execution("e2", "tc1", "passed", "2026-12-10T12:00:00Z"),
    execution("e3", "tc2", "blocked", "2026-12-10T09:00:00Z"),
  ];

  const latest = getLatestExecutionMap(executions);
  assert.equal(latest.get("tc1")?.id, "e2");
  assert.equal(latest.get("tc2")?.id, "e3");
  assert.equal(latest.get("tc3"), undefined);
});

test("current metrics use the latest status, not historical executions", () => {
  const testCases = [{ id: "tc1" }, { id: "tc2" }, { id: "tc3" }];
  const executions = [
    execution("e1", "tc1", "passed", "2026-12-10T08:00:00Z"),
    execution("e2", "tc1", "passed", "2026-12-10T09:00:00Z"),
    execution("e3", "tc1", "failed", "2026-12-10T10:00:00Z"),
    execution("e4", "tc2", "blocked", "2026-12-10T11:00:00Z"),
  ];

  const metrics = computeTestCaseMetrics(testCases, executions);

  assert.equal(metrics.totalTestCases, 3);
  assert.equal(metrics.executedTestCases, 2);
  assert.equal(metrics.passedTestCases, 0);
  assert.equal(metrics.failedTestCases, 1);
  assert.equal(metrics.blockedTestCases, 1);
  assert.equal(metrics.notExecutedTestCases, 1);
  assert.equal(metrics.totalExecutions, 4);
  assert.equal(metrics.historicalPassed, 2);
  assert.equal(metrics.historicalFailed, 1);
  assert.equal(metrics.historicalBlocked, 1);
  assert.equal(metrics.passRate, 0);
});

test("pass rate is computed over executed test cases only", () => {
  const partial = computeTestCaseMetrics(
    [{ id: "tc1" }, { id: "tc2" }],
    [execution("e1", "tc1", "passed", "2026-12-10T10:00:00Z")]
  );
  assert.equal(partial.passRate, 100);
  assert.equal(partial.notExecutedTestCases, 1);

  const mixed = computeTestCaseMetrics(
    [{ id: "tc1" }, { id: "tc2" }, { id: "tc3" }],
    [
      execution("e1", "tc1", "passed", "2026-12-10T10:00:00Z"),
      execution("e2", "tc2", "failed", "2026-12-10T11:00:00Z"),
      execution("e3", "tc3", "blocked", "2026-12-10T12:00:00Z"),
    ]
  );
  assert.equal(mixed.passRate, 33);
});

test("empty metrics avoid fabricated values", () => {
  const metrics = computeTestCaseMetrics([], []);
  assert.equal(metrics.totalTestCases, 0);
  assert.equal(metrics.totalExecutions, 0);
  assert.equal(metrics.notExecutedTestCases, 0);
  assert.equal(metrics.passRate, null);
});

test("execution history is preserved when a test case is re-executed", () => {
  const history = [
    execution("e1", "tc1", "passed", "2026-12-09T10:00:00Z"),
    execution("e2", "tc1", "failed", "2026-12-10T10:00:00Z"),
  ];

  const metrics = computeTestCaseMetrics([{ id: "tc1" }], history);

  assert.equal(history.length, 2);
  assert.equal(metrics.totalExecutions, 2);
  assert.equal(metrics.historicalPassed, 1);
  assert.equal(metrics.historicalFailed, 1);
  assert.equal(metrics.failedTestCases, 1);
  assert.equal(metrics.passedTestCases, 0);
});

test("execution API is append-only and derives the user from the session", () => {
  const executionsRoute = readSource(
    "src/app/api/test-cases/[id]/executions/route.ts"
  );

  assert.match(executionsRoute, /getAuthenticatedUser/);
  assert.match(executionsRoute, /\.insert\(/);
  assert.match(executionsRoute, /executed_by: user\.id/);
  assert.doesNotMatch(executionsRoute, /\.update\(/);
  assert.doesNotMatch(executionsRoute, /\.delete\(/);
  assert.doesNotMatch(executionsRoute, /export async function (PATCH|PUT|DELETE)/);
});

test("execution RLS policies remain SELECT + INSERT only", () => {
  const schema = readSource("supabase/schema.sql");

  assert.match(schema, /CREATE POLICY "test_executions_select_own"/);
  assert.match(schema, /CREATE POLICY "test_executions_insert_own"/);
  assert.doesNotMatch(
    schema,
    /CREATE POLICY "test_executions_update_own"/
  );
  assert.doesNotMatch(
    schema,
    /CREATE POLICY "test_executions_delete_own"/
  );
});

test("test case API routes require auth and verify ownership", () => {
  const projectRoute = readSource(
    "src/app/api/projects/[id]/test-cases/route.ts"
  );
  const testCaseRoute = readSource("src/app/api/test-cases/[id]/route.ts");
  const testCaseLib = readSource("src/lib/supabase/test-cases.ts");

  assert.match(projectRoute, /getAuthenticatedUser/);
  assert.match(projectRoute, /getOwnedProject\(user\.id, id\)/);
  assert.match(testCaseRoute, /getOwnedTestCase\(user\.id, id\)/);
  assert.match(testCaseRoute, /countTestCaseExecutions/);
  assert.match(testCaseLib, /\.eq\("user_id", userId\)/);
});

test("delete is blocked while execution history exists", () => {
  const testCaseRoute = readSource("src/app/api/test-cases/[id]/route.ts");

  assert.match(testCaseRoute, /executions\.count > 0/);
  assert.match(testCaseRoute, /append-only/);
  assert.match(testCaseRoute, /status: 409/);
});

test("schema and migrations allow all category values and keep legacy ones", () => {
  const schema = readSource("supabase/schema.sql");
  const stage4Migration = readSource(
    "supabase/migrations/20261210_stage4_expand_test_case_enums.sql"
  );
  const stage5Migration = readSource(
    "supabase/migrations/20261210_stage5_expand_test_case_categories.sql"
  );

  const allCategories = [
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
  ];

  for (const source of [schema, stage5Migration]) {
    for (const category of allCategories) {
      assert.match(source, new RegExp(`'${category}'`));
    }
  }
  assert.match(schema, /'critical'/);

  for (const category of [
    "integration",
    "performance",
    "security",
    "other",
    "api",
    "edge_case",
  ]) {
    assert.match(stage4Migration, new RegExp(`'${category}'`));
  }

  for (const migration of [stage4Migration, stage5Migration]) {
    assert.doesNotMatch(migration, /DELETE FROM/i);
    assert.doesNotMatch(migration, /UPDATE public\.test_cases/i);
    assert.doesNotMatch(migration, /ALTER TABLE public\.(?!test_cases)/);
  }
});
