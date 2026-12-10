import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { ReportView } from "@/components/readiness/report-view";
import { getOwnedQualityReport } from "@/lib/supabase/quality";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { isValidUuid } from "@/lib/validations/project";

interface ReportPageProps {
  params: Promise<{ id: string; reportId: string }>;
}

async function ReportContent({ params }: ReportPageProps) {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const { id, reportId } = await params;
  if (!isValidUuid(id) || !isValidUuid(reportId)) {
    notFound();
  }

  const { project, report, error } = await getOwnedQualityReport(
    user.id,
    id,
    reportId
  );

  if (error) {
    throw new Error(error);
  }
  if (!project || !report) {
    notFound();
  }

  return <ReportView project={project} report={report} />;
}

export default function ReportPage({ params }: ReportPageProps) {
  return (
    <Suspense
      fallback={
        <div className="text-sm text-muted-foreground">
          Loading readiness report...
        </div>
      }
    >
      <ReportContent params={params} />
    </Suspense>
  );
}
