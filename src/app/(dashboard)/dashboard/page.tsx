import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Rocket, ShieldCheck } from "lucide-react";
import { LogoutButton } from "@/components/auth/logout-button";
import { getAuthenticatedUser } from "@/lib/supabase/server";

async function DashboardContent() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b border-border/60 bg-background">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Rocket className="h-4 w-4" />
            </div>
            <span className="text-lg font-semibold tracking-tight">
              ShipSure
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-muted-foreground sm:inline-block">
              {user.email}
            </span>
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-10 sm:px-6">
        <div className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-xs">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-tight">
                Authenticated Workspace Ready
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Signed in as{" "}
                <span className="font-medium text-foreground">{user.email}</span>
                . Your session is protected by Supabase Auth and Row-Level
                Security.
              </p>
              <p className="mt-3 text-xs text-muted-foreground">
                Project management, AI test case generation, test execution, bug
                tracking, and launch-readiness analytics will be enabled in
                upcoming stages.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
          Loading workspace...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
