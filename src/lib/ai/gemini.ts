import { GoogleGenAI } from "@google/genai";
import {
  aiGenerationResponseSchema,
  toGeneratedDraft,
  type GeneratedTestCaseDraft,
} from "../validations/ai.ts";

export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash";

export interface GeminiConfig {
  apiKey: string;
  model: string;
}

export interface GenerationRequirement {
  id: string;
  title: string;
  description?: string | null;
}

export interface TestGenerationInput {
  projectName: string;
  projectDescription?: string | null;
  context?: string;
  instructions?: string;
  requirements: GenerationRequirement[];
  count: number;
}

export type GeminiErrorCode =
  | "not_configured"
  | "rate_limited"
  | "invalid_response"
  | "api_error";

export interface TestGenerationResult {
  drafts: GeneratedTestCaseDraft[];
  assumptions: string[];
  error: { code: GeminiErrorCode; message: string } | null;
}

export interface GeminiResponseLike {
  text?: string | null;
}

export type GeminiGenerateFn = (
  config: GeminiConfig,
  prompt: string
) => Promise<GeminiResponseLike>;

export interface GeminiDeps {
  config?: GeminiConfig | null;
  generate?: GeminiGenerateFn;
}

export function getGeminiConfig(env?: {
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
}): GeminiConfig | null {
  const apiKey = (
    env ? env.GEMINI_API_KEY : process.env.GEMINI_API_KEY
  )?.trim();
  if (!apiKey) {
    return null;
  }

  const model = (
    env ? env.GEMINI_MODEL : process.env.GEMINI_MODEL
  )?.trim();

  return {
    apiKey,
    model: model || DEFAULT_GEMINI_MODEL,
  };
}

const AI_RESPONSE_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    test_cases: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          title: { type: "string" },
          description: { type: "string" },
          preconditions: { type: "string" },
          steps: {
            type: "array",
            items: { type: "string" },
          },
          expected_result: { type: "string" },
          priority: {
            type: "string",
            enum: ["low", "medium", "high", "critical"],
          },
          category: {
            type: "string",
            enum: [
              "functional",
              "negative",
              "boundary",
              "security",
              "performance",
              "usability",
            ],
          },
          requirement_index: {
            type: "integer",
          },
        },
        required: [
          "title",
          "description",
          "preconditions",
          "steps",
          "expected_result",
          "priority",
          "category",
          "requirement_index",
        ],
      },
    },
    assumptions: {
      type: "array",
      items: { type: "string" },
    },
  },
  required: ["test_cases"],
};

function truncate(value: string, maxLength: number): string {
  const trimmed = value.trim();
  return trimmed.length > maxLength
    ? `${trimmed.slice(0, maxLength)}...`
    : trimmed;
}

export function buildGenerationPrompt(input: TestGenerationInput): string {
  const requirementLines =
    input.requirements.length > 0
      ? input.requirements
          .map((requirement, index) => {
            const description = requirement.description
              ? ` - ${truncate(requirement.description, 600)}`
              : "";
            return `${index + 1}. ${requirement.title}${description}`;
          })
          .join("\n")
      : "None provided.";

  const projectDescription = input.projectDescription?.trim()
    ? truncate(input.projectDescription, 2000)
    : "Not provided.";
  const additionalContext = input.context?.trim()
    ? truncate(input.context, 3000)
    : "Not provided.";
  const instructions = input.instructions?.trim()
    ? truncate(input.instructions, 1500)
    : "None.";

  return [
    "You are a senior QA engineer generating manual test cases for a software project.",
    "",
    `Project name: ${input.projectName}`,
    `Project description: ${projectDescription}`,
    "",
    "Selected requirements (reference them only by their 1-based index):",
    requirementLines,
    "",
    `Additional context from the user: ${additionalContext}`,
    `Extra instructions: ${instructions}`,
    "",
    `Generate exactly ${input.count} test cases.`,
    "",
    "Rules:",
    "- Ground every test case in the supplied project description, context, or requirements.",
    "- Do not invent features, pages, APIs, or requirements that were not supplied.",
    "- Include normal functional scenarios and, where relevant, negative or edge-case scenarios.",
    "- Each test case needs concrete, executable steps and one clear expected result.",
    `- category must be one of: functional, negative, boundary, security, performance, usability.`,
    `- priority must be one of: low, medium, high, critical.`,
    "- requirement_index must be the 1-based index of the requirement the case verifies, or 0 when no requirement applies.",
    "- If the supplied context is thin, make reasonable assumptions and list them in assumptions.",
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
      responseJsonSchema: AI_RESPONSE_JSON_SCHEMA,
      temperature: 0.8,
      maxOutputTokens: 8192,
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

function invalidResponse(message: string): TestGenerationResult {
  return {
    drafts: [],
    assumptions: [],
    error: { code: "invalid_response", message },
  };
}

export function parseGenerationResponse(
  text: string | null | undefined,
  requirements: Array<{ id: string }>
): TestGenerationResult {
  if (!text || !text.trim()) {
    return invalidResponse("Gemini returned an empty response.");
  }

  let json: unknown;
  try {
    json = JSON.parse(extractJsonText(text));
  } catch {
    return invalidResponse(
      "Gemini returned invalid JSON. Please try again."
    );
  }

  const parsed = aiGenerationResponseSchema.safeParse(json);
  if (!parsed.success) {
    return invalidResponse(
      "Gemini returned test cases that did not match the required format. Please try again."
    );
  }

  return {
    drafts: parsed.data.test_cases.map((testCase) =>
      toGeneratedDraft(testCase, requirements)
    ),
    assumptions: parsed.data.assumptions,
    error: null,
  };
}

function mapGenerationError(error: unknown): TestGenerationResult {
  const status =
    typeof error === "object" && error !== null && "status" in error
      ? Number((error as { status?: unknown }).status)
      : undefined;
  const message = error instanceof Error ? error.message : String(error);

  if (
    status === 429 ||
    /RESOURCE_EXHAUSTED|rate[_ ]limit|\b429\b/i.test(message)
  ) {
    return {
      drafts: [],
      assumptions: [],
      error: {
        code: "rate_limited",
        message: "Gemini rate limit reached. Please wait a moment and try again.",
      },
    };
  }

  return {
    drafts: [],
    assumptions: [],
    error: {
      code: "api_error",
      message: "Gemini request failed. Please try again.",
    },
  };
}

/**
 * Generates test case drafts with Gemini. The caller receives validated drafts
 * only; nothing is persisted here.
 */
export async function generateTestCases(
  input: TestGenerationInput,
  deps: GeminiDeps = {}
): Promise<TestGenerationResult> {
  const config = deps.config === undefined ? getGeminiConfig() : deps.config;

  if (!config) {
    return {
      drafts: [],
      assumptions: [],
      error: {
        code: "not_configured",
        message:
          "AI generation is not configured. Add GEMINI_API_KEY to the server environment.",
      },
    };
  }

  const prompt = buildGenerationPrompt(input);
  const generate = deps.generate ?? defaultGenerate;

  let response: GeminiResponseLike;
  try {
    response = await generate(config, prompt);
  } catch (error) {
    return mapGenerationError(error);
  }

  const result = parseGenerationResponse(response.text, input.requirements);
  if (result.error) {
    return result;
  }

  return { ...result, drafts: result.drafts.slice(0, input.count) };
}
