import { GoogleGenAI } from "@google/genai";
import type { ProjectQualitySnapshot } from "../supabase/quality.ts";
import {
  aiQualityResponseSchema,
  type AiQualityAnalysis,
} from "../validations/quality.ts";
import type { ReleaseReadiness } from "../readiness/engine.ts";
import {
  getGeminiConfig,
  type GeminiConfig,
  type GeminiDeps,
  type GeminiResponseLike,
} from "./gemini.ts";

export type QualityAnalysisErrorCode =
  | "not_configured"
  | "rate_limited"
  | "invalid_response"
  | "api_error";

export interface QualityAnalysisResult {
  analysis: AiQualityAnalysis | null;
  error: { code: QualityAnalysisErrorCode; message: string } | null;
}

export interface QualityAnalysisInput {
  projectName: string;
  projectDescription?: string | null;
  decision: "GO" | "NO_GO";
  score: number;
  threshold: number;
  coveragePercent: number | null;
  passRate: number | null;
  counts: {
    totalRequirements: number;
    coveredRequirements: number;
    totalTestCases: number;
    executedTestCases: number;
    passedTestCases: number;
    failedTestCases: number;
    blockedTestCases: number;
    notExecutedTestCases: number;
    openBugs: number;
    criticalUnresolvedBugs: number;
  };
  blockingReasons: string[];
  requirementTitles: string[];
  failingTestTitles: string[];
  openBugs: Array<{ title: string; severity: string; status: string }>;
}

const AI_QUALITY_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    analysis: {
      type: "object",
      additionalProperties: false,
      properties: {
        summary: { type: "string" },
        risks: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            properties: {
              title: { type: "string" },
              severity: { type: "string", enum: ["high", "medium", "low"] },
              description: { type: "string" },
            },
            required: ["title", "severity", "description"],
          },
        },
        missing_coverage: { type: "array", items: { type: "string" } },
        recurring_failures: { type: "array", items: { type: "string" } },
        recommendations: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            properties: {
              title: { type: "string" },
              description: { type: "string" },
              priority: { type: "string", enum: ["high", "medium", "low"] },
            },
            required: ["title", "description", "priority"],
          },
        },
      },
      required: ["summary", "risks", "missing_coverage", "recurring_failures", "recommendations"],
    },
  },
  required: ["analysis"],
};

function truncate(value: string, maxLength: number): string {
  const trimmed = value.trim();
  return trimmed.length > maxLength
    ? `${trimmed.slice(0, maxLength)}...`
    : trimmed;
}

function latestFailedTestTitles(snapshot: ProjectQualitySnapshot): string[] {
  const ordered = [...snapshot.executions].sort((a, b) => {
    const delta =
      new Date(a.executed_at).getTime() - new Date(b.executed_at).getTime();
    if (delta !== 0) return delta;
    return a.id.localeCompare(b.id);
  });
  const latest = new Map<string, string>();
  for (const execution of ordered) {
    latest.set(execution.test_case_id, execution.status);
  }

  const titleById = new Map(snapshot.testCases.map((tc) => [tc.id, tc.title]));
  const failed: string[] = [];
  for (const [testCaseId, status] of latest) {
    if (status !== "failed") continue;
    failed.push(titleById.get(testCaseId) ?? testCaseId);
  }
  return failed;
}

export function buildQualityAnalysisInput(
  snapshot: ProjectQualitySnapshot,
  readiness: ReleaseReadiness
): QualityAnalysisInput {
  return {
    projectName: snapshot.project?.name ?? "Unknown project",
    projectDescription: snapshot.project?.description ?? null,
    decision: readiness.decision,
    score: readiness.score,
    threshold: readiness.threshold,
    coveragePercent: readiness.coveragePercent,
    passRate: readiness.passRate,
    counts: {
      totalRequirements: readiness.counts.totalRequirements,
      coveredRequirements: readiness.counts.coveredRequirements,
      totalTestCases: readiness.counts.totalTestCases,
      executedTestCases: readiness.counts.executedTestCases,
      passedTestCases: readiness.counts.passedTestCases,
      failedTestCases: readiness.counts.failedTestCases,
      blockedTestCases: readiness.counts.blockedTestCases,
      notExecutedTestCases: readiness.counts.notExecutedTestCases,
      openBugs: readiness.counts.openBugs,
      criticalUnresolvedBugs: readiness.counts.criticalUnresolvedBugs,
    },
    blockingReasons: readiness.blockingReasons,
    requirementTitles: snapshot.requirements.map((r) => r.title),
    failingTestTitles: latestFailedTestTitles(snapshot),
    openBugs: snapshot.bugs
      .filter((bug) => bug.status === "open" || bug.status === "in_progress")
      .map((bug) => ({
        title: bug.title,
        severity: bug.severity,
        status: bug.status,
      })),
  };
}

function formatPercent(value: number | null): string {
  return value === null ? "not measurable" : `${value}%`;
}

export function buildQualityPrompt(input: QualityAnalysisInput): string {
  const requirementLines =
    input.requirementTitles.length > 0
      ? input.requirementTitles
          .slice(0, 30)
          .map((title) => `- ${truncate(title, 160)}`)
          .join("\n")
      : "None defined.";

  const failingLines =
    input.failingTestTitles.length > 0
      ? input.failingTestTitles
          .slice(0, 15)
          .map((title) => `- ${truncate(title, 160)}`)
          .join("\n")
      : "None.";

  const bugLines =
    input.openBugs.length > 0
      ? input.openBugs
          .slice(0, 20)
          .map(
            (bug) =>
              `- [${bug.severity}/${bug.status}] ${truncate(bug.title, 160)}`
          )
          .join("\n")
      : "None.";

  const blockingLines =
    input.blockingReasons.length > 0
      ? input.blockingReasons.map((reason) => `- ${truncate(reason, 300)}`).join("\n")
      : "None.";

  return [
    "You are a senior QA manager reviewing release quality intelligence for a software project.",
    "All numbers below were computed deterministically by ShipSure. Do not recompute, alter, or invent any number.",
    "",
    `Project name: ${input.projectName}`,
    `Project description: ${
      input.projectDescription?.trim()
        ? truncate(input.projectDescription, 1500)
        : "Not provided."
    }`,
    "",
    "Deterministic release readiness:",
    `- Decision: ${input.decision}`,
    `- Score: ${input.score}/100 (GO threshold ${input.threshold})`,
    `- Requirement coverage: ${formatPercent(input.coveragePercent)} (${input.counts.coveredRequirements}/${input.counts.totalRequirements} requirements)`,
    `- Execution pass rate: ${formatPercent(input.passRate)} (${input.counts.passedTestCases} passed, ${input.counts.failedTestCases} failed, ${input.counts.blockedTestCases} blocked of ${input.counts.executedTestCases} executed; ${input.counts.notExecutedTestCases} not executed)`,
    `- Open or in-progress bugs: ${input.counts.openBugs} (critical unresolved: ${input.counts.criticalUnresolvedBugs})`,
    "",
    "Blocking reasons from the deterministic engine:",
    blockingLines,
    "",
    "Requirements:",
    requirementLines,
    "",
    "Currently failing test cases:",
    failingLines,
    "",
    "Open or in-progress bugs:",
    bugLines,
    "",
    "Produce a concise quality analysis with:",
    "- summary: 2-4 sentences explaining the quality state.",
    "- risks: up to 8 quality risks, each with title, severity (high|medium|low), and description.",
    "- missing_coverage: up to 8 specific gaps in test coverage.",
    "- recurring_failures: up to 8 recurring failure themes, only if failing tests are listed.",
    "- recommendations: up to 8 actionable recommendations, each with title, description, priority (high|medium|low).",
    "",
    "Rules:",
    "- Ground every item in the supplied requirements, test data, and bugs. Do not invent features, pages, APIs, or numbers.",
    "- The GO/NO-GO decision is fixed by the deterministic engine. Explain it; never contradict, override, or claim a different decision or score.",
    "- Do not fabricate test results, bug information, or metrics.",
    "- Return JSON only, matching the provided schema.",
  ].join("\n");
}

async function defaultGenerate(
  config: GeminiConfig,
  prompt: string
): Promise<GeminiResponseLike> {
  const ai = new GoogleGenAI({ apiKey: config.apiKey });
  const response = await ai.models.generateContent({
    model: config.model,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseJsonSchema: AI_QUALITY_JSON_SCHEMA,
      temperature: 0.4,
      maxOutputTokens: 4096,
    },
  });

  return { text: response.text };
}

function extractJsonText(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced) {
    return fenced[1];
  }

  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start >= 0 && end > start) {
    return trimmed.slice(start, end + 1);
  }

  return trimmed;
}

function invalidResponse(message: string): QualityAnalysisResult {
  return {
    analysis: null,
    error: { code: "invalid_response", message },
  };
}

export function parseQualityAnalysisResponse(
  text: string | null | undefined
): QualityAnalysisResult {
  if (!text || !text.trim()) {
    return invalidResponse("Gemini returned an empty response.");
  }

  let json: unknown;
  try {
    json = JSON.parse(extractJsonText(text));
  } catch {
    return invalidResponse("Gemini returned invalid JSON. Please try again.");
  }

  const parsed = aiQualityResponseSchema.safeParse(json);
  if (!parsed.success) {
    return invalidResponse(
      "Gemini returned an analysis that did not match the required format. Please try again."
    );
  }

  return { analysis: parsed.data.analysis, error: null };
}

function mapQualityError(error: unknown): QualityAnalysisResult {
  const status =
    typeof error === "object" && error !== null && "status" in error
      ? Number((error as { status?: unknown }).status)
      : undefined;
  const message = error instanceof Error ? error.message : String(error);

  if (
    status === 429 ||
    status === 503 ||
    /RESOURCE_EXHAUSTED|rate[_ ]limit|\b429\b|UNAVAILABLE|high demand|overloaded/i.test(
      message
    )
  ) {
    return {
      analysis: null,
      error: {
        code: "rate_limited",
        message:
          "Gemini is temporarily rate limited or in high demand. Please wait a moment and try again.",
      },
    };
  }

  return {
    analysis: null,
    error: {
      code: "api_error",
      message: "Gemini request failed. Please try again.",
    },
  };
}

/**
 * Generates advisory quality analysis with Gemini. The deterministic readiness
 * decision is passed in read-only context; AI output can never change it.
 */
export async function generateQualityAnalysis(
  input: QualityAnalysisInput,
  deps: GeminiDeps = {}
): Promise<QualityAnalysisResult> {
  const config = deps.config === undefined ? getGeminiConfig() : deps.config;

  if (!config) {
    return {
      analysis: null,
      error: {
        code: "not_configured",
        message:
          "AI quality intelligence is not configured. Add GEMINI_API_KEY to the server environment.",
      },
    };
  }

  const prompt = buildQualityPrompt(input);
  const generate = deps.generate ?? defaultGenerate;

  let response: GeminiResponseLike;
  try {
    response = await generate(config, prompt);
  } catch (error) {
    return mapQualityError(error);
  }

  return parseQualityAnalysisResponse(response.text);
}
