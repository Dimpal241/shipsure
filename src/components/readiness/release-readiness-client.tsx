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
  high: "tone-critical",
  medium: "tone-warning",
  low: "tone-muted",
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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            href={`/projects/${project.id}`}
            className="inline-flex items-center gap-1.5 text-sm text-[var(--ink-soft)] transition-colors hover:text-[var(--burgundy)]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to {project.name}
          </Link>
          <p className="eyebrow mt-3">The gate</p>
          <h1 className="mt-1.5 flex items-center gap-2.5 font-heading text-[1.75rem] tracking-tight text-[var(--brown)] sm:text-3xl">
            <ShieldCheck className="h-6 w-6 text-[var(--burgundy)]" />
            Release Readiness
          </h1>
          <p className="script mt-1 max-w-2xl text-sm">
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
        className={`rounded-2xl border p-6 ${
          isGo
            ? "border-[#647b59]/35 bg-[#f2f4ec]"
            : "border-[#a64d45]/35 bg-[#f8eeea]"
        }`}
      >
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
          <div className="space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-soft)]">
              Release Decision
            </p>
            <div className="flex items-center gap-3">
              {isGo ? (
                <ShieldCheck className="h-9 w-9 text-[#4d5f43]" />
              ) : (
                <ShieldX className="h-9 w-9 text-[#8f3d36]" />
              )}
              <span
                className={`font-heading text-5xl tracking-tight ${
                  isGo ? "text-[#4d5f43]" : "text-[#8f3d36]"
                }`}
              >
                {isGo ? "GO" : "NO-GO"}
              </span>
            </div>
            <p className="max-w-2xl text-sm leading-relaxed text-[var(--ink-soft)]">
              {readiness.summary}
            </p>
          </div>

          <div className="paper-inset shrink-0 rounded-xl px-6 py-4 text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-soft)]">
              Readiness score
            </p>
            <p className="serif-number mt-1 text-5xl font-semibold text-[var(--brown)]">
              {readiness.score}
              <span className="ml-0.5 font-sans text-lg font-medium text-[var(--ink-soft)]">
                /100
              </span>
            </p>
            <p className="mt-1 text-xs text-[var(--ink-soft)]">
              GO threshold: {readiness.threshold}
            </p>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {readiness.factors.map((factor) => (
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
              {factor.valuePercent === null
                ? "N/A"
                : `${factor.valuePercent}%`}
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

      {!isGo && readiness.blockingReasons.length > 0 && (
        <section className="tone-critical rounded-xl border border-[#a64d45]/30 p-5">
          <h2 className="flex items-center gap-2 font-heading text-lg text-[#8f3d36]">
            <AlertTriangle className="h-4 w-4" />
            Blocking Reasons
          </h2>
          <ul className="mt-3 space-y-2 text-sm">
            {readiness.blockingReasons.map((reason) => (
              <li key={reason} className="flex items-start gap-2">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#8f3d36]" />
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="paper-panel rounded-xl p-5">
        <h2 className="flex items-center gap-2 font-heading text-lg text-[var(--brown)]">
          <ClipboardCheck className="h-4 w-4 text-[var(--burgundy)]" />
          Recommended Actions
        </h2>
        <ul className="mt-3 space-y-2 text-sm">
          {readiness.recommendations.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4d5f43]" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-xl border border-[#70433f]/25 bg-[var(--paper-bright)] p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="flex items-center gap-2 font-heading text-lg text-[var(--brown)]">
              <Sparkles className="h-4 w-4 text-[var(--burgundy)]" />
              AI Quality Intelligence
            </h2>
            <p className="mt-0.5 text-xs text-[var(--ink-soft)]">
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
              <Sparkles className="h-4 w-4 text-[var(--burgundy)]" />
            )}
            {aiLoading ? "Analyzing..." : "Run AI Analysis"}
          </Button>
        </div>

        {aiError && (
          <p
            role="alert"
            className="tone-critical mt-4 rounded-lg border border-[#a64d45]/25 p-3 text-sm"
          >
            {aiError}
          </p>
        )}

        {aiAnalysis && (
          <div className="mt-5 space-y-5">
            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]">
                Summary
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-[var(--ink-soft)]">
                {aiAnalysis.summary}
              </p>
            </div>

            {aiAnalysis.risks.length > 0 && (
              <div>
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]">
                  Quality Risks
                </h3>
                <ul className="mt-2 space-y-2">
                  {aiAnalysis.risks.map((risk) => (
                    <li
                      key={`${risk.title}-${risk.description}`}
                      className="paper-inset rounded-lg p-3"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] ${
                            severityStyles[risk.severity] ??
                            severityStyles.low
                          }`}
                        >
                          {risk.severity}
                        </span>
                        <span className="text-sm font-medium text-[var(--brown)]">
                          {risk.title}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[var(--ink-soft)]">
                        {risk.description}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {aiAnalysis.missing_coverage.length > 0 && (
              <div>
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]">
                  Missing Coverage
                </h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[var(--ink-soft)]">
                  {aiAnalysis.missing_coverage.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {aiAnalysis.recurring_failures.length > 0 && (
              <div>
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]">
                  Recurring Failures
                </h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[var(--ink-soft)]">
                  {aiAnalysis.recurring_failures.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {aiAnalysis.recommendations.length > 0 && (
              <div>
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]">
                  AI Recommendations
                </h3>
                <ul className="mt-2 space-y-2">
                  {aiAnalysis.recommendations.map((item) => (
                    <li
                      key={`${item.title}-${item.description}`}
                      className="paper-inset rounded-lg p-3"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] ${
                            severityStyles[item.priority] ??
                            severityStyles.low
                          }`}
                        >
                          {item.priority}
                        </span>
                        <span className="text-sm font-medium text-[var(--brown)]">
                          {item.title}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[var(--ink-soft)]">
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

      <section className="paper-panel rounded-xl p-5">
        <h2 className="flex items-center gap-2 font-heading text-lg text-[var(--brown)]">
          <FileText className="h-4 w-4 text-[var(--burgundy)]" />
          Saved Readiness Reports
        </h2>
        {reports.length === 0 ? (
          <p className="script mt-3 text-sm">
            No reports saved yet. Use “Generate Report” to persist the current
            readiness assessment.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[var(--line)]">
            {reports.map((report) => (
              <li
                key={report.id}
                className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] ${
                      report.decision === "GO"
                        ? "tone-success"
                        : "tone-critical"
                    }`}
                  >
                    {report.decision === "GO" ? "GO" : "NO-GO"}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-[var(--brown)]">
                      Score {report.readiness_score}/100
                    </p>
                    <p className="font-mono text-[11px] text-[var(--ink-soft)]">
                      Saved {formatDateUtc(report.created_at)}
                    </p>
                  </div>
                </div>
                <Link
                  href={`/projects/${project.id}/readiness/${report.id}`}
                  className="gold-link inline-flex items-center gap-1 text-sm font-medium"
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
