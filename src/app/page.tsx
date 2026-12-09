import Link from "next/link";
import {
  Bug,
  CheckCircle2,
  ClipboardCheck,
  Rocket,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

const workflowSteps = [
  {
    icon: Sparkles,
    title: "AI Test Case Generation",
    description:
      "Generate structured functional and edge-case test suites from your application context using Gemini.",
  },
  {
    icon: ClipboardCheck,
    title: "Manual Test Execution",
    description:
      "Run test cases and record Passed, Failed, or Blocked outcomes with clear execution notes.",
  },
  {
    icon: Bug,
    title: "Bug Tracking",
    description:
      "Log defects directly from failed tests, prioritize by severity, and track resolution status.",
  },
  {
    icon: ShieldCheck,
    title: "Launch Readiness Copilot",
    description:
      "Combine coverage analytics with AI quality intelligence for an actionable GO / NO-GO release decision.",
  },
];

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b border-border/60 bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Rocket className="h-4 w-4" />
            </div>
            <span className="text-lg font-semibold tracking-tight">
              ShipSure
            </span>
          </div>

          <nav className="flex items-center gap-3">
            <Link
              href="/login"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Sign In
            </Link>
            <Link
              href="/signup"
              className={buttonVariants({ variant: "default", size: "sm" })}
            >
              Get Started
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-muted/50 px-3.5 py-1 text-xs font-medium text-muted-foreground">
              <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
              <span>AI App Testing &amp; Launch Readiness Copilot</span>
            </div>

            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
              ShipSure
            </h1>

            <p className="mt-4 text-xl font-medium text-muted-foreground sm:text-2xl">
              AI App Testing &amp; Launch Readiness Copilot
            </p>

            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">
              Build with AI. Test with confidence. Launch with ShipSure.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/signup"
                className={buttonVariants({ variant: "default", size: "lg" })}
              >
                Get Started
              </Link>
              <a
                href="#workflow"
                className={buttonVariants({ variant: "outline", size: "lg" })}
              >
                Explore Workflow
              </a>
            </div>
          </div>
        </section>

        <section
          id="workflow"
          className="border-t border-border/60 bg-muted/30 py-16 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                End-to-End Release Confidence
              </h2>
              <p className="mt-3 text-sm text-muted-foreground sm:text-base">
                A focused quality assurance workflow designed for modern
                AI-assisted software teams.
              </p>
            </div>

            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {workflowSteps.map((step) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.title}
                    className="flex flex-col rounded-xl border border-border bg-card p-6 text-card-foreground shadow-xs"
                  >
                    <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-semibold">{step.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {step.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/60 py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-muted-foreground sm:flex-row sm:px-6">
          <p>ShipSure — AI App Testing &amp; Launch Readiness Copilot</p>
          <p>Build with AI. Test with confidence. Launch with ShipSure.</p>
        </div>
      </footer>
    </div>
  );
}
