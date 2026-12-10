"use client";

import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type {
  ProjectRef,
  RequirementOption,
  TestCaseRecord,
} from "@/lib/test-cases/metrics";
import {
  categoryLabels,
  priorityLabels,
} from "@/lib/test-cases/labels";
import type { GeneratedTestCaseDraft } from "@/lib/validations/ai";
import {
  createTestCaseSchema,
  stepsFromText,
  testCaseCategoryOptions,
  testCasePriorityValues,
  type TestCaseCategory,
  type TestCasePriority,
} from "@/lib/validations/test-case";

interface AiTestGeneratorDialogProps {
  project: ProjectRef;
  requirements: RequirementOption[];
  onClose: () => void;
  onSaved: (testCases: TestCaseRecord[]) => void;
}

interface DraftItem {
  key: string;
  included: boolean;
  title: string;
  description: string;
  preconditions: string;
  stepsText: string;
  expectedResult: string;
  priority: TestCasePriority;
  category: TestCaseCategory;
  requirementId: string;
}

type Step = "input" | "review";

const COUNT_OPTIONS = [3, 5, 8, 10];

const inputClass =
  "flex w-full rounded-lg border border-[var(--line-strong)] bg-[var(--paper-bright)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-soft)]/70 focus-visible:border-[var(--gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]/35 disabled:opacity-50";

let draftKeySeed = 0;

function toDraftItem(draft: GeneratedTestCaseDraft): DraftItem {
  draftKeySeed += 1;
  return {
    key: `ai-draft-${draftKeySeed}`,
    included: true,
    title: draft.title,
    description: draft.description,
    preconditions: draft.preconditions,
    stepsText: draft.steps.join("\n"),
    expectedResult: draft.expected_result,
    priority: draft.priority,
    category: draft.category,
    requirementId: draft.requirement_id ?? "",
  };
}

export function AiTestGeneratorDialog({
  project,
  requirements,
  onClose,
  onSaved,
}: AiTestGeneratorDialogProps) {
  const [step, setStep] = useState<Step>("input");
  const [context, setContext] = useState(project.description ?? "");
  const [instructions, setInstructions] = useState("");
  const [count, setCount] = useState(5);
  const [selectedRequirementIds, setSelectedRequirementIds] = useState<
    string[]
  >([]);
  const [drafts, setDrafts] = useState<DraftItem[]>([]);
  const [assumptions, setAssumptions] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  function toggleRequirement(requirementId: string) {
    setSelectedRequirementIds((prev) =>
      prev.includes(requirementId)
        ? prev.filter((id) => id !== requirementId)
        : [...prev, requirementId]
    );
  }

  function updateDraft(key: string, patch: Partial<DraftItem>) {
    setDrafts((prev) =>
      prev.map((draft) => (draft.key === key ? { ...draft, ...patch } : draft))
    );
  }

  function removeDraft(key: string) {
    setDrafts((prev) => prev.filter((draft) => draft.key !== key));
  }

  async function runGeneration() {
    setGenerateError(null);
    setIsGenerating(true);

    try {
      const response = await fetch(
        `/api/projects/${project.id}/test-cases/generate`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            context,
            instructions,
            requirementIds: selectedRequirementIds,
            count,
          }),
        }
      );

      const result = (await response.json()) as {
        testCases?: GeneratedTestCaseDraft[];
        assumptions?: string[];
        error?: string;
      };

      if (!response.ok || !result.testCases) {
        setGenerateError(
          result.error ?? "Failed to generate test cases. Please try again."
        );
        return;
      }

      setDrafts(result.testCases.map(toDraftItem));
      setAssumptions(result.assumptions ?? []);
      setSaveError(null);
      setStep("review");
    } catch {
      setGenerateError(
        "Network error while generating test cases. Please try again."
      );
    } finally {
      setIsGenerating(false);
    }
  }

  async function saveSelected() {
    setSaveError(null);

    const selected = drafts.filter((draft) => draft.included);
    if (selected.length === 0) {
      setSaveError("Select at least one test case to save.");
      return;
    }

    const payloads = [];
    for (const draft of selected) {
      const parsed = createTestCaseSchema.safeParse({
        title: draft.title,
        description: draft.description,
        preconditions: draft.preconditions,
        steps: stepsFromText(draft.stepsText),
        expected_result: draft.expectedResult,
        priority: draft.priority,
        category: draft.category,
        requirement_id: draft.requirementId,
      });

      if (!parsed.success) {
        setSaveError(
          `"${draft.title || "Untitled"}" - ${parsed.error.issues[0].message}`
        );
        return;
      }

      payloads.push(parsed.data);
    }

    setIsSaving(true);
    try {
      const response = await fetch(
        `/api/projects/${project.id}/test-cases/bulk`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ testCases: payloads }),
        }
      );

      const result = (await response.json()) as {
        testCases?: TestCaseRecord[];
        error?: string;
        issues?: Array<{ message: string }>;
      };

      if (!response.ok || !result.testCases) {
        const issueMessage = result.issues?.[0]?.message;
        setSaveError(
          issueMessage
            ? `${result.error ?? "Failed to save test cases."} ${issueMessage}`
            : (result.error ?? "Failed to save test cases.")
        );
        return;
      }

      onSaved(result.testCases);
    } catch {
      setSaveError("Network error while saving test cases. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  const includedCount = drafts.filter((draft) => draft.included).length;
  const hasContextSource =
    Boolean(context.trim()) ||
    Boolean(project.description?.trim()) ||
    selectedRequirementIds.length > 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-generator-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(48,37,34,0.55)] p-4 backdrop-blur-[2px]"
    >
      <div className="max-h-[calc(100vh-2rem)] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[var(--line)] bg-[var(--paper-bright)] p-6 text-[var(--ink)] shadow-[0_40px_80px_-40px_rgba(48,37,34,0.6)] sm:p-7">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow">AI atelier</p>
            <h2
              id="ai-generator-title"
              className="mt-1.5 flex items-center gap-2.5 font-heading text-2xl text-[var(--brown)]"
            >
              <Sparkles className="h-5 w-5 text-[var(--burgundy)]" />
              Generate Test Cases with AI
            </h2>
            <p className="script mt-1 text-sm">
              Gemini drafts test cases on the server. Review and edit every case
              before saving. Nothing is saved automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI test case generator"
            className="rounded-md p-1 text-[var(--ink-soft)] hover:bg-[#efe5d2] hover:text-[var(--brown)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {generateError && (
          <div
            role="alert"
            className="tone-critical mb-4 flex items-start gap-2 rounded-lg border border-[#a64d45]/25 p-3 text-sm"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{generateError}</span>
          </div>
        )}

        {step === "input" ? (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="ai-context" className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]">
                Project description or context
              </label>
              <textarea
                id="ai-context"
                rows={4}
                value={context}
                onChange={(e) => setContext(e.target.value)}
                disabled={isGenerating}
                placeholder="Describe what the app does and the flows to test. This is prefilled from the project description when available."
                className={inputClass}
              />
              <p className="text-xs text-[var(--ink-soft)]">
                {context.length}/5000 characters
              </p>
            </div>

            <fieldset className="space-y-2">
              <legend className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]">
                Existing requirements
              </legend>
              {requirements.length === 0 ? (
                <p className="rounded-lg border border-dashed border-[#d8c9ac] bg-[#f7f0e2]/70 p-3 text-xs text-[var(--ink-soft)]">
                  This project has no requirements yet. Generation will rely on
                  the description and context above.
                </p>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-[var(--ink-soft)]">
                      Select the requirements Gemini should cover.
                    </p>
                    <div className="flex items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedRequirementIds(
                            requirements.map((requirement) => requirement.id)
                          )
                        }
                        disabled={isGenerating}
                        className="font-medium text-[var(--burgundy)] underline-offset-4 decoration-[var(--gold)] hover:underline disabled:opacity-50"
                      >
                        Select all
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedRequirementIds([])}
                        disabled={isGenerating}
                        className="font-medium text-[var(--ink-soft)] hover:underline disabled:opacity-50"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                  <div className="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-[var(--line)] bg-[#faf4e8] p-3">
                    {requirements.map((requirement) => (
                      <label
                        key={requirement.id}
                        className="flex items-start gap-2 text-sm"
                      >
                        <input
                          type="checkbox"
                          checked={selectedRequirementIds.includes(
                            requirement.id
                          )}
                          onChange={() => toggleRequirement(requirement.id)}
                          disabled={isGenerating}
                          className="mt-0.5 accent-[var(--burgundy)]"
                        />
                        <span>{requirement.title}</span>
                      </label>
                    ))}
                  </div>
                </>
              )}
            </fieldset>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label htmlFor="ai-count" className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]">
                  Number of test cases
                </label>
                <select
                  id="ai-count"
                  value={count}
                  onChange={(e) => setCount(Number(e.target.value))}
                  disabled={isGenerating}
                  className={`${inputClass} h-10`}
                >
                  {COUNT_OPTIONS.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label
                  htmlFor="ai-instructions"
                  className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]"
                >
                  Additional instructions{" "}
                  <span className="font-normal text-[var(--ink-soft)]">
                    (optional)
                  </span>
                </label>
                <input
                  id="ai-instructions"
                  type="text"
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  disabled={isGenerating}
                  placeholder="e.g. Focus on checkout and expired-session scenarios"
                  className={`${inputClass} h-10`}
                />
              </div>
            </div>

            <p className="text-xs text-[var(--ink-soft)]">
              Gemini only uses the description, selected requirements, and
              instructions you provide. It will not invent project requirements.
            </p>

            <div className="flex items-center justify-end gap-3 border-t border-[var(--line)] pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={isGenerating}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={runGeneration}
                disabled={isGenerating || !hasContextSource}
                className="bg-[var(--burgundy)] text-[var(--paper-bright)] shadow-none hover:bg-[#5f3935]"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generate Test Cases
                  </>
                )}
              </Button>
            </div>
            {!hasContextSource && (
              <p className="text-right text-xs text-[var(--ink-soft)]">
                Add a description or select at least one requirement to enable
                generation.
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <p className="flex items-center gap-2 text-sm font-medium text-[#4d5f43]">
                  <CheckCircle2 className="h-4 w-4" />
                  Generated {drafts.length} test case
                  {drafts.length === 1 ? "" : "s"}. Review before saving.
                </p>
                <p className="mt-0.5 text-xs text-[var(--ink-soft)]">
                  {includedCount} selected to save.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep("input")}
                className="self-start text-xs font-medium text-[var(--burgundy)] underline-offset-4 decoration-[var(--gold)] hover:underline"
              >
                Edit generation inputs
              </button>
            </div>

            {assumptions.length > 0 && (
              <div className="tone-warning rounded-lg border border-[#c28a43]/25 p-3 text-xs">
                <p className="font-medium">Gemini assumptions</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4">
                  {assumptions.map((assumption) => (
                    <li key={assumption}>{assumption}</li>
                  ))}
                </ul>
              </div>
            )}

            {drafts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#d8c9ac] bg-[#f7f0e2]/70 p-8 text-center">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-soft)]">
                  No generated test cases to review
                </p>
                <p className="mt-1 text-xs text-[var(--ink-soft)]">
                  Regenerate to try again with the same inputs.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {drafts.map((draft, index) => (
                  <div
                    key={draft.key}
                    className="paper-inset rounded-xl p-4"
                  >
                    <div className="mb-3 flex items-start justify-between gap-3">
                      <label className="flex items-center gap-2 text-[13px] font-medium text-[var(--brown)]">
                        <input
                          type="checkbox"
                          checked={draft.included}
                          onChange={() =>
                            updateDraft(draft.key, {
                              included: !draft.included,
                            })
                          }
                          aria-label={`Include generated test case ${index + 1}`}
                          className="accent-[var(--burgundy)]"
                        />
                        Generated case {index + 1}
                      </label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => removeDraft(draft.key)}
                        aria-label={`Remove generated test case ${index + 1}`}
                        className="text-[#8f3d36] hover:bg-[#a64d45]/10 hover:text-[#8f3d36]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>

                    <div className="space-y-3">
                      <div className="space-y-1">
                        <label
                          htmlFor={`ai-draft-title-${draft.key}`}
                          className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--ink-soft)]"
                        >
                          Title
                        </label>
                        <input
                          id={`ai-draft-title-${draft.key}`}
                          type="text"
                          value={draft.title}
                          onChange={(e) =>
                            updateDraft(draft.key, { title: e.target.value })
                          }
                          maxLength={200}
                          className={`${inputClass} h-9`}
                        />
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1">
                          <label
                            htmlFor={`ai-draft-description-${draft.key}`}
                            className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--ink-soft)]"
                          >
                            Description
                          </label>
                          <textarea
                            id={`ai-draft-description-${draft.key}`}
                            rows={2}
                            value={draft.description}
                            onChange={(e) =>
                              updateDraft(draft.key, {
                                description: e.target.value,
                              })
                            }
                            className={inputClass}
                          />
                        </div>
                        <div className="space-y-1">
                          <label
                            htmlFor={`ai-draft-preconditions-${draft.key}`}
                            className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--ink-soft)]"
                          >
                            Preconditions
                          </label>
                          <textarea
                            id={`ai-draft-preconditions-${draft.key}`}
                            rows={2}
                            value={draft.preconditions}
                            onChange={(e) =>
                              updateDraft(draft.key, {
                                preconditions: e.target.value,
                              })
                            }
                            className={inputClass}
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor={`ai-draft-steps-${draft.key}`}
                          className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--ink-soft)]"
                        >
                          Test steps{" "}
                          <span className="font-normal text-[var(--ink-soft)]">
                            (one per line)
                          </span>
                        </label>
                        <textarea
                          id={`ai-draft-steps-${draft.key}`}
                          rows={3}
                          value={draft.stepsText}
                          onChange={(e) =>
                            updateDraft(draft.key, {
                              stepsText: e.target.value,
                            })
                          }
                          className={`${inputClass} font-mono`}
                        />
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor={`ai-draft-expected-${draft.key}`}
                          className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--ink-soft)]"
                        >
                          Expected result
                        </label>
                        <textarea
                          id={`ai-draft-expected-${draft.key}`}
                          rows={2}
                          value={draft.expectedResult}
                          onChange={(e) =>
                            updateDraft(draft.key, {
                              expectedResult: e.target.value,
                            })
                          }
                          className={inputClass}
                        />
                      </div>

                      <div className="grid gap-3 sm:grid-cols-3">
                        <div className="space-y-1">
                          <label
                            htmlFor={`ai-draft-priority-${draft.key}`}
                            className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--ink-soft)]"
                          >
                            Priority
                          </label>
                          <select
                            id={`ai-draft-priority-${draft.key}`}
                            value={draft.priority}
                            onChange={(e) =>
                              updateDraft(draft.key, {
                                priority: e.target.value as TestCasePriority,
                              })
                            }
                            className={`${inputClass} h-9`}
                          >
                            {testCasePriorityValues.map((value) => (
                              <option key={value} value={value}>
                                {priorityLabels[value]}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="space-y-1">
                          <label
                            htmlFor={`ai-draft-category-${draft.key}`}
                            className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--ink-soft)]"
                          >
                            Category
                          </label>
                          <select
                            id={`ai-draft-category-${draft.key}`}
                            value={draft.category}
                            onChange={(e) =>
                              updateDraft(draft.key, {
                                category: e.target.value as TestCaseCategory,
                              })
                            }
                            className={`${inputClass} h-9`}
                          >
                            {(testCaseCategoryOptions.includes(draft.category)
                              ? testCaseCategoryOptions
                              : [...testCaseCategoryOptions, draft.category]
                            ).map((value) => (
                              <option key={value} value={value}>
                                {categoryLabels[value]}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="space-y-1">
                          <label
                            htmlFor={`ai-draft-requirement-${draft.key}`}
                            className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--ink-soft)]"
                          >
                            Requirement
                          </label>
                          <select
                            id={`ai-draft-requirement-${draft.key}`}
                            value={draft.requirementId}
                            onChange={(e) =>
                              updateDraft(draft.key, {
                                requirementId: e.target.value,
                              })
                            }
                            disabled={requirements.length === 0}
                            className={`${inputClass} h-9`}
                          >
                            <option value="">No requirement</option>
                            {requirements.map((requirement) => (
                              <option
                                key={requirement.id}
                                value={requirement.id}
                              >
                                {requirement.title}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {saveError && (
              <div
                role="alert"
                className="tone-critical flex items-start gap-2 rounded-lg border border-[#a64d45]/25 p-3 text-sm"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{saveError}</span>
              </div>
            )}

            <div className="flex flex-col justify-end gap-2 border-t border-[var(--line)] pt-4 sm:flex-row sm:items-center">
              <Button
                type="button"
                variant="outline"
                onClick={runGeneration}
                disabled={isGenerating || isSaving}
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Regenerating...
                  </>
                ) : (
                  <>
                    <RefreshCw className="h-4 w-4" />
                    Regenerate
                  </>
                )}
              </Button>
              <Button
                type="button"
                onClick={saveSelected}
                disabled={isSaving || isGenerating || includedCount === 0}
                className="bg-[var(--burgundy)] text-[var(--paper-bright)] shadow-none hover:bg-[#5f3935]"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  `Save ${includedCount} Selected Case${
                    includedCount === 1 ? "" : "s"
                  }`
                )}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
