import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { loginSchema, signupSchema } from "../src/lib/validations/auth.ts";
import { isAuthPath, isProtectedPath } from "../src/lib/supabase/routes.ts";
import { getSupabaseEnv, isSupabaseConfigured } from "../src/lib/supabase/env.ts";

const schemaPath = path.resolve(process.cwd(), "supabase", "schema.sql");
const schemaSql = fs.readFileSync(schemaPath, "utf8");

test("schema.sql defines all six required tables", () => {
  const requiredTables = [
    "projects",
    "requirements",
    "test_cases",
    "test_executions",
    "bugs",
    "quality_reports",
  ];

  for (const table of requiredTables) {
    assert.match(
      schemaSql,
      new RegExp(`CREATE TABLE IF NOT EXISTS public\\.${table}\\b`, "i"),
      `Missing table definition: ${table}`
    );
  }
});

test("schema.sql enables Row Level Security on all six tables", () => {
  const tables = [
    "projects",
    "requirements",
    "test_cases",
    "test_executions",
    "bugs",
    "quality_reports",
  ];

  for (const table of tables) {
    assert.match(
      schemaSql,
      new RegExp(`ALTER TABLE public\\.${table} ENABLE ROW LEVEL SECURITY;`, "i"),
      `RLS not enabled for ${table}`
    );
  }
});

test("schema.sql defines ownership policies using auth.uid() and WITH CHECK", () => {
  assert.match(schemaSql, /user_id = auth\.uid\(\)/);
  assert.match(schemaSql, /executed_by = auth\.uid\(\)/);
  assert.match(schemaSql, /WITH CHECK/i);
  // test_executions must remain strictly append-only (no UPDATE or DELETE policy)
  assert.doesNotMatch(
    schemaSql,
    /CREATE POLICY "test_executions_update_own"/i
  );
  assert.doesNotMatch(
    schemaSql,
    /CREATE POLICY "test_executions_delete_own"/i
  );
});

test("schema.sql enforces key constraints and ON DELETE integrity", () => {
  assert.match(schemaSql, /status IN \('active', 'archived'\)/);
  assert.match(schemaSql, /priority IN \('low', 'medium', 'high', 'critical'\)/);
  assert.match(
    schemaSql,
    /category IN \('functional', 'negative', 'boundary', 'security', 'performance', 'ui', 'integration', 'edge_case', 'other', 'api'\)/
  );
  assert.match(schemaSql, /source IN \('manual', 'ai'\)/);
  assert.match(schemaSql, /status IN \('passed', 'failed', 'blocked'\)/);
  assert.match(schemaSql, /severity IN \('critical', 'high', 'medium', 'low'\)/);
  assert.match(schemaSql, /status IN \('open', 'in_progress', 'resolved', 'closed'\)/);
  assert.match(schemaSql, /readiness_score >= 0 AND readiness_score <= 100/);
  assert.match(schemaSql, /decision IN \('GO', 'NO_GO'\)/);
  assert.match(schemaSql, /ON DELETE CASCADE/);
  assert.match(schemaSql, /ON DELETE SET NULL/);
});

test("auth validation schemas validate login and signup inputs", () => {
  const validLogin = loginSchema.safeParse({
    email: "dev@shipsure.app",
    password: "secret",
  });
  assert.equal(validLogin.success, true);

  const invalidLogin = loginSchema.safeParse({
    email: "not-an-email",
    password: "",
  });
  assert.equal(invalidLogin.success, false);

  const validSignup = signupSchema.safeParse({
    email: "dev@shipsure.app",
    password: "strongpassword123",
    confirmPassword: "strongpassword123",
  });
  assert.equal(validSignup.success, true);

  const mismatchSignup = signupSchema.safeParse({
    email: "dev@shipsure.app",
    password: "strongpassword123",
    confirmPassword: "differentpassword",
  });
  assert.equal(mismatchSignup.success, false);
});

test("proxy route helpers classify protected and auth paths accurately", () => {
  assert.equal(isProtectedPath("/dashboard"), true);
  assert.equal(isProtectedPath("/dashboard/projects"), true);
  assert.equal(isProtectedPath("/"), false);
  assert.equal(isProtectedPath("/login"), false);

  assert.equal(isAuthPath("/login"), true);
  assert.equal(isAuthPath("/signup"), true);
  assert.equal(isAuthPath("/dashboard"), false);
});

test("supabase env helpers handle missing and present configuration", () => {
  const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const prevKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  assert.equal(isSupabaseConfigured(), false);
  assert.throws(() => getSupabaseEnv(), /not configured/i);

  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-test-key";
  assert.equal(isSupabaseConfigured(), true);
  assert.deepEqual(getSupabaseEnv(), {
    url: "https://example.supabase.co",
    anonKey: "anon-test-key",
  });

  if (prevUrl !== undefined) process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl;
  else delete process.env.NEXT_PUBLIC_SUPABASE_URL;

  if (prevKey !== undefined) process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = prevKey;
  else delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
});
