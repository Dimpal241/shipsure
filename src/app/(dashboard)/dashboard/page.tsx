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
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Real-time overview of your projects, test coverage, open bugs, and
            release readiness.
          </p>
        </div>
        <Link
          href="/projects"
          className={buttonVariants({ variant: "default", size: "default" })}
        >
          <FolderKanban className="h-4 w-4" />
          Manage Projects
        </Link>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Failed to load dashboard data: {error}</span>
        </div>
      )}

      <section
        aria-label="Key metrics"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">
              Total Projects
            </span>
            <FolderKanban className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-3 text-3xl font-bold">{metrics.totalProjects}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {metrics.activeProjects} active
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">
              Total Test Cases
            </span>
            <ClipboardCheck className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-3 text-3xl font-bold">{metrics.totalTestCases}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Across all your projects
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">
              Test Executions
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-3 flex items-baseline gap-4">
            <span className="inline-flex items-center gap-1 text-2xl font-bold text-emerald-600">
              {metrics.passedExecutions}
              <span className="text-xs font-medium text-muted-foreground">
                Passed
              </span>
            </span>
            <span className="inline-flex items-center gap-1 text-2xl font-bold text-destructive">
              {metrics.failedExecutions}
              <span className="text-xs font-medium text-muted-foreground">
                Failed
              </span>
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {metrics.totalExecutions} total runs
            {metrics.blockedExecutions > 0
              ? ` · ${metrics.blockedExecutions} blocked`
              : ""}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">
              Open Bugs
            </span>
            <Bug className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-3 text-3xl font-bold">{metrics.openBugs}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Open or in progress
          </p>
        </div>
      </section>

      <section
        aria-label="Coverage and quality analytics"
        className="grid gap-4 lg:grid-cols-3"
      >
        <div className="rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xs">
          <h2 className="text-sm font-semibold">Requirement Coverage</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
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

        <div className="rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xs">
          <h2 className="text-sm font-semibold">Execution Outcomes</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Passed, failed, and blocked across all runs
          </p>
          <ExecutionOutcomeChart
            passed={metrics.passedExecutions}
            failed={metrics.failedExecutions}
            blocked={metrics.blockedExecutions}
          />
        </div>

        <div className="rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xs">
          <h2 className="text-sm font-semibold">Bug Severity Distribution</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            All logged bugs by severity
          </p>
          <BugSeverityChart counts={metrics.bugSeverityCounts} />
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" />
              <h2 className="text-base font-semibold">
                Overall Release Readiness
              </h2>
            </div>
            {metrics.averageReadinessScore !== null && (
              <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                Avg {metrics.averageReadinessScore}/100
              </span>
            )}
          </div>

          {metrics.totalReportsCount === 0 ? (
            <div className="mt-6 rounded-lg border border-dashed border-border bg-muted/30 p-6 text-center">
              <p className="text-sm font-medium">
                No release-readiness reports yet
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Readiness scores and GO / NO-GO indicators will appear here once
                quality reports are generated for your projects.
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs text-muted-foreground">
                  <span>Average Readiness Score</span>
                  <span className="font-medium text-foreground">
                    {metrics.averageReadinessScore}%
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${metrics.averageReadinessScore ?? 0}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="flex items-center gap-2 rounded-lg border border-border p-3">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <div>
                    <p className="text-lg font-semibold">
                      {metrics.goReportsCount}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      GO Decisions
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 rounded-lg border border-border p-3">
                  <XCircle className="h-4 w-4 text-destructive" />
                  <div>
                    <p className="text-lg font-semibold">
                      {metrics.noGoReportsCount}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      NO-GO Decisions
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-primary" />
              <h2 className="text-base font-semibold">Recent Activity</h2>
            </div>
            <Link
              href="/projects"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              All projects <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          {metrics.recentActivity.length === 0 ? (
            <div className="mt-6 rounded-lg border border-dashed border-border bg-muted/30 p-6 text-center">
              <p className="text-sm font-medium">No activity recorded yet</p>
              <p className="mt-1 text-xs text-muted-foreground">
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
            <ul className="mt-4 divide-y divide-border/60">
              {metrics.recentActivity.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start justify-between gap-3 py-2.5 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{item.title}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {item.detail}
                    </p>
                  </div>
                  <time
                    dateTime={item.timestamp}
                    className="shrink-0 text-xs text-muted-foreground"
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
        <section className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Recent Projects</h2>
            <Link
              href="/projects"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              View all ({projects.length}) <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {projects.slice(0, 4).map((project) => (
              <Link
                key={project.id}
                href={`/projects/${project.id}`}
                className="flex items-center justify-between rounded-lg border border-border p-4 transition-colors hover:bg-muted/40"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{project.name}</p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {project.description || "No description"}
                  </p>
                </div>
                <span
                  className={`ml-3 shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    project.status === "active"
                      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      : "bg-muted text-muted-foreground"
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
      fallback={
        <div className="text-sm text-muted-foreground">
          Loading dashboard metrics...
        </div>
      }
    >
      <DashboardOverviewContent />
    </Suspense>
  );
}
