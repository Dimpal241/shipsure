import type { ReactNode } from "react";
import { Flourish } from "@/components/decor/sketches";

export function Eyebrow({
  children,
  centered = false,
}: {
  children: ReactNode;
  centered?: boolean;
}) {
  return (
    <p className={`eyebrow ${centered ? "eyebrow-center" : ""}`}>
      {children}
    </p>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  meta,
  className = "",
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  meta?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-col justify-between gap-4 sm:flex-row sm:items-end ${className}`}
    >
      <div className="min-w-0">
        {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
        <h1 className="mt-2 text-[1.75rem] font-semibold leading-tight text-[var(--brown)] sm:text-3xl">
          {title}
        </h1>
        {description ? (
          <p className="script mt-1.5 max-w-2xl text-[0.95rem] leading-relaxed">
            {description}
          </p>
        ) : null}
        {meta ? <div className="mt-3">{meta}</div> : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      ) : null}
    </div>
  );
}

export function RuleFlourish({ className = "" }: { className?: string }) {
  return (
    <div
      className={`flex justify-center text-[var(--gold)] ${className}`}
      aria-hidden="true"
    >
      <Flourish className="h-4 w-52" />
    </div>
  );
}

export function MetricLedger({
  label,
  value,
  detail,
  icon,
}: {
  label: string;
  value: ReactNode;
  detail?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="paper-panel rounded-xl p-5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-[var(--ink-soft)]">
          {label}
        </span>
        {icon}
      </div>
      <p className="serif-number mt-3 text-3xl font-semibold text-[var(--brown)]">
        {value}
      </p>
      {detail ? (
        <p className="mt-1 text-xs text-[var(--ink-soft)]">{detail}</p>
      ) : null}
    </div>
  );
}
