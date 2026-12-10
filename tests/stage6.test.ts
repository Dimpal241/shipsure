import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import {
  computeRequirementCoverage,
  countBugSeverities,
  toSeverityChartData,
} from "../src/lib/analytics/coverage.ts";
import { computeDashboardMetrics } from "../src/lib/dashboard/metrics.ts";
import {
  createBugSchema,
  normalizeBugTestCaseId,
  updateBugSchema,
} from "../src/lib/validations/bug.ts";
import {
  createRequirementSchema,
  updateRequirementSchema,
} from "../src/lib/validations/requirement.ts";

const repoRoot = process.cwd();

function readSource(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), "utf8");
}

const uuidOne = "11111111-1111-4111-8111-111111111111";

test("createRequirementSchema trims input and applies defaults", () => {
  const parsed = createRequirementSchema.safeParse({
    title: "  User can sign in  ",
  });

  assert.equal(parsed.success, true);
  if (!parsed.success) return;
  assert.equal(parsed.data.title, "User can sign in");
  assert.equal(parsed.data.description, "");
  assert.equal(parsed.data.priority, "medium");
});

test("createRequirementSchema rejects empty titles and unsupported priorities", () => {
  assert.equal(createRequirementSchema.safeParse({ title: "   " }).success, false);
  assert.equal(createRequirementSchema.safeParse({ title: "x".repeat(201) }).success, false);
  assert.equal(
    createRequirementSchema.safeParse({ title: "Valid", priority: "critical" })
      .success,
    false
  );
});

test("updateRequirementSchema requires at least one field", () => {
  assert.equal(updateRequirementSchema.safeParse({}).success, false);
  assert.equal(updateRequirementSchema.safeParse({ priority: "high" }).success, true);
});

test("createBugSchema applies defaults and accepts empty or null test case", () => {
  const defaults = createBugSchema.safeParse({ title: "Login fails" });
  assert.equal(defaults.success, true);
  if (defaults.success) {
    assert.equal(defaults.data.severity, "medium");
    assert.equal(defaults.data.status, "open");
    assert.equal(defaults.data.test_case_id, "");
  }

  assert.equal(createBugSchema.safeParse({ title: "Bug", test_case_id: null }).success, true);
  assert.equal(createBugSchema.safeParse({ title: "Bug", test_case_id: uuidOne }).success, true);
});

test("createBugSchema rejects unknown severities and malformed test case ids", () => {
  assert.equal(
    createBugSchema.safeParse({ title: "Bug", severity: "urgent" }).success,
    false
  );
  assert.equal(
    createBugSchema.safeParse({ title: "Bug", status: "reopened" }).success,
    false
  );
  assert.equal(
    createBugSchema.safeParse({ title: "Bug", test_case_id: "not-a-uuid" }).success,
    false
  );
});

test("updateBugSchema requires at least one field", () => {
  assert.equal(updateBugSchema.safeParse({}).success, false);
  assert.equal(updateBugSchema.safeParse({ test_case_id: "" }).success, true);
});

test("normalizeBugTestCaseId maps empty values to null", () => {
  assert.equal(normalizeBugTestCaseId(""), null);
  assert.equal(normalizeBugTestCaseId(null), null);
  assert.equal(normalizeBugTestCaseId(undefined), null);
  assert.equal(normalizeBugTestCaseId(uuidOne), uuidOne);
});

test("computeRequirementCoverage handles empty and partial coverage deterministically", () => {
  assert.deepEqual(computeRequirementCoverage([], []), {
    totalRequirements: 0,
    coveredRequirements: 0,
    uncoveredRequirements: 0,
    coveragePercent: null,
  });

  const coverage = computeRequirementCoverage(
    [{ id: "r1" }, { id: "r2" }, { id: "r3" }, { id: "r4" }],
    [
      { id: "tc1", requirement_id: "r1" },
      { id: "tc2", requirement_id: "r1" },
      { id: "tc3", requirement_id: "r3" },
      { id: "tc4", requirement_id: null },
    ]
  );

  assert.equal(coverage.totalRequirements, 4);
  assert.equal(coverage.coveredRequirements, 2);
  assert.equal(coverage.uncoveredRequirements, 2);
  assert.equal(coverage.coveragePercent, 50);
});

test("computeRequirementCoverage ignores test cases linked to foreign requirements", () => {
  const coverage = computeRequirementCoverage(
    [{ id: "r1" }],
    [{ id: "tc1", requirement_id: "not-in-project" }]
  );

  assert.equal(coverage.coveredRequirements, 0);
  assert.equal(coverage.coveragePercent, 0);
});

test("countBugSeverities and severity chart data stay consistent", () => {
  const counts = countBugSeverities([
    { severity: "critical" },
    { severity: "high" },
    { severity: "high" },
    { severity: "low" },
  ]);

  assert.deepEqual(counts, { critical: 1, high: 2, medium: 0, low: 1 });

  const chart = toSeverityChartData(counts);
  assert.deepEqual(
    chart.map((item) => [item.severity, item.count]),
    [
      ["Critical", 1],
      ["High", 2],
      ["Medium", 0],
      ["Low", 1],
    ]
  );
});

test("computeDashboardMetrics reports requirement coverage and bug severity", () => {
  const metrics = computeDashboardMetrics({
    projects: [],
    testCases: [{ id: "tc1", project_id: "p1", title: "Case", requirement_id: "r1", created_at: "2026-12-01T00:00:00Z" }],
    executions: [],
    bugs: [
      { id: "b1", project_id: "p1", title: "Bug", severity: "critical", status: "open", created_at: "2026-12-01T00:00:00Z" },
    ],
    qualityReports: [],
    requirements: [{ id: "r1" }, { id: "r2" }],
  });

  assert.equal(metrics.totalRequirements, 2);
  assert.equal(metrics.coveredRequirements, 1);
  assert.equal(metrics.requirementCoveragePercent, 50);
  assert.deepEqual(metrics.bugSeverityCounts, {
    critical: 1,
    high: 0,
    medium: 0,
    low: 0,
  });
});

test("computeDashboardMetrics stays backward compatible without requirements input", () => {
  const metrics = computeDashboardMetrics({
    projects: [],
    testCases: [],
    executions: [],
    bugs: [],
    qualityReports: [],
  });

  assert.equal(metrics.totalRequirements, 0);
  assert.equal(metrics.coveredRequirements, 0);
  assert.equal(metrics.requirementCoveragePercent, null);
  assert.deepEqual(metrics.bugSeverityCounts, {
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
  });
});

test("requirement routes enforce configuration, auth, uuid and ownership", () => {
  const collection = readSource(
    "src/app/api/projects/[id]/requirements/route.ts"
  );
  const item = readSource("src/app/api/requirements/[id]/route.ts");

  for (const source of [collection, item]) {
    assert.match(source, /isSupabaseConfigured\(\)/);
    assert.match(source, /getAuthenticatedUser\(\)/);
    assert.match(source, /isValidUuid\(id\)/);
    assert.match(source, /status: 401/);
    assert.match(source, /status: 404/);
    assert.doesNotMatch(source, /SERVICE_ROLE/);
  }

  assert.match(collection, /getOwnedProject\(user\.id, id\)/);
  assert.match(item, /getOwnedRequirement\(user\.id, id\)/);
});

test("bug routes confine linked test cases to the owned project", () => {
  const collection = readSource("src/app/api/projects/[id]/bugs/route.ts");
  const item = readSource("src/app/api/bugs/[id]/route.ts");

  assert.match(collection, /getOwnedProject\(user\.id, id\)/);
  assert.match(collection, /testCaseBelongsToProject\(id, testCaseId\)/);
  assert.match(collection, /status: 201/);

  assert.match(item, /getOwnedBug\(user\.id, id\)/);
  assert.match(item, /testCaseBelongsToProject\(\s*owned\.bug\.project_id/);
  assert.doesNotMatch(collection + item, /SERVICE_ROLE/);
});

test("data access layers verify ownership through the owning project", () => {
  const requirements = readSource("src/lib/supabase/requirements.ts");
  const bugs = readSource("src/lib/supabase/bugs.ts");

  assert.match(requirements, /\.eq\("user_id", userId\)/);
  assert.match(bugs, /\.eq\("user_id", userId\)/);
  assert.doesNotMatch(requirements + bugs, /SERVICE_ROLE/);
});

test("requirements and bugs pages are auth-guarded and wired to their clients", () => {
  const requirementsPage = readSource(
    "src/app/(dashboard)/projects/[id]/requirements/page.tsx"
  );
  const bugsPage = readSource(
    "src/app/(dashboard)/projects/[id]/bugs/page.tsx"
  );

  for (const source of [requirementsPage, bugsPage]) {
    assert.match(source, /getAuthenticatedUser\(\)/);
    assert.match(source, /redirect\("\/login"\)/);
    assert.match(source, /isValidUuid\(id\)/);
    assert.match(source, /getUserProjectById\(user\.id, id\)/);
  }

  assert.match(requirementsPage, /listProjectRequirements\(id\)/);
  assert.match(bugsPage, /listProjectBugs\(id\)/);
});

test("project detail links to requirements and bugs, and analytics charts use Recharts", () => {
  const projectDetail = readSource(
    "src/components/projects/project-detail-client.tsx"
  );
  const charts = readSource("src/components/analytics/coverage-charts.tsx");
  const dashboard = readSource("src/app/(dashboard)/dashboard/page.tsx");

  assert.match(projectDetail, /\/requirements`/);
  assert.match(projectDetail, /\/bugs`/);
  assert.match(projectDetail, /CoverageDonut/);
  assert.match(projectDetail, /BugSeverityChart/);

  assert.match(charts, /from "recharts"/);
  assert.match(charts, /ResponsiveContainer/);
  assert.match(charts, /PieChart/);
  assert.match(charts, /BarChart/);

  assert.match(dashboard, /CoverageDonut/);
  assert.match(dashboard, /ExecutionOutcomeChart/);
});
