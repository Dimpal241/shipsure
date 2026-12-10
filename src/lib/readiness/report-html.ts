import {
  parseReadinessSnapshot,
  type ReleaseReadiness,
} from "./engine.ts";

export interface ReportHtmlInput {
  projectName: string;
  projectDescription?: string | null;
  createdAt: string;
  decision: "GO" | "NO_GO";
  score: number;
  summary: string;
  recommendations: string[];
  metricsSnapshot: unknown;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatPercent(value: number | null): string {
  return value === null ? "N/A" : `${value}%`;
}

export function buildReadinessReportHtml(input: ReportHtmlInput): string {
  const snapshot = parseReadinessSnapshot(input.metricsSnapshot);
  const factors = snapshot?.factors ?? [];
  const counts = snapshot?.counts;
  const blocking = snapshot?.blockingReasons ?? [];

  const factorRows = factors
    .map(
      (factor) =>
        `<tr><td>${escapeHtml(factor.label)}</td><td>${formatPercent(
          factor.valuePercent
        )}</td><td>${factor.points} / ${factor.maxPoints}</td><td>${escapeHtml(
          factor.detail
        )}</td></tr>`
    )
    .join("");

  const recommendationItems = input.recommendations
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join("");

  const blockingItems = blocking
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join("");

  const countsGrid = counts
    ? `
      <table class="metrics">
        <tr><th>Test cases</th><td>${counts.totalTestCases}</td><th>Executed</th><td>${counts.executedTestCases}</td></tr>
        <tr><th>Passed</th><td>${counts.passedTestCases}</td><th>Failed</th><td>${counts.failedTestCases}</td></tr>
        <tr><th>Blocked</th><td>${counts.blockedTestCases}</td><th>Not executed</th><td>${counts.notExecutedTestCases}</td></tr>
        <tr><th>Requirements</th><td>${counts.totalRequirements}</td><th>Covered</th><td>${counts.coveredRequirements}</td></tr>
        <tr><th>Open bugs</th><td>${counts.openBugs}</td><th>Critical unresolved</th><td>${counts.criticalUnresolvedBugs}</td></tr>
      </table>`
    : "";

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>ShipSure Release Readiness Report — ${escapeHtml(input.projectName)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #111827; margin: 0; background: #f8fafc; }
  .page { max-width: 860px; margin: 0 auto; padding: 40px 32px; background: #ffffff; }
  h1 { font-size: 26px; margin: 0 0 4px; }
  h2 { font-size: 16px; margin: 28px 0 8px; text-transform: uppercase; letter-spacing: 0.04em; color: #475569; }
  .brand { font-size: 13px; font-weight: 700; color: #4f46e5; letter-spacing: 0.08em; text-transform: uppercase; }
  .meta { color: #64748b; font-size: 13px; margin-top: 4px; }
  .decision { display: inline-block; padding: 8px 18px; border-radius: 999px; font-weight: 700; font-size: 18px; margin-top: 14px; }
  .go { background: #dcfce7; color: #166534; }
  .nogo { background: #fee2e2; color: #991b1b; }
  .score { font-size: 46px; font-weight: 800; margin: 8px 0 0; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
  th { color: #475569; font-weight: 600; }
  .metrics th { width: 22%; }
  ul { margin: 6px 0 0 18px; padding: 0; font-size: 14px; }
  li { margin-bottom: 6px; }
  .blocker { color: #991b1b; }
  .footer { margin-top: 36px; border-top: 1px solid #e2e8f0; padding-top: 12px; color: #94a3b8; font-size: 11px; }
  @media print { body { background: #fff; } .page { padding: 0; } }
</style>
</head>
<body>
<div class="page">
  <div class="brand">ShipSure — Release Readiness Report</div>
  <h1>${escapeHtml(input.projectName)}</h1>
  <div class="meta">Generated ${escapeHtml(input.createdAt)}${input.projectDescription ? ` · ${escapeHtml(input.projectDescription.slice(0, 400))}` : ""}</div>
  <div class="decision ${input.decision === "GO" ? "go" : "nogo"}">${input.decision === "GO" ? "GO" : "NO-GO"}</div>
  <div class="score">${input.score}<span style="font-size:16px;color:#64748b">/100</span></div>

  <h2>Executive Summary</h2>
  <p>${escapeHtml(input.summary)}</p>

  <h2>Readiness Factors</h2>
  ${factorRows ? `<table><thead><tr><th>Factor</th><th>Measured</th><th>Points</th><th>Detail</th></tr></thead><tbody>${factorRows}</tbody></table>` : "<p>No factor data recorded.</p>"}

  <h2>Quality Metrics</h2>
  ${countsGrid || "<p>No metric data recorded.</p>"}

  <h2>Blocking Reasons</h2>
  ${blockingItems ? `<ul class="blocker">${blockingItems}</ul>` : "<p>No blocking reasons recorded.</p>"}

  <h2>Recommendations</h2>
  ${recommendationItems ? `<ul>${recommendationItems}</ul>` : "<p>No recommendations recorded.</p>"}

  <div class="footer">
    Readiness score and decision are computed deterministically by ShipSure backend logic. AI analysis is advisory and cannot override the decision.
  </div>
</div>
</body>
</html>`;
}

export function buildReportHtmlFromReadiness(
  projectName: string,
  projectDescription: string | null,
  createdAt: string,
  readiness: ReleaseReadiness
): string {
  return buildReadinessReportHtml({
    projectName,
    projectDescription,
    createdAt,
    decision: readiness.decision,
    score: readiness.score,
    summary: readiness.summary,
    recommendations: readiness.recommendations,
    metricsSnapshot: readiness,
  });
}
