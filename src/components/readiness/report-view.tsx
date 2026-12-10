import Link from "next/link";
import { ArrowLeft, AlertTriangle, CheckCircle2, ShieldCheck, ShieldX } from "lucide-react";
import { ReportActions } from "@/components/readiness/report-actions";
import { formatDateUtc } from "@/lib/date-format";
import { parseReadinessSnapshot } from "@/lib/readiness/engine";
import type { ProjectRef } from "@/lib/test-cases/metrics";
import type { QualityReportRecord } from "@/lib/supabase/quality";

interface ReportViewProps {
  project: ProjectRef;
  report: QualityReportRecord;
}

function formatPercent(value: number | null | undefined): string {
  return typeof value === "number" ? `${value}%` : "N/A";
}

export function ReportView({ project, report }: ReportViewProps) {
  const snapshot = parseReadinessSnapshot(report.metrics_snapshot);
  const isGo = report.decision === "GO";
  const recommendations = Array.isArray(report.recommendations)
    ? report.recommendations.filter(
        (item): item is string => typeof item === "string"
      )
    : [];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <Link
            href={`/projects/${project.id}/readiness`}
            className="inline-flex items-center gap-1.5 text-sm text-[var(--ink-soft)] transition-colors hover:text-[var(--burgundy)]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Release Readiness
          </Link>
          <p className="eyebrow mt-3">Filed report</p>
          <h1 className="mt-1.5 font-heading text-[1.75rem] tracking-tight text-[var(--brown)] sm:text-3xl">
            Release Readiness Report
          </h1>
          <p className="mt-1 font-mono text-[11px] text-[var(--ink-soft)]">
            {project.name} · Generated {formatDateUtc(report.created_at)}
          </p>
        </div>
        <ReportActions
          projectName={project.name}
          projectDescription={project.description ?? null}
          report={report}
        />
      </div>

      <section
        className={`rounded-2xl border p-6 ${
          isGo
            ? "border-[#647b59]/35 bg-[#f2f4ec]"
            : "border-[#a64d45]/35 bg-[#f8eeea]"
        }`}
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            {isGo ? (
              <ShieldCheck className="h-9 w-9 text-[#4d5f43]" />
            ) : (
              <ShieldX className="h-9 w-9 text-[#8f3d36]" />
            )}
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-soft)]">
                Decision
              </p>
              <p
                className={`font-heading text-4xl tracking-tight ${
                  isGo ? "text-[#4d5f43]" : "text-[#8f3d36]"
                }`}
              >
                {isGo ? "GO" : "NO-GO"}
              </p>
            </div>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-soft)]">
              Readiness score
            </p>
            <p className="serif-number text-4xl font-semibold text-[var(--brown)]">
              {report.readiness_score}
              <span className="ml-0.5 font-sans text-base font-medium text-[var(--ink-soft)]">
                /100
              </span>
            </p>
            {snapshot && (
              <p className="text-xs text-[var(--ink-soft)]">
                GO threshold: {snapshot.threshold}
              </p>
            )}
          </div>
        </div>
      </section>

      <section className="paper-panel rounded-xl p-5">
        <h2 className="font-heading text-lg text-[var(--brown)]">
          Executive Summary
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--ink-soft)]">
          {report.summary || "No summary recorded."}
        </p>
      </section>

      {snapshot && (
        <section className="grid gap-4 md:grid-cols-3">
          {snapshot.factors.map((factor) => (
            <div key={factor.key} className="paper-panel rounded-xl p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]">
                  {factor.label}
                </h2>
                <span className="font-mono text-[11px] text-[var(--ink-soft)]">
                  {factor.points} / {factor.maxPoints} pts
                </span>
              </div>
              <p className="serif-number mt-2 text-3xl font-semibold text-[var(--brown)]">
                {formatPercent(factor.valuePercent)}
              </p>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#e9dfcb]">
                <div
                  className="h-full rounded-full bg-[var(--gold)]"
                  style={{
                    width: `${Math.round(
                      (factor.points / factor.maxPoints) * 100
                    )}%`,
                  }}
                />
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[var(--ink-soft)]">
                {factor.detail}
              </p>
            </div>
          ))}
        </section>
      )}

      {snapshot && (
        <section className="paper-panel rounded-xl p-5">
          <h2 className="font-heading text-lg text-[var(--brown)]">
            Quality Metrics
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {[
              {
                label: "Requirements covered",
                value: `${snapshot.counts.coveredRequirements}/${snapshot.counts.totalRequirements}`,
              },
              {
                label: "Test cases executed",
                value: `${snapshot.counts.executedTestCases}/${snapshot.counts.totalTestCases}`,
              },
              { label: "Passed", value: snapshot.counts.passedTestCases },
              { label: "Failed", value: snapshot.counts.failedTestCases },
              { label: "Blocked", value: snapshot.counts.blockedTestCases },
              {
                label: "Not executed",
                value: snapshot.counts.notExecutedTestCases,
              },
              { label: "Open bugs", value: snapshot.counts.openBugs },
              {
                label: "Critical unresolved",
                value: snapshot.counts.criticalUnresolvedBugs,
              },
            ].map((item) => (
              <div key={item.label} className="paper-inset rounded-lg p-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--ink-soft)]">
                  {item.label}
                </p>
                <p className="serif-number mt-1 text-xl font-semibold text-[var(--brown)]">
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {snapshot && snapshot.blockingReasons.length > 0 && (
        <section className="tone-critical rounded-xl border border-[#a64d45]/30 p-5">
          <h2 className="flex items-center gap-2 font-heading text-lg text-[#8f3d36]">
            <AlertTriangle className="h-4 w-4" />
            Blocking Reasons
          </h2>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
            {snapshot.blockingReasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </section>
      )}

      <section className="paper-panel rounded-xl p-5">
        <h2 className="font-heading text-lg text-[var(--brown)]">
          Recommendations
        </h2>
        {recommendations.length === 0 ? (
          <p className="script mt-2 text-sm">No recommendations recorded.</p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm">
            {recommendations.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4d5f43]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="border-t border-[var(--line)] pt-4 text-xs leading-relaxed text-[var(--ink-soft)]">
        Readiness score and decision are computed deterministically by ShipSure
        backend logic. AI analysis is advisory and cannot override the decision.
      </p>
    </div>
  );
}
