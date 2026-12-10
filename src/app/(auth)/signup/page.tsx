import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthShell } from "@/components/auth/auth-shell";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getAuthenticatedUser } from "@/lib/supabase/server";

async function SignupContent() {
  const user = await getAuthenticatedUser();
  if (user) {
    redirect("/dashboard");
  }

  return <AuthForm mode="signup" supabaseConfigured={isSupabaseConfigured()} />;
}

export default function SignupPage() {
  return (
    <AuthShell>
      <Suspense
        fallback={
          <p className="script text-center text-sm">Preparing the ledger...</p>
        }
      >
        <SignupContent />
      </Suspense>
    </AuthShell>
  );
}
