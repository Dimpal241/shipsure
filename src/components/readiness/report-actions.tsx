"use client";

import { Download, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildReadinessReportHtml } from "@/lib/readiness/report-html";
import type { QualityReportRecord } from "@/lib/supabase/quality";

interface ReportActionsProps {
  projectName: string;
  projectDescription: string | null;
  report: QualityReportRecord;
}

function recommendationsOf(report: QualityReportRecord): string[] {
  return Array.isArray(report.recommendations)
    ? report.recommendations.filter(
        (item): item is string => typeof item === "string"
      )
    : [];
}

export function ReportActions({
  projectName,
  projectDescription,
  report,
}: ReportActionsProps) {
  function handleDownload() {
    const html = buildReadinessReportHtml({
      projectName,
      projectDescription,
      createdAt: new Date(report.created_at).toISOString(),
      decision: report.decision,
      score: report.readiness_score,
      summary: report.summary ?? "",
      recommendations: recommendationsOf(report),
      metricsSnapshot: report.metrics_snapshot,
    });

    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const slug = projectName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `shipsure-readiness-${slug || "report"}-${report.id.slice(0, 8)}.html`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="outline" size="sm" onClick={handleDownload}>
        <Download className="h-3.5 w-3.5" />
        Download Report
      </Button>
      <Button variant="outline" size="sm" onClick={() => window.print()}>
        <Printer className="h-3.5 w-3.5" />
        Print
      </Button>
    </div>
  );
}
