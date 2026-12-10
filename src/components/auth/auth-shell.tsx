import Link from "next/link";
import {
  BugSketch,
  ChecklistSketch,
  Flourish,
  LaunchSketch,
} from "@/components/decor/sketches";

const benefits = [
  {
    title: "Test plans, kept in order",
    description: "Requirements and test cases cross-referenced in one ledger.",
    Sketch: ChecklistSketch,
  },
  {
    title: "Bugs, tracked honestly",
    description: "Severity and status recorded before they reach the wire.",
    Sketch: BugSketch,
  },
  {
    title: "Launch decisions, documented",
    description: "Readiness verdicts you can hand to a stakeholder.",
    Sketch: LaunchSketch,
  },
];

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen p-3 sm:p-4 lg:p-5">
      <div className="mx-auto grid min-h-[calc(100vh-1.5rem)] max-w-[1440px] overflow-hidden rounded-[1.75rem] border border-[var(--line)] bg-[var(--paper-bright)] shadow-[0_50px_90px_-70px_rgba(59,37,35,0.7)] lg:min-h-[calc(100vh-2.5rem)] lg:grid-cols-[1.02fr_1fr] lg:rounded-[2rem]">
        <section className="relative flex flex-col justify-between overflow-hidden bg-[var(--brown)] px-7 py-9 text-[var(--paper-bright)] sm:px-10 lg:px-14 lg:py-12">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(120% 90% at 100% 0%, rgba(112,67,63,0.9) 0%, rgba(112,67,63,0) 58%), radial-gradient(80% 60% at 0% 100%, rgba(197,163,106,0.22) 0%, rgba(197,163,106,0) 62%)",
            }}
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-4 rounded-[1.35rem] border border-[rgba(197,163,106,0.3)]"
          />

          <div className="relative">
            <Link href="/" className="inline-flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[rgba(197,163,106,0.6)]">
                <span className="font-heading text-lg italic text-[var(--gold)]">
                  S
                </span>
              </span>
              <span className="flex flex-col leading-none">
                <span className="font-heading text-xl tracking-tight">
                  ShipSure
                </span>
                <span className="mt-1 text-[10px] uppercase tracking-[0.28em] text-[#bfa993]">
                  The quality ledger
                </span>
              </span>
            </Link>

            <div className="mt-12 lg:mt-16">
              <p className="font-editorial text-lg italic text-[var(--gold)]">
                A considered workspace for careful launches
              </p>
              <h1 className="mt-4 font-heading text-4xl leading-[1.08] sm:text-5xl lg:text-[3.4rem]">
                Test with care.
                <br />
                <em className="italic text-[var(--gold)]">
                  Ship with certainty.
                </em>
              </h1>
              <p className="mt-5 max-w-md text-sm leading-relaxed text-[#e8dccd]">
                Requirements, test cases, bugs and release decisions — kept in
                one warm, orderly place, so your team always knows exactly
                where quality stands.
              </p>
            </div>
          </div>

          <div className="relative mt-10">
            <div className="flex items-center gap-3">
              <span className="h-px flex-1 bg-[rgba(197,163,106,0.35)]" />
              <Flourish className="h-3 w-24 text-[var(--gold)]" />
              <span className="h-px flex-1 bg-[rgba(197,163,106,0.35)]" />
            </div>
            <ul className="mt-6 grid gap-5 sm:grid-cols-3 lg:grid-cols-1 lg:gap-4">
              {benefits.map(({ title, description, Sketch }) => (
                <li key={title} className="flex items-start gap-4">
                  <Sketch className="mt-0.5 h-9 w-9 shrink-0 text-[var(--gold)]" />
                  <div>
                    <p className="text-sm font-medium text-[var(--paper-bright)]">
                      {title}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#c9b8a6]">
                      {description}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <p className="relative mt-8 text-[10px] uppercase tracking-[0.24em] text-[#a8917c]">
            For teams that read the fine print
          </p>
        </section>

        <section className="relative flex items-center justify-center px-5 py-10 sm:px-10 lg:px-14">
          <div className="w-full max-w-[26rem]">{children}</div>
        </section>
      </div>
    </main>
  );
}
