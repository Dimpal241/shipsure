export type ReadinessDecision = "GO" | "NO_GO";
export type ReadinessExecutionStatus = "passed" | "failed" | "blocked";
export type ReadinessBugSeverity = "critical" | "high" | "medium" | "low";
export type ReadinessBugStatus = "open" | "in_progress" | "resolved" | "closed";

export const READINESS_SCORE_THRESHOLD = 70;
export const READINESS_ENGINE_VERSION = 1;

export interface ReadinessRequirementInput {
  id: string;
}

export interface ReadinessTestCaseInput {
  id: string;
  requirement_id: string | null;
}

export interface ReadinessExecutionInput {
  id?: string;
  test_case_id: string;
  status: ReadinessExecutionStatus;
  executed_at: string;
}

export interface ReadinessBugInput {
  id?: string;
  title?: string;
  severity: ReadinessBugSeverity;
  status: ReadinessBugStatus;
}

export interface ReadinessCounts {
  totalRequirements: number;
  coveredRequirements: number;
  uncoveredRequirements: number;
  totalTestCases: number;
  executedTestCases: number;
  passedTestCases: number;
  failedTestCases: number;
  blockedTestCases: number;
  notExecutedTestCases: number;
  totalBugs: number;
  openBugs: number;
  criticalUnresolvedBugs: number;
  highUnresolvedBugs: number;
  mediumUnresolvedBugs: number;
  lowUnresolvedBugs: number;
}

export interface ReadinessFactor {
  key: "coverage" | "executions" | "bugs";
  label: string;
  points: number;
  maxPoints: number;
  valuePercent: number | null;
  detail: string;
}

export interface ReleaseReadiness {
  decision: ReadinessDecision;
  score: number;
  threshold: number;
  coveragePercent: number | null;
  passRate: number | null;
  factors: ReadinessFactor[];
  counts: ReadinessCounts;
  blockingReasons: string[];
  recommendations: string[];
  summary: string;
}

export interface ReadinessInput {
  projectName: string;
  requirements: ReadinessRequirementInput[];
  testCases: ReadinessTestCaseInput[];
  executions: ReadinessExecutionInput[];
  bugs: ReadinessBugInput[];
}

export interface ReadinessMetricsSnapshot {
  version: number;
  threshold: number;
  decision: ReadinessDecision;
  score: number;
  coveragePercent: number | null;
  passRate: number | null;
  counts: ReadinessCounts;
  factors: ReadinessFactor[];
  blockingReasons: string[];
}

function latestStatusByTestCase(
  executions: ReadinessExecutionInput[]
): Map<string, ReadinessExecutionStatus> {
  const ordered = [...executions].sort((a, b) => {
    const timeDelta =
      new Date(a.executed_at).getTime() - new Date(b.executed_at).getTime();
    if (timeDelta !== 0) return timeDelta;
    return (a.id ?? "").localeCompare(b.id ?? "");
  });

  const latest = new Map<string, ReadinessExecutionStatus>();
  for (const execution of ordered) {
    latest.set(execution.test_case_id, execution.status);
  }
  return latest;
}

function isUnresolved(status: ReadinessBugStatus): boolean {
  return status === "open" || status === "in_progress";
}

export function computeReleaseReadiness(input: ReadinessInput): ReleaseReadiness {
  const requirementIds = new Set(input.requirements.map((r) => r.id));
  const linkedRequirementIds = new Set(
    input.testCases
      .map((testCase) => testCase.requirement_id)
      .filter((id): id is string => Boolean(id) && requirementIds.has(id as string))
  );

  const coveredRequirements = input.requirements.filter((requirement) =>
    linkedRequirementIds.has(requirement.id)
  ).length;
  const totalRequirements = input.requirements.length;
  const coveragePercent =
    totalRequirements === 0
      ? null
      : Math.round((coveredRequirements / totalRequirements) * 100);

  const latestStatuses = latestStatusByTestCase(input.executions);
  const applicableTestCases = input.testCases;
  let passedTestCases = 0;
  let failedTestCases = 0;
  let blockedTestCases = 0;

  for (const testCase of applicableTestCases) {
    const status = latestStatuses.get(testCase.id);
    if (status === "passed") passedTestCases += 1;
    if (status === "failed") failedTestCases += 1;
    if (status === "blocked") blockedTestCases += 1;
  }

  const executedTestCases =
    passedTestCases + failedTestCases + blockedTestCases;
  const notExecutedTestCases = applicableTestCases.length - executedTestCases;
  const passRate =
    executedTestCases === 0
      ? null
      : Math.round((passedTestCases / executedTestCases) * 100);

  let openBugs = 0;
  let criticalUnresolvedBugs = 0;
  let highUnresolvedBugs = 0;
  let mediumUnresolvedBugs = 0;
  let lowUnresolvedBugs = 0;

  for (const bug of input.bugs) {
    if (!isUnresolved(bug.status)) continue;
    openBugs += 1;
    if (bug.severity === "critical") criticalUnresolvedBugs += 1;
    if (bug.severity === "high") highUnresolvedBugs += 1;
    if (bug.severity === "medium") mediumUnresolvedBugs += 1;
    if (bug.severity === "low") lowUnresolvedBugs += 1;
  }

  const coveragePoints =
    coveragePercent === null
      ? 0
      : Math.round((coveragePercent / 100) * 40);
  const executionPoints =
    passRate === null ? 0 : Math.round((passRate / 100) * 40);
  const bugPenalty = Math.min(
    20,
    criticalUnresolvedBugs * 20 +
      highUnresolvedBugs * 4 +
      mediumUnresolvedBugs * 2 +
      lowUnresolvedBugs * 1
  );
  const bugPoints = Math.max(0, 20 - bugPenalty);
  const score = coveragePoints + executionPoints + bugPoints;

  const counts: ReadinessCounts = {
    totalRequirements,
    coveredRequirements,
    uncoveredRequirements: totalRequirements - coveredRequirements,
    totalTestCases: applicableTestCases.length,
    executedTestCases,
    passedTestCases,
    failedTestCases,
    blockedTestCases,
    notExecutedTestCases,
    totalBugs: input.bugs.length,
    openBugs,
    criticalUnresolvedBugs,
    highUnresolvedBugs,
    mediumUnresolvedBugs,
    lowUnresolvedBugs,
  };

  const factors: ReadinessFactor[] = [
    {
      key: "coverage",
      label: "Requirement coverage",
      points: coveragePoints,
      maxPoints: 40,
      valuePercent: coveragePercent,
      detail:
        coveragePercent === null
          ? "No requirements defined — coverage is not measurable."
          : `${coveredRequirements} of ${totalRequirements} requirements have linked test cases.`,
    },
    {
      key: "executions",
      label: "Execution pass rate",
      points: executionPoints,
      maxPoints: 40,
      valuePercent: passRate,
      detail:
        passRate === null
          ? "No executions recorded — pass rate is not measurable."
          : `${passedTestCases} passed of ${executedTestCases} executed (${failedTestCases} failed, ${blockedTestCases} blocked).`,
    },
    {
      key: "bugs",
      label: "Open bug burden",
      points: bugPoints,
      maxPoints: 20,
      valuePercent: null,
      detail: `${openBugs} open or in progress, ${criticalUnresolvedBugs} critical.`,
    },
  ];

  const decision: ReadinessDecision =
    criticalUnresolvedBugs > 0 || score < READINESS_SCORE_THRESHOLD
      ? "NO_GO"
      : "GO";

  const blockingReasons: string[] = [];
  if (decision === "NO_GO" && criticalUnresolvedBugs > 0) {
    blockingReasons.push(
      `${criticalUnresolvedBugs} critical bug${
        criticalUnresolvedBugs === 1 ? " is" : "s are"
      } unresolved (open or in progress). Release is blocked until ${
        criticalUnresolvedBugs === 1 ? "it is" : "they are"
      } closed.`
    );
  }
  if (decision === "NO_GO" && coveragePercent === null) {
    blockingReasons.push(
      "No requirements are defined, so requirement coverage cannot be measured."
    );
  } else if (decision === "NO_GO" && coveragePercent !== null && coveragePercent < 50) {
    blockingReasons.push(
      `Requirement coverage is ${coveragePercent}%, below the 50% minimum.`
    );
  }
  if (decision === "NO_GO" && passRate === null) {
    blockingReasons.push(
      "No test executions have been recorded, so execution quality cannot be measured."
    );
  } else if (decision === "NO_GO" && failedTestCases > 0) {
    blockingReasons.push(
      `${failedTestCases} test case${
        failedTestCases === 1 ? " currently fails" : "s currently fail"
      }.`
    );
  }
  if (decision === "NO_GO" && blockedTestCases > 0) {
    blockingReasons.push(
      `${blockedTestCases} test case${
        blockedTestCases === 1 ? " is" : "s are"
      } blocked and cannot be verified.`
    );
  }
  if (decision === "NO_GO" && score < READINESS_SCORE_THRESHOLD) {
    blockingReasons.push(
      `Readiness score ${score} is below the GO threshold of ${READINESS_SCORE_THRESHOLD}.`
    );
  }

  const recommendations: string[] = [];
  if (criticalUnresolvedBugs > 0) {
    recommendations.push(
      "Resolve every critical bug before attempting another release readiness review."
    );
  }
  if (coveragePercent === null) {
    recommendations.push(
      "Create requirements for the project and link test cases so coverage can be measured."
    );
  } else if (counts.uncoveredRequirements > 0) {
    recommendations.push(
      `Add or link test cases for the ${counts.uncoveredRequirements} uncovered requirement${
        counts.uncoveredRequirements === 1 ? "" : "s"
      }.`
    );
  }
  if (notExecutedTestCases > 0) {
    recommendations.push(
      `Execute the ${notExecutedTestCases} test case${
        notExecutedTestCases === 1 ? "" : "s"
      } that have no recorded result.`
    );
  }
  if (failedTestCases > 0) {
    recommendations.push(
      `Fix the ${failedTestCases} failing test case${
        failedTestCases === 1 ? "" : "s"
      } and re-run the suite.`
    );
  }
  if (blockedTestCases > 0) {
    recommendations.push(
      "Remove blockers for blocked test cases and record fresh executions."
    );
  }
  if (highUnresolvedBugs > 0) {
    recommendations.push(
      `Triage the ${highUnresolvedBugs} high-severity open bug${
        highUnresolvedBugs === 1 ? "" : "s"
      }.`
    );
  }
  if (recommendations.length === 0) {
    recommendations.push(
      "No blocking issues detected. Keep test coverage current and re-run readiness after each change."
    );
  }

  const coverageLabel =
    coveragePercent === null ? "not measurable" : `${coveragePercent}%`;
  const passRateLabel = passRate === null ? "not measurable" : `${passRate}%`;
  const summary = [
    `Release readiness for ${input.projectName}: ${decision} with a score of ${score}/100 (GO threshold ${READINESS_SCORE_THRESHOLD}).`,
    `Requirement coverage is ${coverageLabel}; execution pass rate is ${passRateLabel} across ${executedTestCases} executed test case${executedTestCases === 1 ? "" : "s"}.`,
    `${openBugs} bug${openBugs === 1 ? " is" : "s are"} open or in progress, including ${criticalUnresolvedBugs} critical.`,
    decision === "NO_GO"
      ? "The release is blocked until the listed blocking reasons are resolved."
      : "All deterministic gates passed; the release may proceed.",
  ].join(" ");

  return {
    decision,
    score,
    threshold: READINESS_SCORE_THRESHOLD,
    coveragePercent,
    passRate,
    factors,
    counts,
    blockingReasons,
    recommendations,
    summary,
  };
}

export function toReadinessSnapshot(
  readiness: ReleaseReadiness
): ReadinessMetricsSnapshot {
  return {
    version: READINESS_ENGINE_VERSION,
    threshold: readiness.threshold,
    decision: readiness.decision,
    score: readiness.score,
    coveragePercent: readiness.coveragePercent,
    passRate: readiness.passRate,
    counts: readiness.counts,
    factors: readiness.factors,
    blockingReasons: readiness.blockingReasons,
  };
}

export function parseReadinessSnapshot(
  value: unknown
): ReadinessMetricsSnapshot | null {
  if (!value || typeof value !== "object") return null;
  const snapshot = value as Partial<ReadinessMetricsSnapshot>;
  if (
    typeof snapshot.decision !== "string" ||
    (snapshot.decision !== "GO" && snapshot.decision !== "NO_GO") ||
    typeof snapshot.score !== "number" ||
    typeof snapshot.threshold !== "number" ||
    !snapshot.counts ||
    typeof snapshot.counts !== "object" ||
    !Array.isArray(snapshot.factors)
  ) {
    return null;
  }

  return {
    version: typeof snapshot.version === "number" ? snapshot.version : 1,
    threshold: snapshot.threshold,
    decision: snapshot.decision,
    score: snapshot.score,
    coveragePercent:
      typeof snapshot.coveragePercent === "number"
        ? snapshot.coveragePercent
        : null,
    passRate: typeof snapshot.passRate === "number" ? snapshot.passRate : null,
    counts: snapshot.counts as ReadinessCounts,
    factors: snapshot.factors as ReadinessFactor[],
    blockingReasons: Array.isArray(snapshot.blockingReasons)
      ? (snapshot.blockingReasons as string[])
      : [],
  };
}
