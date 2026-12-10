import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import {
  buildQualityAnalysisInput,
  buildQualityPrompt,
  generateQualityAnalysis,
  parseQualityAnalysisResponse,
} from "../src/lib/ai/quality-intelligence.ts";
import {
  buildReadinessReportHtml,
  buildReportHtmlFromReadiness,
} from "../src/lib/readiness/report-html.ts";
import {
  computeReleaseReadiness,
  parseReadinessSnapshot,
  toReadinessSnapshot,
  type ReadinessBugInput,
  type ReadinessExecutionInput,
  type ReadinessInput,
} from "../src/lib/readiness/engine.ts";
import { aiQualityResponseSchema } from "../src/lib/validations/quality.ts";

const repoRoot = process.cwd();

function readSource(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), "utf8");
}

function input(overrides: Partial<ReadinessInput> = {}): ReadinessInput {
  return {
    projectName: "Readiness App",
    requirements: [{ id: "req-1" }],
    testCases: [{ id: "tc-1", requirement_id: "req-1" }],
    executions: [
      { id: "exec-1", test_case_id: "tc-1", status: "passed", executed_at: "2026-12-01T10:00:00Z" },
    ],
    bugs: [],
    ...overrides,
  };
}

function bug(severity: ReadinessBugInput["severity"], status: ReadinessBugInput["status"]): ReadinessBugInput {
  return { severity, status };
}

const VALID_ANALYSIS_JSON = JSON.stringify({
  analysis: {
    summary: "Quality is acceptable but coverage gaps remain.",
    risks: [
      { title: "Regression risk", severity: "high", description: "Login paths are untested." },
    ],
    missing_coverage: ["Password reset flow"],
    recurring_failures: ["Checkout intermittently fails"],
    recommendations: [
      { title: "Add auth tests", description: "Cover login and reset flows.", priority: "high" },
    ],
  },
});

test("critical unresolved bug forces NO_GO even with perfect metrics", () => {
  const result = computeReleaseReadiness(
    input({ bugs: [bug("critical", "open")] })
  );

  assert.equal(result.coveragePercent, 100);
  assert.equal(result.passRate, 100);
  assert.equal(result.decision, "NO_GO");
  assert.ok(result.blockingReasons.some((reason) => /critical/i.test(reason)));
});

test("resolved critical bug does not block a GO decision", () => {
  const result = computeReleaseReadiness(
    input({ bugs: [bug("critical", "resolved"), bug("high", "closed")] })
  );

  assert.equal(result.decision, "GO");
  assert.equal(result.score, 100);
  assert.deepEqual(result.blockingReasons, []);
});

test("in-progress critical bugs still block release", () => {
  const result = computeReleaseReadiness(
    input({ bugs: [bug("critical", "in_progress")] })
  );

  assert.equal(result.counts.criticalUnresolvedBugs, 1);
  assert.equal(result.decision, "NO_GO");
});

test("clean project with full coverage and passing executions is GO", () => {
  const result = computeReleaseReadiness(input());

  assert.equal(result.decision, "GO");
  assert.equal(result.score, 100);
  assert.equal(result.threshold, 70);
});

test("missing requirements and executions yield null metrics with reasons", () => {
  const result = computeReleaseReadiness(
    input({ requirements: [], testCases: [], executions: [] })
  );

  assert.equal(result.coveragePercent, null);
  assert.equal(result.passRate, null);
  assert.equal(result.score, 20);
  assert.equal(result.decision, "NO_GO");
  assert.ok(
    result.blockingReasons.some((reason) => /requirements/i.test(reason))
  );
  assert.ok(
    result.blockingReasons.some((reason) => /executions/i.test(reason))
  );
});

test("latest execution wins regardless of ordering", () => {
  const latestPassed = computeReleaseReadiness(
    input({
      executions: [
        { id: "e1", test_case_id: "tc-1", status: "failed", executed_at: "2026-12-01T10:00:00Z" },
        { id: "e2", test_case_id: "tc-1", status: "passed", executed_at: "2026-12-02T10:00:00Z" },
      ],
    })
  );
  assert.equal(latestPassed.counts.passedTestCases, 1);
  assert.equal(latestPassed.counts.failedTestCases, 0);

  const latestFailed = computeReleaseReadiness(
    input({
      executions: [
        { id: "e1", test_case_id: "tc-1", status: "passed", executed_at: "2026-12-01T10:00:00Z" },
        { id: "e2", test_case_id: "tc-1", status: "failed", executed_at: "2026-12-02T10:00:00Z" },
      ],
    })
  );
  assert.equal(latestFailed.counts.failedTestCases, 1);
});

test("executions with identical timestamps tie-break by ID", () => {
  const executions: ReadinessExecutionInput[] = [
    { id: "aaa", test_case_id: "tc-1", status: "passed", executed_at: "2026-12-01T10:00:00Z" },
    { id: "bbb", test_case_id: "tc-1", status: "failed", executed_at: "2026-12-01T10:00:00Z" },
  ];
  const result = computeReleaseReadiness(input({ executions }));

  assert.equal(result.counts.failedTestCases, 1);
  assert.equal(result.counts.passedTestCases, 0);
});

test("bug penalty is capped at 20 points", () => {
  const result = computeReleaseReadiness(
    input({ bugs: [bug("critical", "open"), bug("critical", "open")] })
  );

  assert.equal(result.factors[2].points, 0);
  assert.equal(result.score, 80);
});

test("score exactly at threshold is GO, one point below is NO_GO", () => {
  const fourCases = Array.from({ length: 4 }, (_, index) => ({
    id: `tc-${index + 1}`,
    requirement_id: "req-1",
  }));
  const mediumBugs = Array.from({ length: 10 }, () => bug("medium", "open"));

  // 100% coverage (40) + 75% pass rate (30) + 0 bug points = 70.
  const atThreshold = computeReleaseReadiness(
    input({
      testCases: fourCases,
      executions: fourCases.map((testCase, index) => ({
        id: `e-${index}`,
        test_case_id: testCase.id,
        status: index < 3 ? ("passed" as const) : ("failed" as const),
        executed_at: "2026-12-01T10:00:00Z",
      })),
      bugs: mediumBugs,
    })
  );
  assert.equal(atThreshold.score, 70);
  assert.equal(atThreshold.decision, "GO");

  const twentyFiveCases = Array.from({ length: 25 }, (_, index) => ({
    id: `tc-${index + 1}`,
    requirement_id: "req-1",
  }));
  const belowThreshold = computeReleaseReadiness(
    input({
      testCases: twentyFiveCases,
      executions: twentyFiveCases.map((testCase, index) => ({
        id: `e-${index}`,
        test_case_id: testCase.id,
        status: index < 18 ? ("passed" as const) : ("failed" as const),
        executed_at: "2026-12-01T10:00:00Z",
      })),
      bugs: mediumBugs,
    })
  );
  assert.equal(belowThreshold.score, 69);
  assert.equal(belowThreshold.decision, "NO_GO");
});

test("uncovered and not-executed test cases are counted correctly", () => {
  const result = computeReleaseReadiness(
    input({
      requirements: [{ id: "req-1" }, { id: "req-2" }],
      testCases: [
        { id: "tc-1", requirement_id: "req-1" },
        { id: "tc-2", requirement_id: null },
      ],
    })
  );

  assert.equal(result.coveragePercent, 50);
  assert.equal(result.counts.uncoveredRequirements, 1);
  assert.equal(result.counts.notExecutedTestCases, 1);
  assert.equal(result.counts.executedTestCases, 1);
});

test("factors expose N/A percentages and points sum to the score", () => {
  const result = computeReleaseReadiness(
    input({ requirements: [], testCases: [], executions: [] })
  );

  assert.equal(result.factors[0].valuePercent, null);
  assert.equal(result.factors[1].valuePercent, null);
  assert.equal(result.factors[2].valuePercent, null);
  assert.equal(
    result.factors.reduce((sum, factor) => sum + factor.points, 0),
    result.score
  );
});

test("readiness snapshot round-trips through parseReadinessSnapshot", () => {
  const result = computeReleaseReadiness(
    input({ bugs: [bug("high", "open")] })
  );
  const parsed = parseReadinessSnapshot(
    JSON.parse(JSON.stringify(toReadinessSnapshot(result)))
  );

  assert.ok(parsed);
  assert.equal(parsed?.decision, result.decision);
  assert.equal(parsed?.score, result.score);
  assert.equal(parsed?.counts.openBugs, 1);
  assert.equal(parseReadinessSnapshot({ nonsense: true }), null);
});

test("recommendations are produced for problematic projects", () => {
  const result = computeReleaseReadiness(
    input({
      requirements: [{ id: "req-1" }, { id: "req-2" }],
      bugs: [bug("critical", "open"), bug("high", "open")],
    })
  );

  assert.ok(result.recommendations.length > 0);
  assert.ok(
    result.recommendations.some((item) => /critical/i.test(item))
  );
});

test("aiQualityResponseSchema validates and normalizes severity casing", () => {
  const parsed = aiQualityResponseSchema.safeParse({
    analysis: {
      summary: "Looks good.",
      risks: [{ title: "R", severity: "HIGH", description: "D" }],
      recommendations: [{ title: "T", description: "D", priority: "Low" }],
    },
  });

  assert.equal(parsed.success, true);
  if (!parsed.success) return;
  assert.equal(parsed.data.analysis.risks[0].severity, "high");
  assert.equal(parsed.data.analysis.recommendations[0].priority, "low");
  assert.deepEqual(parsed.data.analysis.missing_coverage, []);
  assert.deepEqual(parsed.data.analysis.recurring_failures, []);
});

test("aiQualityResponseSchema rejects invalid severities and oversized summaries", () => {
  assert.equal(
    aiQualityResponseSchema.safeParse({
      analysis: {
        summary: "x",
        risks: [{ title: "R", severity: "critical", description: "D" }],
      },
    }).success,
    false
  );

  assert.equal(
    aiQualityResponseSchema.safeParse({
      analysis: { summary: "x".repeat(1501) },
    }).success,
    false
  );
});

test("parseQualityAnalysisResponse accepts fenced JSON", () => {
  const result = parseQualityAnalysisResponse(
    "```json\n" + VALID_ANALYSIS_JSON + "\n```"
  );

  assert.equal(result.error, null);
  assert.ok(result.analysis);
  assert.equal(result.analysis?.risks[0].severity, "high");
});

test("parseQualityAnalysisResponse rejects invalid JSON and schema mismatches", () => {
  const invalidJson = parseQualityAnalysisResponse("not json at all");
  assert.equal(invalidJson.analysis, null);
  assert.equal(invalidJson.error?.code, "invalid_response");

  const mismatch = parseQualityAnalysisResponse(
    JSON.stringify({ analysis: { risks: [] } })
  );
  assert.equal(mismatch.error?.code, "invalid_response");
});

test("generateQualityAnalysis reports not_configured without an API key", async () => {
  const result = await generateQualityAnalysis(
    buildQualityAnalysisInput(
      {
        project: { id: "p1", name: "App", description: null },
        requirements: [],
        testCases: [],
        executions: [],
        bugs: [],
        reports: [],
        error: null,
      },
      computeReleaseReadiness(input())
    ),
    { config: null }
  );

  assert.equal(result.analysis, null);
  assert.equal(result.error?.code, "not_configured");
});

test("generateQualityAnalysis returns validated analysis from a mocked model", async () => {
  const readiness = computeReleaseReadiness(input({ bugs: [bug("high", "open")] }));
  const analysisInput = buildQualityAnalysisInput(
    {
      project: { id: "p1", name: "Readiness App", description: "Demo" },
      requirements: [{ id: "req-1", title: "Sign in", description: null }],
      testCases: [{ id: "tc-1", title: "Login works", requirement_id: "req-1" }],
      executions: [
        {
          id: "e1",
          test_case_id: "tc-1",
          status: "failed",
          executed_at: "2026-12-01T10:00:00Z",
        },
      ],
      bugs: [
        { id: "b1", title: "Login crash", description: null, severity: "high", status: "open" },
      ],
      reports: [],
      error: null,
    },
    readiness
  );

  let capturedPrompt = "";
  const result = await generateQualityAnalysis(analysisInput, {
    config: { apiKey: "test-key", model: "test-model" },
    generate: async (_config, prompt) => {
      capturedPrompt = prompt;
      return { text: VALID_ANALYSIS_JSON };
    },
  });

  assert.equal(result.error, null);
  assert.ok(result.analysis);
  assert.equal(capturedPrompt.includes(`Decision: ${readiness.decision}`), true);
  assert.equal(
    capturedPrompt.includes("The GO/NO-GO decision is fixed by the deterministic engine"),
    true
  );
  assert.equal(
    "decision" in (result.analysis as Record<string, unknown>),
    false
  );
});

test("generateQualityAnalysis maps rate limits and API errors", async () => {
  const readiness = computeReleaseReadiness(input());
  const analysisInput = buildQualityAnalysisInput(
    {
      project: { id: "p1", name: "App", description: null },
      requirements: [{ id: "req-1", title: "R", description: null }],
      testCases: [],
      executions: [],
      bugs: [],
      reports: [],
      error: null,
    },
    readiness
  );

  const rateLimited = await generateQualityAnalysis(analysisInput, {
    config: { apiKey: "k", model: "m" },
    generate: async () => {
      throw Object.assign(new Error("quota"), { status: 429 });
    },
  });
  assert.equal(rateLimited.error?.code, "rate_limited");

  const overloaded = await generateQualityAnalysis(analysisInput, {
    config: { apiKey: "k", model: "m" },
    generate: async () => {
      throw Object.assign(new Error("This model is currently experiencing high demand."), {
        status: 503,
      });
    },
  });
  assert.equal(overloaded.error?.code, "rate_limited");

  const apiError = await generateQualityAnalysis(analysisInput, {
    config: { apiKey: "k", model: "m" },
    generate: async () => {
      throw new Error("boom");
    },
  });
  assert.equal(apiError.error?.code, "api_error");
});

test("buildQualityAnalysisInput uses latest execution status and open bugs only", () => {
  const snapshot = {
    project: { id: "p1", name: "App", description: null },
    requirements: [{ id: "req-1", title: "R", description: null }],
    testCases: [
      { id: "tc-1", title: "First case", requirement_id: "req-1" },
      { id: "tc-2", title: "Second case", requirement_id: "req-1" },
    ],
    executions: [
      { id: "e1", test_case_id: "tc-1", status: "failed" as const, executed_at: "2026-12-01T10:00:00Z" },
      { id: "e2", test_case_id: "tc-1", status: "passed" as const, executed_at: "2026-12-02T10:00:00Z" },
      { id: "e3", test_case_id: "tc-2", status: "failed" as const, executed_at: "2026-12-01T10:00:00Z" },
    ],
    bugs: [
      { id: "b1", title: "Open bug", description: null, severity: "high" as const, status: "open" as const },
      { id: "b2", title: "Closed bug", description: null, severity: "low" as const, status: "closed" as const },
    ],
    reports: [],
    error: null,
  };

  const analysisInput = buildQualityAnalysisInput(
    snapshot,
    computeReleaseReadiness(input())
  );

  assert.deepEqual(analysisInput.failingTestTitles, ["Second case"]);
  assert.equal(analysisInput.openBugs.length, 1);
  assert.equal(analysisInput.openBugs[0].title, "Open bug");
  assert.equal(analysisInput.requirementTitles[0], "R");
});

test("buildQualityPrompt includes only supplied deterministic numbers", () => {
  const readiness = computeReleaseReadiness(
    input({ bugs: [bug("critical", "open")] })
  );
  const prompt = buildQualityPrompt(
    buildQualityAnalysisInput(
      {
        project: { id: "p1", name: "App", description: null },
        requirements: [{ id: "req-1", title: "R", description: null }],
        testCases: [{ id: "tc-1", title: "T", requirement_id: "req-1" }],
        executions: [],
        bugs: [],
        reports: [],
        error: null,
      },
      readiness
    )
  );

  assert.ok(prompt.includes(`- Decision: ${readiness.decision}`));
  assert.ok(prompt.includes(`- Score: ${readiness.score}/100`));
  assert.ok(prompt.includes("Do not fabricate test results"));
});

test("report HTML escapes untrusted content and embeds the decision", () => {
  const readiness = computeReleaseReadiness(
    input({ projectName: "Readiness App", bugs: [bug("critical", "open")] })
  );
  const html = buildReportHtmlFromReadiness(
    'A"><img src=x onerror=alert(1)>',
    "<script>alert('x')</script>",
    "2026-12-10T00:00:00Z",
    readiness
  );

  assert.ok(html.includes("NO-GO"));
  assert.ok(html.includes(`>${readiness.score}<`));
  assert.equal(html.includes("<script>alert"), false);
  assert.ok(html.includes("&lt;script&gt;"));
  assert.ok(html.includes("Readiness score and decision are computed deterministically"));
});

test("report HTML handles reports without snapshot metrics", () => {
  const html = buildReadinessReportHtml({
    projectName: "Legacy <App>",
    projectDescription: null,
    createdAt: "2026-12-10T00:00:00Z",
    decision: "GO",
    score: 82,
    summary: "All gates passed.",
    recommendations: ["Keep testing <daily>"],
    metricsSnapshot: null,
  });

  assert.ok(html.includes("Legacy &lt;App&gt;"));
  assert.ok(html.includes("No factor data recorded."));
  assert.ok(html.includes("Keep testing &lt;daily&gt;"));
});

test("readiness API routes enforce auth, validation, and ownership", () => {
  const readinessRoute = readSource(
    "src/app/api/projects/[id]/readiness/route.ts"
  );
  assert.ok(readinessRoute.includes("isSupabaseConfigured"));
  assert.ok(readinessRoute.includes("getAuthenticatedUser"));
  assert.ok(readinessRoute.includes("isValidUuid"));
  assert.ok(readinessRoute.includes("getProjectQualitySnapshot"));
  assert.ok(readinessRoute.includes("saveQualityReport"));

  const qualityRoute = readSource(
    "src/app/api/projects/[id]/quality-intelligence/route.ts"
  );
  assert.ok(qualityRoute.includes("export const maxDuration = 60"));
  assert.ok(qualityRoute.includes("getAuthenticatedUser"));
  assert.ok(qualityRoute.includes("generateQualityAnalysis"));

  const readinessPage = readSource(
    "src/app/(dashboard)/projects/[id]/readiness/page.tsx"
  );
  assert.ok(readinessPage.includes('redirect("/login")'));
  assert.ok(readinessPage.includes("computeReleaseReadiness"));

  const reportPage = readSource(
    "src/app/(dashboard)/projects/[id]/readiness/[reportId]/page.tsx"
  );
  assert.ok(reportPage.includes("getOwnedQualityReport"));
  assert.ok(reportPage.includes("notFound()"));
});
