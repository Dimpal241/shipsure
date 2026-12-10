export interface RequirementRef {
  id: string;
}

export interface TestCaseRequirementRef {
  id: string;
  requirement_id?: string | null;
}

export interface RequirementCoverage {
  totalRequirements: number;
  coveredRequirements: number;
  uncoveredRequirements: number;
  coveragePercent: number | null;
}

export function computeRequirementCoverage(
  requirements: RequirementRef[],
  testCases: TestCaseRequirementRef[]
): RequirementCoverage {
  const linkedIds = new Set(
    testCases
      .map((testCase) => testCase.requirement_id)
      .filter((id): id is string => Boolean(id))
  );
  const coveredRequirements = requirements.filter((requirement) =>
    linkedIds.has(requirement.id)
  ).length;
  const totalRequirements = requirements.length;

  return {
    totalRequirements,
    coveredRequirements,
    uncoveredRequirements: totalRequirements - coveredRequirements,
    coveragePercent:
      totalRequirements === 0
        ? null
        : Math.round((coveredRequirements / totalRequirements) * 100),
  };
}

export interface BugSeverityRef {
  severity: "critical" | "high" | "medium" | "low";
}

export interface BugSeverityCounts {
  critical: number;
  high: number;
  medium: number;
  low: number;
}

export function countBugSeverities(bugs: BugSeverityRef[]): BugSeverityCounts {
  const counts: BugSeverityCounts = {
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
  };
  for (const bug of bugs) {
    counts[bug.severity] += 1;
  }
  return counts;
}

export function toSeverityChartData(counts: BugSeverityCounts) {
  return [
    { severity: "Critical", count: counts.critical, fill: "#dc2626" },
    { severity: "High", count: counts.high, fill: "#ea580c" },
    { severity: "Medium", count: counts.medium, fill: "#d97706" },
    { severity: "Low", count: counts.low, fill: "#65a30d" },
  ];
}
