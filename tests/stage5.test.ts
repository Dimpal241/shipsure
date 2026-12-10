import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import {
  buildGenerationPrompt,
  generateTestCases,
  getGeminiConfig,
  parseGenerationResponse,
  type GeminiDeps,
  type TestGenerationInput,
} from "../src/lib/ai/gemini.ts";
import {
  bulkSaveTestCasesSchema,
  generateTestCasesRequestSchema,
  normalizeGeneratedCategory,
  toGeneratedDraft,
} from "../src/lib/validations/ai.ts";
import { createTestCaseSchema } from "../src/lib/validations/test-case.ts";

const repoRoot = process.cwd();

function readSource(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), "utf8");
}

const requirementIdOne = "11111111-1111-4111-8111-111111111111";
const requirementIdTwo = "22222222-2222-4222-8222-222222222222";

const requirements = [
  { id: requirementIdOne, title: "User authentication" },
  { id: requirementIdTwo, title: "Project dashboard" },
];

const input: TestGenerationInput = {
  projectName: "ShipSure",
  projectDescription: "Testing and launch readiness copilot.",
  requirements,
  count: 2,
};

function validModelPayload() {
  return {
    test_cases: [
      {
        title: "Sign in with valid credentials",
        description: "Verify a confirmed user can sign in.",
        preconditions: "A confirmed test account exists.",
        steps: [
          "Open the login page",
          "Enter valid email and password",
          "Submit the form",
        ],
        expected_result: "The user lands on the dashboard.",
        priority: "High",
        category: "Functional",
        requirement_index: 1,
      },
      {
        title: "Sign in with an invalid password",
        description: "Negative authentication scenario.",
        preconditions: "A confirmed test account exists.",
        steps: ["Open the login page", "Enter a wrong password", "Submit"],
        expected_result: "An invalid-credentials error is shown.",
        priority: "medium",
        category: "edge case",
        requirement_index: 2,
      },
    ],
    assumptions: ["Email confirmation is enabled."],
  };
}

function depsReturning(payload: unknown): GeminiDeps {
  return {
    config: { apiKey: "test-key", model: "test-model" },
    generate: async () => ({ text: JSON.stringify(payload) }),
  };
}

test("valid Gemini response is parsed, normalized, and mapped to requirements", async () => {
  const result = await generateTestCases(input, depsReturning(validModelPayload()));

  assert.equal(result.error, null);
  assert.equal(result.drafts.length, 2);
  assert.deepEqual(result.assumptions, ["Email confirmation is enabled."]);

  assert.equal(result.drafts[0].priority, "high");
  assert.equal(result.drafts[0].category, "functional");
  assert.equal(result.drafts[0].requirement_id, requirementIdOne);
  assert.deepEqual(result.drafts[0].steps, [
    "Open the login page",
    "Enter valid email and password",
    "Submit the form",
  ]);

  assert.equal(result.drafts[1].category, "boundary");
  assert.equal(result.drafts[1].requirement_id, requirementIdTwo);
});

test("code-fenced JSON is accepted", () => {
  const fenced = `\`\`\`json\n${JSON.stringify(validModelPayload())}\n\`\`\``;
  const result = parseGenerationResponse(fenced, requirements);

  assert.equal(result.error, null);
  assert.equal(result.drafts.length, 2);
});

test("invalid JSON is rejected without returning drafts", () => {
  const result = parseGenerationResponse("not-json {", requirements);

  assert.equal(result.error?.code, "invalid_response");
  assert.deepEqual(result.drafts, []);
});

test("malformed or incomplete test cases are rejected", () => {
  const missingExpected = validModelPayload();
  delete (missingExpected.test_cases[0] as { expected_result?: string })
    .expected_result;
  assert.equal(
    parseGenerationResponse(JSON.stringify(missingExpected), requirements).error
      ?.code,
    "invalid_response"
  );

  const emptySteps = validModelPayload();
  emptySteps.test_cases[0].steps = [];
  assert.equal(
    parseGenerationResponse(JSON.stringify(emptySteps), requirements).error
      ?.code,
    "invalid_response"
  );

  const badPriority = validModelPayload();
  badPriority.test_cases[0].priority = "urgent";
  assert.equal(
    parseGenerationResponse(JSON.stringify(badPriority), requirements).error
      ?.code,
    "invalid_response"
  );

  const badCategory = validModelPayload();
  badCategory.test_cases[0].category = "smoke";
  assert.equal(
    parseGenerationResponse(JSON.stringify(badCategory), requirements).error
      ?.code,
    "invalid_response"
  );

  assert.equal(parseGenerationResponse("", requirements).error?.code, "invalid_response");
});

test("out-of-range or null requirement indexes resolve to null", () => {
  const payload = validModelPayload();
  payload.test_cases[0].requirement_index = 9;

  const result = parseGenerationResponse(JSON.stringify(payload), requirements);
  assert.equal(result.error, null);
  assert.equal(result.drafts[0].requirement_id, null);

  const nullIndex = validModelPayload();
  (nullIndex.test_cases[0] as { requirement_index: number | null })
    .requirement_index = null;
  const nullResult = parseGenerationResponse(
    JSON.stringify(nullIndex),
    requirements
  );
  assert.equal(nullResult.error, null);
  assert.equal(nullResult.drafts[0].requirement_id, null);
});

test("missing Gemini API key is handled without calling the model", async () => {
  let called = false;
  const result = await generateTestCases(input, {
    config: null,
    generate: async () => {
      called = true;
      return { text: "{}" };
    },
  });

  assert.equal(called, false);
  assert.equal(result.error?.code, "not_configured");
  assert.deepEqual(result.drafts, []);
  assert.equal(getGeminiConfig({}), null);
  assert.equal(
    getGeminiConfig({ GEMINI_API_KEY: "  " }),
    null
  );
  assert.deepEqual(getGeminiConfig({ GEMINI_API_KEY: " key " }), {
    apiKey: "key",
    model: "gemini-3.5-flash",
  });
});

test("Gemini API failures and rate limits are handled gracefully", async () => {
  const failed = await generateTestCases(input, {
    config: { apiKey: "test-key", model: "test-model" },
    generate: async () => {
      throw new Error("socket hang up");
    },
  });
  assert.equal(failed.error?.code, "api_error");

  const rateLimited = await generateTestCases(input, {
    config: { apiKey: "test-key", model: "test-model" },
    generate: async () => {
      throw Object.assign(new Error("429 RESOURCE_EXHAUSTED"), { status: 429 });
    },
  });
  assert.equal(rateLimited.error?.code, "rate_limited");
});

test("successful generation returns only the requested number of cases", async () => {
  const payload = validModelPayload();
  payload.test_cases.push({ ...payload.test_cases[0], title: "Extra case" });

  const result = await generateTestCases(
    { ...input, count: 2 },
    depsReturning(payload)
  );

  assert.equal(result.error, null);
  assert.equal(result.drafts.length, 2);
});

test("prompt includes supplied context and forbids invented requirements", () => {
  const prompt = buildGenerationPrompt({
    ...input,
    context: "Checkout flow with expired sessions.",
    instructions: "Focus on security.",
  });

  assert.match(prompt, /Project name: ShipSure/);
  assert.match(prompt, /Checkout flow with expired sessions\./);
  assert.match(prompt, /1\. User authentication/);
  assert.match(prompt, /Do not invent features, pages, APIs, or requirements/);
});

test("generation request schema validates payloads", () => {
  assert.equal(generateTestCasesRequestSchema.safeParse({}).success, true);

  const valid = generateTestCasesRequestSchema.safeParse({
    context: "A SaaS dashboard",
    instructions: "Cover billing",
    requirementIds: [requirementIdOne],
    count: 5,
  });
  assert.equal(valid.success, true);

  assert.equal(
    generateTestCasesRequestSchema.safeParse({ count: 0 }).success,
    false
  );
  assert.equal(
    generateTestCasesRequestSchema.safeParse({ count: 11 }).success,
    false
  );
  assert.equal(
    generateTestCasesRequestSchema.safeParse({ count: 2.5 }).success,
    false
  );
  assert.equal(
    generateTestCasesRequestSchema.safeParse({
      requirementIds: ["not-a-uuid"],
    }).success,
    false
  );
  assert.equal(
    generateTestCasesRequestSchema.safeParse({
      requirementIds: Array.from({ length: 21 }, () => requirementIdOne),
    }).success,
    false
  );
  assert.equal(
    generateTestCasesRequestSchema.safeParse({
      context: "x".repeat(5001),
    }).success,
    false
  );
});

test("approved test cases pass create validation and bulk schema", () => {
  const draft = toGeneratedDraft(
    {
      title: "Expired session redirects to login",
      description: "Session timeout handling.",
      preconditions: "User is signed in.",
      steps: ["Wait for the session to expire", "Reload the dashboard"],
      expected_result: "The user is redirected to login.",
      priority: "high",
      category: "edge_case",
      requirement_index: 1,
    },
    requirements
  );

  const parsed = createTestCaseSchema.safeParse({
    title: draft.title,
    description: draft.description,
    preconditions: draft.preconditions,
    steps: draft.steps,
    expected_result: draft.expected_result,
    priority: draft.priority,
    category: draft.category,
    requirement_id: draft.requirement_id,
  });

  assert.equal(parsed.success, true);

  const bulk = bulkSaveTestCasesSchema.safeParse({
    testCases: [parsed.success ? parsed.data : {}],
  });
  assert.equal(bulk.success, true);

  assert.equal(bulkSaveTestCasesSchema.safeParse({ testCases: [] }).success, false);
  assert.equal(
    bulkSaveTestCasesSchema.safeParse({
      testCases: Array.from({ length: 21 }, () =>
        parsed.success ? parsed.data : {}
      ),
    }).success,
    false
  );
});

test("generation route requires auth, project ownership, and never saves", () => {
  const route = readSource(
    "src/app/api/projects/[id]/test-cases/generate/route.ts"
  );

  assert.match(route, /getAuthenticatedUser/);
  assert.match(route, /getOwnedProject\(user\.id, id\)/);
  assert.match(route, /status: 401/);
  assert.match(route, /status: 404/);
  assert.match(route, /generateTestCasesRequestSchema/);
  assert.match(route, /getRequirementsForGeneration/);
  assert.match(route, /generateTestCases\(/);
  assert.doesNotMatch(route, /\.insert\(/);
  assert.doesNotMatch(route, /\.update\(/);
  assert.doesNotMatch(route, /\.delete\(/);
  assert.match(route, /never saved automatically/);
});

test("bulk save route requires auth and ownership and marks AI source", () => {
  const route = readSource(
    "src/app/api/projects/[id]/test-cases/bulk/route.ts"
  );

  assert.match(route, /getAuthenticatedUser/);
  assert.match(route, /getOwnedProject\(user\.id, id\)/);
  assert.match(route, /status: 401/);
  assert.match(route, /status: 404/);
  assert.match(route, /bulkSaveTestCasesSchema/);
  assert.match(route, /source: "ai"/);
  assert.match(route, /status: 201/);
});

test("requirement associations are confined to the project", () => {
  const route = readSource(
    "src/app/api/projects/[id]/test-cases/bulk/route.ts"
  );

  assert.match(route, /getRequirementsForGeneration\(/);
  assert.match(
    route,
    /requirementsResult\.requirements\.length !== requirementIds\.length/
  );
  assert.match(route, /status: 400/);

  const lib = readSource("src/lib/supabase/test-cases.ts");
  assert.match(lib, /\.eq\("project_id", projectId\)/);
  assert.match(lib, /\.in\("id", requirementIds\)/);
});

test("category aliases normalize to supported database values", () => {
  assert.equal(normalizeGeneratedCategory("Usability"), "ui");
  assert.equal(normalizeGeneratedCategory("Edge Case"), "boundary");
  assert.equal(normalizeGeneratedCategory("EDGE-CASE"), "boundary");
  assert.equal(normalizeGeneratedCategory("Negative"), "negative");
  assert.equal(normalizeGeneratedCategory("Boundary"), "boundary");
  assert.equal(normalizeGeneratedCategory("Functional"), "functional");
});
