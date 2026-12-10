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
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Release Readiness
          </Link>
          <h1 className="mt-2 text-2xl font-bold tracking-tight">
            Release Readiness Report
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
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
        className={`rounded-xl border p-6 shadow-xs ${
          isGo
            ? "border-emerald-500/40 bg-emerald-500/5"
            : "border-destructive/40 bg-destructive/5"
        }`}
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            {isGo ? (
              <ShieldCheck className="h-9 w-9 text-emerald-600" />
            ) : (
              <ShieldX className="h-9 w-9 text-destructive" />
            )}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Decision
              </p>
              <p
                className={`text-3xl font-extrabold tracking-tight ${
                  isGo ? "text-emerald-600" : "text-destructive"
                }`}
              >
                {isGo ? "GO" : "NO-GO"}
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs font-medium text-muted-foreground">
              Readiness score
            </p>
            <p className="text-4xl font-extrabold tracking-tight">
              {report.readiness_score}
              <span className="text-base font-semibold text-muted-foreground">
                /100
              </span>
            </p>
            {snapshot && (
              <p className="text-xs text-muted-foreground">
                GO threshold: {snapshot.threshold}
              </p>
            )}
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-5 shadow-xs">
        <h2 className="text-base font-semibold">Executive Summary</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {report.summary || "No summary recorded."}
        </p>
      </section>

      {snapshot && (
        <section className="grid gap-4 md:grid-cols-3">
          {snapshot.factors.map((factor) => (
            <div
              key={factor.key}
              className="rounded-xl border border-border bg-card p-5 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">{factor.label}</h2>
                <span className="text-xs font-medium text-muted-foreground">
                  {factor.points} / {factor.maxPoints} pts
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold">
                {formatPercent(factor.valuePercent)}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                {factor.detail}
              </p>
            </div>
          ))}
        </section>
      )}

      {snapshot && (
        <section className="rounded-xl border border-border bg-card p-5 shadow-xs">
          <h2 className="text-base font-semibold">Quality Metrics</h2>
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
              <div
                key={item.label}
                className="rounded-lg border border-border p-3"
              >
                <p className="text-xs font-medium text-muted-foreground">
                  {item.label}
                </p>
                <p className="mt-1 text-xl font-bold">{item.value}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {snapshot && snapshot.blockingReasons.length > 0 && (
        <section className="rounded-xl border border-destructive/40 bg-destructive/5 p-5">
          <h2 className="flex items-center gap-2 text-base font-semibold text-destructive">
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

      <section className="rounded-xl border border-border bg-card p-5 shadow-xs">
        <h2 className="text-base font-semibold">Recommendations</h2>
        {recommendations.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">
            No recommendations recorded.
          </p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm">
            {recommendations.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="text-xs text-muted-foreground">
        Readiness score and decision are computed deterministically by ShipSure
        backend logic. AI analysis is advisory and cannot override the decision.
      </p>
    </div>
  );
}
