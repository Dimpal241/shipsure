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
  :root { --paper: #f5f0e7; --paper-bright: #fffdf7; --ink: #302522; --ink-soft: #8a7970; --brown: #3b2523; --burgundy: #70433f; --gold: #c5a36a; --line: #e4d8c3; --olive: #4d5f43; --critical: #8f3d36; }
  * { box-sizing: border-box; }
  body { font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: var(--ink); margin: 0; background: var(--paper); }
  .page { max-width: 860px; margin: 32px auto; padding: 48px 44px; background: var(--paper-bright); border: 1px solid var(--line); }
  h1 { font-family: Georgia, "Times New Roman", serif; font-weight: 600; font-size: 34px; line-height: 1.15; margin: 6px 0 6px; color: var(--brown); }
  h2 { font-size: 11px; letter-spacing: 0.18em; text-transform: uppercase; color: var(--ink-soft); margin: 32px 0 10px; padding-top: 10px; border-top: 1px solid var(--line); }
  .brand { font-size: 11px; font-weight: 600; letter-spacing: 0.24em; text-transform: uppercase; color: var(--burgundy); }
  .meta { color: var(--ink-soft); font-size: 12px; font-family: "SFMono-Regular", Consolas, monospace; margin-top: 2px; }
  .rule { height: 1px; background: var(--line); margin: 18px 0 0; position: relative; }
  .rule::after { content: ""; position: absolute; left: 0; top: 3px; width: 100%; height: 1px; background: var(--gold); opacity: 0.45; }
  .decision { display: inline-block; padding: 9px 22px; border-radius: 4px; font-family: Georgia, "Times New Roman", serif; font-weight: 600; font-size: 22px; letter-spacing: 0.06em; margin-top: 18px; border: 1px solid; }
  .go { background: #eef1e8; border-color: #b9c4ae; color: var(--olive); }
  .nogo { background: #f8eeea; border-color: #d3ada4; color: var(--critical); }
  .score { font-family: Georgia, "Times New Roman", serif; font-weight: 600; font-size: 48px; line-height: 1; margin: 14px 0 0; color: var(--brown); }
  p { font-size: 14px; line-height: 1.65; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th, td { text-align: left; padding: 9px 10px; border-bottom: 1px solid var(--line); vertical-align: top; }
  th { color: var(--ink-soft); font-weight: 600; font-size: 11px; letter-spacing: 0.06em; }
  .metrics th { width: 22%; }
  ul { margin: 6px 0 0 18px; padding: 0; font-size: 14px; line-height: 1.6; }
  li { margin-bottom: 7px; }
  .blocker { color: var(--critical); }
  .footer { margin-top: 40px; border-top: 1px solid var(--line); padding-top: 12px; color: var(--ink-soft); font-size: 11px; line-height: 1.6; }
  @media print { body { background: #fff; } .page { margin: 0; border: 0; padding: 0; } }
</style>
</head>
<body>
<div class="page">
  <div class="brand">ShipSure — Release Readiness Report</div>
  <h1>${escapeHtml(input.projectName)}</h1>
  <div class="meta">Generated ${escapeHtml(input.createdAt)}${input.projectDescription ? ` · ${escapeHtml(input.projectDescription.slice(0, 400))}` : ""}</div>
  <div class="rule"></div>
  <div class="decision ${input.decision === "GO" ? "go" : "nogo"}">${input.decision === "GO" ? "GO" : "NO-GO"}</div>
  <div class="score">${input.score}<span style="font-family:Inter,sans-serif;font-size:16px;font-weight:400;color:var(--ink-soft)">/100</span></div>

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
