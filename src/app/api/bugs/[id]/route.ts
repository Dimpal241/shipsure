import { NextResponse } from "next/server";
import {
  getOwnedBug,
  testCaseBelongsToProject,
} from "@/lib/supabase/bugs";
import { createClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { normalizeBugTestCaseId, updateBugSchema } from "@/lib/validations/bug";
import { isValidUuid } from "@/lib/validations/project";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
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
      { error: "Invalid bug ID format." },
      { status: 400 }
    );
  }

  const owned = await getOwnedBug(user.id, id);
  if (owned.error) {
    return NextResponse.json({ error: owned.error }, { status: 500 });
  }
  if (!owned.bug) {
    return NextResponse.json({ error: "Bug not found." }, { status: 404 });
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

  const parsed = updateBugSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed.",
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 }
    );
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.title !== undefined) updates.title = parsed.data.title;
  if (parsed.data.description !== undefined) {
    updates.description = parsed.data.description || null;
  }
  if (parsed.data.severity !== undefined) {
    updates.severity = parsed.data.severity;
  }
  if (parsed.data.status !== undefined) updates.status = parsed.data.status;
  if (parsed.data.test_case_id !== undefined) {
    const testCaseId = normalizeBugTestCaseId(parsed.data.test_case_id);
    if (testCaseId) {
      const linked = await testCaseBelongsToProject(
        owned.bug.project_id,
        testCaseId
      );
      if (linked.error) {
        return NextResponse.json({ error: linked.error }, { status: 500 });
      }
      if (!linked.valid) {
        return NextResponse.json(
          { error: "Linked test case does not belong to this project." },
          { status: 400 }
        );
      }
    }
    updates.test_case_id = testCaseId;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bugs")
    .update(updates)
    .eq("id", id)
    .select("*, test_cases(id, title)")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: "Bug not found." }, { status: 404 });
  }

  return NextResponse.json({ bug: data });
}

export async function DELETE(_request: Request, context: RouteContext) {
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
      { error: "Invalid bug ID format." },
      { status: 400 }
    );
  }

  const owned = await getOwnedBug(user.id, id);
  if (owned.error) {
    return NextResponse.json({ error: owned.error }, { status: 500 });
  }
  if (!owned.bug) {
    return NextResponse.json({ error: "Bug not found." }, { status: 404 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bugs")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: "Bug not found." }, { status: 404 });
  }

  return NextResponse.json({ deleted: true, id: data.id });
}
