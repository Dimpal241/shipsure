import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/auth-form";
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
    <main className="flex min-h-screen items-center justify-center bg-muted/30 px-4 py-12">
      <Suspense
        fallback={
          <div className="text-sm text-muted-foreground">Loading...</div>
        }
      >
        <SignupContent />
      </Suspense>
    </main>
  );
}
