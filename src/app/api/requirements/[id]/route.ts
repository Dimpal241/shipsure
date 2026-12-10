import { NextResponse } from "next/server";
import { getOwnedRequirement } from "@/lib/supabase/requirements";
import { createClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { updateRequirementSchema } from "@/lib/validations/requirement";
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
      { error: "Invalid requirement ID format." },
      { status: 400 }
    );
  }

  const owned = await getOwnedRequirement(user.id, id);
  if (owned.error) {
    return NextResponse.json({ error: owned.error }, { status: 500 });
  }
  if (!owned.requirement) {
    return NextResponse.json(
      { error: "Requirement not found." },
      { status: 404 }
    );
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

  const parsed = updateRequirementSchema.safeParse(body);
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
  if (parsed.data.priority !== undefined) {
    updates.priority = parsed.data.priority;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("requirements")
    .update(updates)
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json(
      { error: "Requirement not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({ requirement: data });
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
      { error: "Invalid requirement ID format." },
      { status: 400 }
    );
  }

  const owned = await getOwnedRequirement(user.id, id);
  if (owned.error) {
    return NextResponse.json({ error: owned.error }, { status: 500 });
  }
  if (!owned.requirement) {
    return NextResponse.json(
      { error: "Requirement not found." },
      { status: 404 }
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("requirements")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json(
      { error: "Requirement not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({ deleted: true, id: data.id });
}
