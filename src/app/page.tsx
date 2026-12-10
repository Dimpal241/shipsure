import Link from "next/link";
import { Bug, ClipboardCheck, Rocket, ShieldCheck, Sparkles } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Flourish } from "@/components/decor/sketches";
import { Eyebrow } from "@/components/ui/editorial";

const workflowSteps = [
  {
    icon: Sparkles,
    title: "AI Test Case Generation",
    description:
      "Draft structured functional and edge-case test suites from your application context using Gemini.",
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
      "Log defects directly from failed tests, prioritize by severity, and follow resolution status.",
  },
  {
    icon: ShieldCheck,
    title: "Launch Readiness Copilot",
    description:
      "Combine coverage analytics with AI quality intelligence for an actionable GO / NO-GO decision.",
  },
];

const ledgerRows = [
  { label: "Requirements covered", value: "82%", width: "82%" },
  { label: "Test pass rate", value: "91%", width: "91%" },
  { label: "Critical blockers", value: "0", width: "8%" },
];

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b border-[var(--line)] bg-[var(--paper)]/92 backdrop-blur-md">
        <div className="mx-auto flex h-[4.25rem] max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--gold)]/70 bg-[var(--brown)] font-heading text-lg italic text-[var(--gold)]">
              S
            </span>
            <span className="flex flex-col leading-none">
              <span className="font-heading text-[1.3rem] tracking-tight text-[var(--brown)]">
                ShipSure
              </span>
              <span className="mt-1 text-[9px] uppercase tracking-[0.26em] text-[var(--ink-soft)]">
                The quality ledger
              </span>
            </span>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/login"
              className={buttonVariants({ variant: "ghost", size: "sm" })}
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
        <section className="mx-auto grid max-w-6xl items-center gap-14 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:py-24">
          <div>
            <Eyebrow>AI app testing &amp; launch readiness</Eyebrow>
            <h1 className="mt-5 font-heading text-[2.9rem] leading-[1.04] tracking-tight text-[var(--brown)] sm:text-6xl">
              Build with AI.
              <br />
              Launch with{" "}
              <em className="italic text-[var(--burgundy)]">certainty.</em>
            </h1>
            <p className="script mt-5 max-w-lg text-lg">
              ShipSure keeps your requirements, tests, bugs and release
              decisions in one warm, orderly workspace — a working ledger for
              teams that want to ship well, not just fast.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/signup"
                className={buttonVariants({ variant: "default", size: "lg" })}
              >
                Open your ledger
              </Link>
              <a
                href="#workflow"
                className={buttonVariants({ variant: "outline", size: "lg" })}
              >
                Explore the workflow
              </a>
            </div>

            <div className="mt-10 flex items-center gap-4">
              <Flourish className="h-3 w-28 text-[var(--gold)]" />
              <p className="text-[10px] uppercase tracking-[0.24em] text-[var(--ink-soft)]">
                For teams that read the fine print
              </p>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md lg:rotate-[1.4deg]">
            <div
              aria-hidden
              className="absolute -inset-3 rounded-[1.6rem] border border-[var(--line)] bg-[#efe5d2]/60"
            />
            <div className="paper-panel relative rounded-2xl p-6 sm:p-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="eyebrow [&::before]:hidden">Release ledger</p>
                  <h2 className="mt-2 font-heading text-2xl text-[var(--brown)]">
                    Aurora, v2.4
                  </h2>
                  <p className="script mt-0.5 text-sm">Signed off, with care.</p>
                </div>
                <span className="tone-success inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--success)]" />
                  Go
                </span>
              </div>

              <div className="double-rule my-5" aria-hidden />

              <div className="flex items-end justify-between">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--ink-soft)]">
                    Readiness score
                  </p>
                  <p className="serif-number mt-1 text-5xl text-[var(--brown)]">
                    86
                    <span className="ml-1 font-sans text-sm text-[var(--ink-soft)]">
                      / 100
                    </span>
                  </p>
                </div>
                <p className="max-w-[9.5rem] text-right font-editorial text-sm italic leading-snug text-[var(--ink-soft)]">
                  Two minor risks noted, none blocking.
                </p>
              </div>

              <div className="mt-6 space-y-4">
                {ledgerRows.map((row) => (
                  <div key={row.label}>
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="text-[var(--ink-soft)]">{row.label}</span>
                      <span className="font-mono text-[11px] text-[var(--brown)]">
                        {row.value}
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-[#e9dcc6]">
                      <div
                        className="h-full rounded-full bg-[var(--gold)]"
                        style={{ width: row.width }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-dashed border-[var(--line-strong)] pt-4">
                <span className="text-[10px] uppercase tracking-[0.18em] text-[var(--ink-soft)]">
                  Recorded 10 Dec 2026
                </span>
                <Rocket className="h-4 w-4 text-[var(--burgundy)]" />
              </div>
            </div>
          </div>
        </section>

        <section
          id="workflow"
          className="border-y border-[var(--line)] bg-[var(--paper-deep)]/50 py-16 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <Eyebrow centered>Four movements</Eyebrow>
              <h2 className="mt-4 font-heading text-3xl text-[var(--brown)] sm:text-4xl">
                End-to-end release confidence
              </h2>
              <p className="script mt-3 text-base">
                A focused assurance workflow, kept deliberately simple.
              </p>
              <div className="mt-5 flex justify-center">
                <Flourish className="h-3 w-32 text-[var(--gold)]" />
              </div>
            </div>

            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {workflowSteps.map((step, index) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.title}
                    className="paper-panel group flex flex-col rounded-xl p-6"
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--gold)]/50 text-[var(--burgundy)]">
                        <Icon className="h-[1.1rem] w-[1.1rem]" />
                      </span>
                      <span className="serif-number text-2xl text-[var(--line-strong)]">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </div>
                    <h3 className="mt-5 font-heading text-lg leading-snug text-[var(--brown)]">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-[13px] leading-relaxed text-[var(--ink-soft)]">
                      {step.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="relative overflow-hidden rounded-2xl bg-[var(--brown)] px-7 py-12 text-center text-[var(--paper-bright)] sm:px-12">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(90% 120% at 100% 0%, rgba(112,67,63,0.9) 0%, rgba(112,67,63,0) 60%), radial-gradient(70% 90% at 0% 100%, rgba(197,163,106,0.2) 0%, rgba(197,163,106,0) 60%)",
              }}
            />
            <div className="relative mx-auto max-w-2xl">
              <p className="font-editorial text-lg italic text-[var(--gold)]">
                Quality is a habit, not a scramble.
              </p>
              <h2 className="mt-3 font-heading text-3xl leading-tight sm:text-4xl">
                Start your first release ledger today.
              </h2>
              <div className="mt-7">
                <Link
                  href="/signup"
                  className={buttonVariants({
                    variant: "secondary",
                    size: "lg",
                  })}
                >
                  Create your account
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--line)] py-7">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-[11px] uppercase tracking-[0.14em] text-[var(--ink-soft)] sm:flex-row sm:px-6">
          <p>ShipSure — AI app testing &amp; launch readiness</p>
          <p className="script text-sm normal-case tracking-normal">
            Build with AI. Test with confidence. Launch with ShipSure.
          </p>
        </div>
      </footer>
    </div>
  );
}
