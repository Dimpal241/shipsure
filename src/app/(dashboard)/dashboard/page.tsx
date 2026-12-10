import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Bug,
  CheckCircle2,
  ClipboardCheck,
  FolderKanban,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import {
  BugSeverityChart,
  CoverageDonut,
  ExecutionOutcomeChart,
} from "@/components/analytics/coverage-charts";
import { PageHeader } from "@/components/ui/editorial";
import { formatDateUtc } from "@/lib/date-format";
import { getDashboardData } from "@/lib/supabase/projects";
import { getAuthenticatedUser } from "@/lib/supabase/server";

async function DashboardOverviewContent() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const { projects, metrics, error } = await getDashboardData(user.id);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="The desk"
        title="Quality dashboard"
        description="A running tally of your projects, coverage, open bugs and release decisions."
        actions={
          <Link
            href="/projects"
            className={buttonVariants({ variant: "default", size: "default" })}
          >
            <FolderKanban className="h-4 w-4" />
            Manage Projects
          </Link>
        }
      />

      {error && (
        <div
          role="alert"
          className="tone-critical flex items-start gap-2.5 rounded-lg border border-[#a64d45]/25 p-4 text-sm"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Failed to load dashboard data: {error}</span>
        </div>
      )}

      <section
        aria-label="Key metrics"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="paper-panel rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-[var(--ink-soft)]">
              Total Projects
            </span>
            <FolderKanban className="h-4 w-4 text-[var(--burgundy)]" />
          </div>
          <p className="serif-number mt-3 text-3xl text-[var(--brown)]">
            {metrics.totalProjects}
          </p>
          <p className="mt-1 text-xs text-[var(--ink-soft)]">
            {metrics.activeProjects} active
          </p>
        </div>

        <div className="paper-panel rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-[var(--ink-soft)]">
              Total Test Cases
            </span>
            <ClipboardCheck className="h-4 w-4 text-[var(--burgundy)]" />
          </div>
          <p className="serif-number mt-3 text-3xl text-[var(--brown)]">
            {metrics.totalTestCases}
          </p>
          <p className="mt-1 text-xs text-[var(--ink-soft)]">
            Across all your projects
          </p>
        </div>

        <div className="paper-panel rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-[var(--ink-soft)]">
              Test Executions
            </span>
            <CheckCircle2 className="h-4 w-4 text-[var(--success)]" />
          </div>
          <div className="mt-3 flex items-baseline gap-4">
            <span className="inline-flex items-baseline gap-1.5">
              <span className="serif-number text-3xl text-[#4d5f43]">
                {metrics.passedExecutions}
              </span>
              <span className="text-[10px] uppercase tracking-[0.12em] text-[var(--ink-soft)]">
                Passed
              </span>
            </span>
            <span className="inline-flex items-baseline gap-1.5">
              <span className="serif-number text-3xl text-[#8f3d36]">
                {metrics.failedExecutions}
              </span>
              <span className="text-[10px] uppercase tracking-[0.12em] text-[var(--ink-soft)]">
                Failed
              </span>
            </span>
          </div>
          <p className="mt-1 text-xs text-[var(--ink-soft)]">
            {metrics.totalExecutions} total runs
            {metrics.blockedExecutions > 0
              ? ` · ${metrics.blockedExecutions} blocked`
              : ""}
          </p>
        </div>

        <div className="paper-panel rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-[var(--ink-soft)]">
              Open Bugs
            </span>
            <Bug className="h-4 w-4 text-[var(--warning)]" />
          </div>
          <p className="serif-number mt-3 text-3xl text-[var(--brown)]">
            {metrics.openBugs}
          </p>
          <p className="mt-1 text-xs text-[var(--ink-soft)]">
            Open or in progress
          </p>
        </div>
      </section>

      <section
        aria-label="Coverage and quality analytics"
        className="grid gap-4 lg:grid-cols-3"
      >
        <div className="paper-panel rounded-xl p-5">
          <h2 className="font-heading text-lg text-[var(--brown)]">
            Requirement Coverage
          </h2>
          <p className="script mt-0.5 text-xs">
            {metrics.coveredRequirements} of {metrics.totalRequirements}{" "}
            requirements covered by test cases
          </p>
          <CoverageDonut
            coverage={{
              totalRequirements: metrics.totalRequirements,
              coveredRequirements: metrics.coveredRequirements,
              uncoveredRequirements:
                metrics.totalRequirements - metrics.coveredRequirements,
              coveragePercent: metrics.requirementCoveragePercent,
            }}
          />
        </div>

        <div className="paper-panel rounded-xl p-5">
          <h2 className="font-heading text-lg text-[var(--brown)]">
            Execution Outcomes
          </h2>
          <p className="script mt-0.5 text-xs">
            Passed, failed and blocked across all runs
          </p>
          <ExecutionOutcomeChart
            passed={metrics.passedExecutions}
            failed={metrics.failedExecutions}
            blocked={metrics.blockedExecutions}
          />
        </div>

        <div className="paper-panel rounded-xl p-5">
          <h2 className="font-heading text-lg text-[var(--brown)]">
            Bug Severity Distribution
          </h2>
          <p className="script mt-0.5 text-xs">All logged bugs by severity</p>
          <BugSeverityChart counts={metrics.bugSeverityCounts} />
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="paper-panel rounded-xl p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 text-[var(--burgundy)]" />
              <h2 className="font-heading text-lg text-[var(--brown)]">
                Overall Release Readiness
              </h2>
            </div>
            {metrics.averageReadinessScore !== null && (
              <span className="tone-gold rounded-full px-2.5 py-0.5 text-[11px] font-semibold">
                Avg {metrics.averageReadinessScore}/100
              </span>
            )}
          </div>

          {metrics.totalReportsCount === 0 ? (
            <div className="mt-6 rounded-lg border border-dashed border-[var(--line-strong)] bg-[#f8f1e3]/60 p-6 text-center">
              <p className="font-heading text-[15px] text-[var(--brown)]">
                No release-readiness reports yet
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ink-soft)]">
                Readiness scores and GO / NO-GO indicators will appear here once
                quality reports are generated for your projects.
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-[11px] text-[var(--ink-soft)]">
                  <span className="uppercase tracking-[0.12em]">
                    Average Readiness Score
                  </span>
                  <span className="font-mono text-[var(--brown)]">
                    {metrics.averageReadinessScore}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#e9dcc6]">
                  <div
                    className="h-full rounded-full bg-[var(--gold)] transition-all"
                    style={{ width: `${metrics.averageReadinessScore ?? 0}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="tone-success flex items-center gap-2.5 rounded-lg border border-[#647b59]/20 p-3">
                  <CheckCircle2 className="h-4 w-4" />
                  <div>
                    <p className="serif-number text-lg">
                      {metrics.goReportsCount}
                    </p>
                    <p className="text-[10px] uppercase tracking-[0.12em]">
                      GO Decisions
                    </p>
                  </div>
                </div>
                <div className="tone-critical flex items-center gap-2.5 rounded-lg border border-[#a64d45]/20 p-3">
                  <XCircle className="h-4 w-4" />
                  <div>
                    <p className="serif-number text-lg">
                      {metrics.noGoReportsCount}
                    </p>
                    <p className="text-[10px] uppercase tracking-[0.12em]">
                      NO-GO Decisions
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="paper-panel rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Activity className="h-5 w-5 text-[var(--burgundy)]" />
              <h2 className="font-heading text-lg text-[var(--brown)]">
                Recent Activity
              </h2>
            </div>
            <Link href="/projects" className="gold-link">
              All projects <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          {metrics.recentActivity.length === 0 ? (
            <div className="mt-6 rounded-lg border border-dashed border-[var(--line-strong)] bg-[#f8f1e3]/60 p-6 text-center">
              <p className="font-heading text-[15px] text-[var(--brown)]">
                No activity recorded yet
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ink-soft)]">
                Create your first project to start tracking testing and launch
                readiness.
              </p>
              <Link
                href="/projects"
                className={`${buttonVariants({ variant: "outline", size: "sm" })} mt-4`}
              >
                Create Project
              </Link>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-[var(--line)]">
              {metrics.recentActivity.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start justify-between gap-3 py-2.5 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[var(--brown)]">
                      {item.title}
                    </p>
                    <p className="truncate text-xs text-[var(--ink-soft)]">
                      {item.detail}
                    </p>
                  </div>
                  <time
                    dateTime={item.timestamp}
                    className="shrink-0 font-mono text-[10px] text-[var(--ink-soft)]"
                  >
                    {formatDateUtc(item.timestamp)}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {projects.length > 0 && (
        <section className="paper-panel rounded-xl p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-lg text-[var(--brown)]">
              Recent Projects
            </h2>
            <Link href="/projects" className="gold-link">
              View all ({projects.length}) <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {projects.slice(0, 4).map((project) => (
              <Link
                key={project.id}
                href={`/projects/${project.id}`}
                className="paper-inset flex items-center justify-between rounded-lg p-4 transition-colors hover:border-[var(--gold)]/60"
              >
                <div className="min-w-0">
                  <p className="truncate font-heading text-[15px] text-[var(--brown)]">
                    {project.name}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-[var(--ink-soft)]">
                    {project.description || "No description"}
                  </p>
                </div>
                <span
                  className={`ml-3 shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] ${
                    project.status === "active"
                      ? "tone-success"
                      : "tone-muted"
                  }`}
                >
                  {project.status}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={<p className="script text-sm">Loading dashboard metrics...</p>}
    >
      <DashboardOverviewContent />
    </Suspense>
  );
}
