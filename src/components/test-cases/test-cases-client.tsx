"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/editorial";
import { AiTestGeneratorDialog } from "./ai-test-generator-dialog";
import { DeleteTestCaseDialog } from "./delete-test-case-dialog";
import { ExecutionStatusBadge, PriorityBadge, CategoryBadge } from "./status-badge";
import { TestCaseFormDialog } from "./test-case-form-dialog";
import { Toast, type ToastMessage } from "./toast";
import {
  categoryLabels,
  executionStatusLabels,
  formatDateTimeUtc,
  priorityLabels,
  prioritySortOrder,
} from "@/lib/test-cases/labels";
import { computeTestCaseMetrics } from "@/lib/test-cases/metrics";
import type {
  ProjectRef,
  RequirementOption,
  TestCaseMetrics,
  TestCaseRecord,
  TestCaseWithLatest,
  TestExecutionRecord,
} from "@/lib/test-cases/metrics";
import {
  testCaseCategoryOptions,
  testCasePriorityValues,
  type TestCaseCategory,
  type TestCasePriority,
} from "@/lib/validations/test-case";

interface TestCasesClientProps {
  project: ProjectRef;
  requirements: RequirementOption[];
  initialTestCases: TestCaseWithLatest[];
  initialMetrics: TestCaseMetrics;
}

type StatusFilter = "all" | "passed" | "failed" | "blocked" | "not_executed";
type SortOption = "newest" | "oldest" | "title" | "priority";

const PAGE_SIZE = 10;

export function TestCasesClient({
  project,
  requirements,
  initialTestCases,
  initialMetrics,
}: TestCasesClientProps) {
  const router = useRouter();
  const [testCases, setTestCases] =
    useState<TestCaseWithLatest[]>(initialTestCases);
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<"all" | TestCasePriority>(
    "all"
  );
  const [categoryFilter, setCategoryFilter] = useState<
    "all" | TestCaseCategory
  >("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [page, setPage] = useState(1);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showAiGenerator, setShowAiGenerator] = useState(false);
  const [editingTestCase, setEditingTestCase] =
    useState<TestCaseWithLatest | null>(null);
  const [deletingTestCase, setDeletingTestCase] =
    useState<TestCaseWithLatest | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const dismissToast = useCallback(() => setToast(null), []);

  const legacyCategoryFilters = Array.from(
    new Set(testCases.map((testCase) => testCase.category))
  ).filter((category) => !testCaseCategoryOptions.includes(category));

  const metrics = computeTestCaseMetrics(
    testCases,
    testCases
      .map((tc) => tc.latestExecution)
      .filter(
        (execution): execution is TestExecutionRecord => execution !== null
      )
  );

  const normalizedSearch = search.trim().toLowerCase();
  const filtered = testCases.filter((testCase) => {
    if (
      normalizedSearch &&
      !testCase.title.toLowerCase().includes(normalizedSearch)
    ) {
      return false;
    }
    if (priorityFilter !== "all" && testCase.priority !== priorityFilter) {
      return false;
    }
    if (categoryFilter !== "all" && testCase.category !== categoryFilter) {
      return false;
    }
    const latestStatus = testCase.latestExecution?.status ?? "not_executed";
    if (statusFilter !== "all" && latestStatus !== statusFilter) {
      return false;
    }
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    switch (sortBy) {
      case "oldest":
        return a.created_at.localeCompare(b.created_at);
      case "title":
        return a.title.localeCompare(b.title);
      case "priority":
        return (
          prioritySortOrder[a.priority] - prioritySortOrder[b.priority] ||
          b.created_at.localeCompare(a.created_at)
        );
      default:
        return b.created_at.localeCompare(a.created_at);
    }
  });

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visible = sorted.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  function resetPageAnd<T>(setter: (value: T) => void) {
    return (value: T) => {
      setter(value);
      setPage(1);
    };
  }

  function clearFilters() {
    setSearch("");
    setPriorityFilter("all");
    setCategoryFilter("all");
    setStatusFilter("all");
    setPage(1);
  }

  function handleCreated(testCase: TestCaseRecord) {
    setTestCases((prev) => [{ ...testCase, latestExecution: null }, ...prev]);
    setShowCreateDialog(false);
    setToast({
      message: `Test case "${testCase.title}" created.`,
      variant: "success",
    });
    router.refresh();
  }

  function handleUpdated(updated: TestCaseRecord) {
    setTestCases((prev) =>
      prev.map((testCase) =>
        testCase.id === updated.id
          ? { ...updated, latestExecution: testCase.latestExecution }
          : testCase
      )
    );
    setEditingTestCase(null);
    setToast({
      message: `Test case "${updated.title}" updated.`,
      variant: "success",
    });
    router.refresh();
  }

  function handleAiSaved(created: TestCaseRecord[]) {
    setTestCases((prev) => [
      ...created.map((testCase) => ({ ...testCase, latestExecution: null })),
      ...prev,
    ]);
    setShowAiGenerator(false);
    setToast({
      message: `${created.length} AI-generated test case${
        created.length === 1 ? "" : "s"
      } saved.`,
      variant: "success",
    });
    router.refresh();
  }

  function handleDeleted(testCaseId: string) {
    const deleted = testCases.find((testCase) => testCase.id === testCaseId);
    setTestCases((prev) => prev.filter((testCase) => testCase.id !== testCaseId));
    setDeletingTestCase(null);
    setToast({
      message: deleted
        ? `Test case "${deleted.title}" deleted.`
        : "Test case deleted.",
      variant: "success",
    });
    router.refresh();
  }

  const hasActiveFilters =
    Boolean(search) ||
    priorityFilter !== "all" ||
    categoryFilter !== "all" ||
    statusFilter !== "all";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Link
            href={`/projects/${project.id}`}
            className="text-[13px] font-medium text-[var(--ink-soft)] transition-colors hover:text-[var(--burgundy)]"
          >
            ← {project.name}
          </Link>
          <div className="mt-2">
            <Eyebrow>The proving ground</Eyebrow>
          </div>
          <h1 className="mt-2 font-heading text-3xl leading-tight text-[var(--brown)]">
            Test Cases
          </h1>
          <p className="script mt-1 text-sm">
            Create, generate, organize and manually execute test cases for this
            project.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => setShowAiGenerator(true)}>
            <Sparkles className="h-4 w-4 text-[var(--burgundy)]" />
            Generate with AI
          </Button>
          <Button onClick={() => setShowCreateDialog(true)}>
            <Plus className="h-4 w-4" />
            New Test Case
          </Button>
        </div>
      </div>

      <section
        aria-label="Test case status summary"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
      >
        {[
          { label: "Total", value: metrics.totalTestCases },
          { label: "Passed", value: metrics.passedTestCases },
          { label: "Failed", value: metrics.failedTestCases },
          { label: "Blocked", value: metrics.blockedTestCases },
          { label: "Not Executed", value: metrics.notExecutedTestCases },
          {
            label: "Pass Rate",
            value:
              metrics.passRate === null ? "N/A" : `${metrics.passRate}%`,
          },
        ].map((item) => (
          <div key={item.label} className="paper-panel rounded-xl p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]">
              {item.label}
            </p>
            <p className="serif-number mt-1.5 text-2xl text-[var(--brown)]">
              {item.value}
            </p>
          </div>
        ))}
      </section>
      <p className="-mt-4 text-[11px] text-[var(--ink-soft)]">
        Status summary uses the latest execution per test case.{" "}
        {initialMetrics.totalExecutions} historical execution record
        {initialMetrics.totalExecutions === 1 ? "" : "s"} tracked separately.
      </p>

      <div className="paper-panel rounded-xl p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-1.5 lg:col-span-2">
            <label
              htmlFor="test-case-search"
              className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]"
            >
              Search by title
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-soft)]" />
              <input
                id="test-case-search"
                type="search"
                value={search}
                onChange={(e) => resetPageAnd(setSearch)(e.target.value)}
                placeholder="Search test cases..."
                className="flex h-9 w-full rounded-md border border-[var(--line-strong)] bg-[var(--paper-bright)] pl-9 pr-3 py-2 text-sm text-[var(--brown)] placeholder:text-[var(--ink-soft)]/70 focus-visible:border-[var(--gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]/35"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="test-case-priority-filter"
              className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]"
            >
              Priority
            </label>
            <select
              id="test-case-priority-filter"
              value={priorityFilter}
              onChange={(e) =>
                resetPageAnd(setPriorityFilter)(
                  e.target.value as "all" | TestCasePriority
                )
              }
              className="flex h-9 w-full rounded-md border border-[var(--line-strong)] bg-[var(--paper-bright)] px-3 py-2 text-sm text-[var(--brown)] focus-visible:border-[var(--gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]/35"
            >
              <option value="all">All priorities</option>
              {testCasePriorityValues.map((value) => (
                <option key={value} value={value}>
                  {priorityLabels[value]}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="test-case-category-filter"
              className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]"
            >
              Category
            </label>
            <select
              id="test-case-category-filter"
              value={categoryFilter}
              onChange={(e) =>
                resetPageAnd(setCategoryFilter)(
                  e.target.value as "all" | TestCaseCategory
                )
              }
              className="flex h-9 w-full rounded-md border border-[var(--line-strong)] bg-[var(--paper-bright)] px-3 py-2 text-sm text-[var(--brown)] focus-visible:border-[var(--gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]/35"
            >
              <option value="all">All categories</option>
              {[...testCaseCategoryOptions, ...legacyCategoryFilters].map((value) => (
                <option key={value} value={value}>
                  {categoryLabels[value]}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="test-case-status-filter"
              className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]"
            >
              Latest status
            </label>
            <select
              id="test-case-status-filter"
              value={statusFilter}
              onChange={(e) =>
                resetPageAnd(setStatusFilter)(e.target.value as StatusFilter)
              }
              className="flex h-9 w-full rounded-md border border-[var(--line-strong)] bg-[var(--paper-bright)] px-3 py-2 text-sm text-[var(--brown)] focus-visible:border-[var(--gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]/35"
            >
              <option value="all">All statuses</option>
              {(["passed", "failed", "blocked"] as const).map((value) => (
                <option key={value} value={value}>
                  {executionStatusLabels[value]}
                </option>
              ))}
              <option value="not_executed">Not executed</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-col justify-between gap-3 border-t border-[var(--line)] pt-3 text-sm sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor="test-case-sort"
              className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]"
            >
              Sort by
            </label>
            <select
              id="test-case-sort"
              value={sortBy}
              onChange={(e) => resetPageAnd(setSortBy)(e.target.value as SortOption)}
              className="h-8 rounded-md border border-[var(--line-strong)] bg-[var(--paper-bright)] px-2 text-xs text-[var(--brown)] focus-visible:border-[var(--gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]/35"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="title">Title A–Z</option>
              <option value="priority">Priority (highest first)</option>
            </select>
            <span className="text-[11px] text-[var(--ink-soft)]">
              {sorted.length} of {testCases.length} shown
            </span>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="gold-link"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {testCases.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--line-strong)] bg-[#f8f1e3]/60 p-12 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-[var(--gold)]/50 text-[var(--burgundy)]">
            <ClipboardCheck className="h-6 w-6" />
          </div>
          <h2 className="font-heading text-xl text-[var(--brown)]">
            No test cases yet
          </h2>
          <p className="script mx-auto mt-1.5 max-w-md text-sm">
            Create your first test case to start tracking manual verification
            and execution history.
          </p>
          <Button className="mt-5" onClick={() => setShowCreateDialog(true)}>
            <Plus className="h-4 w-4" />
            Create First Test Case
          </Button>
        </div>
      ) : sorted.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--line-strong)] bg-[#f8f1e3]/60 p-10 text-center">
          <p className="font-heading text-lg text-[var(--brown)]">
            No test cases match your filters
          </p>
          <p className="script mt-1 text-sm">
            Try a different search term or clear the active filters.
          </p>
          <Button variant="outline" className="mt-4" onClick={clearFilters}>
            Clear filters
          </Button>
        </div>
      ) : (
        <>
          <div className="paper-panel hidden overflow-hidden rounded-xl md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--line)] bg-[#f4ebda] text-[10px] uppercase tracking-[0.14em] text-[var(--ink-soft)]">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Test Case
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Priority
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Category
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Requirement
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Latest Status
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Last Executed
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {visible.map((testCase) => (
                  <tr
                    key={testCase.id}
                    className="align-top transition-colors hover:bg-[#faf4e8]/70"
                  >
                    <td className="px-4 py-3">
                      <Link
                        href={`/projects/${project.id}/test-cases/${testCase.id}`}
                        className="font-medium text-[var(--brown)] hover:text-[var(--burgundy)] hover:underline"
                      >
                        {testCase.title}
                      </Link>
                      {testCase.description && (
                        <p className="mt-0.5 line-clamp-1 text-xs text-[var(--ink-soft)]">
                          {testCase.description}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <PriorityBadge priority={testCase.priority} />
                    </td>
                    <td className="px-4 py-3">
                      <CategoryBadge category={testCase.category} />
                    </td>
                    <td className="max-w-[12rem] px-4 py-3 text-xs text-[var(--ink-soft)]">
                      <span className="line-clamp-2">
                        {testCase.requirements?.title ?? "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <ExecutionStatusBadge
                        status={testCase.latestExecution?.status ?? null}
                      />
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-[var(--ink-soft)]">
                      {testCase.latestExecution
                        ? formatDateTimeUtc(testCase.latestExecution.executed_at)
                        : "Never"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          href={`/projects/${project.id}/test-cases/${testCase.id}`}
                          className={buttonVariants({
                            variant: "outline",
                            size: "sm",
                          })}
                        >
                          Open
                        </Link>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => setEditingTestCase(testCase)}
                          aria-label={`Edit ${testCase.title}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => setDeletingTestCase(testCase)}
                          aria-label={`Delete ${testCase.title}`}
                          className="text-[#8f3d36] hover:bg-[#a64d45]/10 hover:text-[#8f3d36]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid gap-3 md:hidden">
            {visible.map((testCase) => (
              <div
                key={testCase.id}
                className="paper-panel rounded-xl p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <Link
                    href={`/projects/${project.id}/test-cases/${testCase.id}`}
                    className="font-medium text-[var(--brown)] hover:text-[var(--burgundy)] hover:underline"
                  >
                    {testCase.title}
                  </Link>
                  <ExecutionStatusBadge
                    status={testCase.latestExecution?.status ?? null}
                  />
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <PriorityBadge priority={testCase.priority} />
                  <CategoryBadge category={testCase.category} />
                </div>
                {testCase.requirements?.title && (
                  <p className="mt-2 text-xs text-[var(--ink-soft)]">
                    Requirement: {testCase.requirements.title}
                  </p>
                )}
                <p className="mt-2 text-xs text-[var(--ink-soft)]">
                  Last executed:{" "}
                  {testCase.latestExecution
                    ? formatDateTimeUtc(testCase.latestExecution.executed_at)
                    : "Never"}
                </p>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--line)] pt-3">
                  <Link
                    href={`/projects/${project.id}/test-cases/${testCase.id}`}
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    Open
                  </Link>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => setEditingTestCase(testCase)}
                      aria-label={`Edit ${testCase.title}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => setDeletingTestCase(testCase)}
                      aria-label={`Delete ${testCase.title}`}
                      className="text-[#8f3d36] hover:bg-[#a64d45]/10 hover:text-[#8f3d36]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-[11px] text-[var(--ink-soft)]">
                Page {currentPage} of {totalPages}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(currentPage - 1)}
                  disabled={currentPage <= 1}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(currentPage + 1)}
                  disabled={currentPage >= totalPages}
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {showAiGenerator && (
        <AiTestGeneratorDialog
          project={project}
          requirements={requirements}
          onClose={() => setShowAiGenerator(false)}
          onSaved={handleAiSaved}
        />
      )}

      {showCreateDialog && (
        <TestCaseFormDialog
          mode="create"
          projectId={project.id}
          requirements={requirements}
          onClose={() => setShowCreateDialog(false)}
          onSuccess={handleCreated}
        />
      )}

      {editingTestCase && (
        <TestCaseFormDialog
          mode="edit"
          projectId={project.id}
          requirements={requirements}
          initialTestCase={editingTestCase}
          onClose={() => setEditingTestCase(null)}
          onSuccess={handleUpdated}
        />
      )}

      {deletingTestCase && (
        <DeleteTestCaseDialog
          testCase={deletingTestCase}
          hasExecutionHistory={Boolean(deletingTestCase.latestExecution)}
          onClose={() => setDeletingTestCase(null)}
          onDeleted={handleDeleted}
        />
      )}

      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}
