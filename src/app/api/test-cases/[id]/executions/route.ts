import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getOwnedTestCase } from "@/lib/supabase/test-cases";
import { createClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { executionSchema } from "@/lib/validations/test-case";
import { isValidUuid } from "@/lib/validations/project";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * Append-only execution endpoint: every call inserts a new test_executions row.
 * No PATCH/DELETE handlers exist, matching the RLS policies that grant only
 * SELECT and INSERT on execution history.
 */
export async function POST(request: Request, context: RouteContext) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json(
      { error: "Invalid test case ID format." },
      { status: 400 }
    );
  }

  const owned = await getOwnedTestCase(user.id, id);
  if (owned.error) {
    return NextResponse.json({ error: owned.error }, { status: 500 });
  }

  if (!owned.testCase) {
    return NextResponse.json({ error: "Test case not found." }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = executionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed.",
        issues: parsed.error.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("test_executions")
    .insert({
      test_case_id: id,
      status: parsed.data.status,
      execution_notes: parsed.data.notes || null,
      executed_by: user.id,
    })
    .select(
      "id, test_case_id, status, execution_notes, executed_at, executed_by"
    )
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ execution: data }, { status: 201 });
}
