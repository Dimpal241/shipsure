"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Loader2,
  ShieldCheck,
  ShieldX,
  Sparkles,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Toast, type ToastMessage } from "@/components/test-cases/toast";
import { formatDateUtc } from "@/lib/date-format";
import type { ProjectRef } from "@/lib/test-cases/metrics";
import type { ReleaseReadiness } from "@/lib/readiness/engine";
import type { QualityReportRecord } from "@/lib/supabase/quality";
import type { AiQualityAnalysis } from "@/lib/validations/quality";

interface ReleaseReadinessClientProps {
  project: ProjectRef;
  readiness: ReleaseReadiness;
  initialReports: QualityReportRecord[];
}

const severityStyles: Record<string, string> = {
  high: "bg-destructive/10 text-destructive",
  medium: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  low: "bg-muted text-muted-foreground",
};

export function ReleaseReadinessClient({
  project,
  readiness,
  initialReports,
}: ReleaseReadinessClientProps) {
  const router = useRouter();
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [reports, setReports] = useState(initialReports);
  const [savingReport, setSavingReport] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<AiQualityAnalysis | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const isGo = readiness.decision === "GO";

  async function handleSaveReport() {
    setSavingReport(true);
    try {
      const response = await fetch(`/api/projects/${project.id}/readiness`, {
        method: "POST",
      });
      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.report) {
        setToast({
          variant: "error",
          message: data?.error ?? "Failed to save the readiness report.",
        });
        return;
      }

      setReports((current) =>
        [data.report as QualityReportRecord, ...current].slice(0, 5)
      );
      setToast({ variant: "success", message: "Readiness report saved." });
      router.push(`/projects/${project.id}/readiness/${data.report.id}`);
    } catch {
      setToast({
        variant: "error",
        message: "Network error while saving the readiness report.",
      });
    } finally {
      setSavingReport(false);
    }
  }

  async function handleRunAiAnalysis() {
    setAiLoading(true);
    setAiError(null);
    try {
      const response = await fetch(
        `/api/projects/${project.id}/quality-intelligence`,
        { method: "POST" }
      );
      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.analysis) {
        setAiError(
          data?.error ?? "AI quality analysis failed. Please try again."
        );
        return;
      }

      setAiAnalysis(data.analysis as AiQualityAnalysis);
    } catch {
      setAiError("Network error while running AI quality analysis.");
    } finally {
      setAiLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href={`/projects/${project.id}`}
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to {project.name}
          </Link>
          <h1 className="mt-2 flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ShieldCheck className="h-6 w-6 text-primary" />
            Release Readiness
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Deterministic readiness assessment computed from requirement
            coverage, execution results, and open bugs.
          </p>
        </div>
        <Button
          variant="default"
          onClick={handleSaveReport}
          disabled={savingReport}
        >
          {savingReport ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <FileText className="h-4 w-4" />
          )}
          {savingReport ? "Saving report..." : "Generate Report"}
        </Button>
      </div>

      <section
        className={`rounded-xl border p-6 shadow-xs ${
          isGo
            ? "border-emerald-500/40 bg-emerald-500/5"
            : "border-destructive/40 bg-destructive/5"
        }`}
      >
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Release Decision
            </p>
            <div className="flex items-center gap-3">
              {isGo ? (
                <ShieldCheck className="h-9 w-9 text-emerald-600" />
              ) : (
                <ShieldX className="h-9 w-9 text-destructive" />
              )}
              <span
                className={`text-3xl font-extrabold tracking-tight ${
                  isGo ? "text-emerald-600" : "text-destructive"
                }`}
              >
                {isGo ? "GO" : "NO-GO"}
              </span>
            </div>
            <p className="max-w-2xl text-sm text-muted-foreground">
              {readiness.summary}
            </p>
          </div>

          <div className="shrink-0 rounded-xl border border-border bg-card px-6 py-4 text-center">
            <p className="text-xs font-medium text-muted-foreground">
              Readiness score
            </p>
            <p className="mt-1 text-5xl font-extrabold tracking-tight">
              {readiness.score}
              <span className="text-lg font-semibold text-muted-foreground">
                /100
              </span>
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              GO threshold: {readiness.threshold}
            </p>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {readiness.factors.map((factor) => (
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
              {factor.valuePercent === null
                ? "N/A"
                : `${factor.valuePercent}%`}
            </p>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary"
                style={{
                  width: `${Math.round(
                    (factor.points / factor.maxPoints) * 100
                  )}%`,
                }}
              />
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              {factor.detail}
            </p>
          </div>
        ))}
      </section>

      {!isGo && readiness.blockingReasons.length > 0 && (
        <section className="rounded-xl border border-destructive/40 bg-destructive/5 p-5">
          <h2 className="flex items-center gap-2 text-base font-semibold text-destructive">
            <AlertTriangle className="h-4 w-4" />
            Blocking Reasons
          </h2>
          <ul className="mt-3 space-y-2 text-sm">
            {readiness.blockingReasons.map((reason) => (
              <li key={reason} className="flex items-start gap-2">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="rounded-xl border border-border bg-card p-5 shadow-xs">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <ClipboardCheck className="h-4 w-4 text-primary" />
          Recommended Actions
        </h2>
        <ul className="mt-3 space-y-2 text-sm">
          {readiness.recommendations.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-xl border border-border bg-card p-5 shadow-xs">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <Sparkles className="h-4 w-4 text-primary" />
              AI Quality Intelligence
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Advisory analysis from Gemini. It can never change the
              deterministic GO / NO-GO decision or score.
            </p>
          </div>
          <Button
            variant="outline"
            onClick={handleRunAiAnalysis}
            disabled={aiLoading}
          >
            {aiLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {aiLoading ? "Analyzing..." : "Run AI Analysis"}
          </Button>
        </div>

        {aiError && (
          <p
            role="alert"
            className="mt-4 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive"
          >
            {aiError}
          </p>
        )}

        {aiAnalysis && (
          <div className="mt-5 space-y-5">
            <div>
              <h3 className="text-sm font-semibold">Summary</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {aiAnalysis.summary}
              </p>
            </div>

            {aiAnalysis.risks.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold">Quality Risks</h3>
                <ul className="mt-2 space-y-2">
                  {aiAnalysis.risks.map((risk) => (
                    <li
                      key={`${risk.title}-${risk.description}`}
                      className="rounded-lg border border-border p-3"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                            severityStyles[risk.severity] ??
                            severityStyles.low
                          }`}
                        >
                          {risk.severity}
                        </span>
                        <span className="text-sm font-medium">{risk.title}</span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {risk.description}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {aiAnalysis.missing_coverage.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold">Missing Coverage</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                  {aiAnalysis.missing_coverage.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {aiAnalysis.recurring_failures.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold">Recurring Failures</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                  {aiAnalysis.recurring_failures.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {aiAnalysis.recommendations.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold">
                  AI Recommendations
                </h3>
                <ul className="mt-2 space-y-2">
                  {aiAnalysis.recommendations.map((item) => (
                    <li
                      key={`${item.title}-${item.description}`}
                      className="rounded-lg border border-border p-3"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                            severityStyles[item.priority] ??
                            severityStyles.low
                          }`}
                        >
                          {item.priority}
                        </span>
                        <span className="text-sm font-medium">{item.title}</span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {item.description}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-border bg-card p-5 shadow-xs">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <FileText className="h-4 w-4 text-primary" />
          Saved Readiness Reports
        </h2>
        {reports.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            No reports saved yet. Use “Generate Report” to persist the current
            readiness assessment.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {reports.map((report) => (
              <li
                key={report.id}
                className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      report.decision === "GO"
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                        : "bg-destructive/10 text-destructive"
                    }`}
                  >
                    {report.decision === "GO" ? "GO" : "NO-GO"}
                  </span>
                  <div>
                    <p className="text-sm font-medium">
                      Score {report.readiness_score}/100
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Saved {formatDateUtc(report.created_at)}
                    </p>
                  </div>
                </div>
                <Link
                  href={`/projects/${project.id}/readiness/${report.id}`}
                  className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                >
                  View report
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
