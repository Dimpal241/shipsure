interface SketchProps {
  className?: string;
}

const strokeProps = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export function ChecklistSketch({ className }: SketchProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={className}
      {...strokeProps}
    >
      <path d="M24 10c2.4-.8 12.6-1.2 16.4 0" />
      <path d="M18 13c2-.9 12.6-1.4 28-.4.7 11.6.7 26.4 0 39.8-8.6.9-19.4.9-28.2.1-.8-12-.7-27.6.2-39.5z" />
      <path d="M15 20c-1.6 9.6-1.5 22.8-.2 33 .5 2 2.4 2.3 4.4 2.3" opacity="0.55" />
      <path d="M25 25.5l3.1 3.2 5.2-6.1" />
      <path d="M38 26c4.2-.4 7.4-.4 10.2.1" />
      <path d="M25 36.5l3.1 3.2 5.2-6.1" />
      <path d="M38 37c4.2-.4 7.4-.4 10.2.1" />
      <path d="M25 47c1.2-1.4 2.4-1.4 3.4-.1" opacity="0.7" />
    </svg>
  );
}

export function BugSketch({ className }: SketchProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={className}
      {...strokeProps}
    >
      <path d="M23.5 31c-1.2-7.6 3.2-12.6 8.7-12.6 5.6 0 9.9 5 8.7 12.6-1.1 9.4-4.6 15.6-8.7 15.6-4.1 0-7.6-6.2-8.7-15.6z" />
      <path d="M26.5 21.5c1.5-3.4 6.6-3.5 8.2-.2" />
      <path d="M30.7 17.8c-1.7-2.7-1.2-5 .6-6.3" />
      <path d="M37.6 18c1.7-2.7 1.4-5-.4-6.4" />
      <path d="M32.2 20.2c0 7.4 0 15.6.1 21.8" opacity="0.55" />
      <path d="M23.6 29c-4.6-.6-8 .8-9.4 3.6" />
      <path d="M23 36.5c-4.2-.2-7.4 1.5-8.6 4.4" />
      <path d="M24.6 43.6c-3.4.6-5.9 2.8-6.5 5.6" />
      <path d="M41 29c4.6-.6 8 .8 9.4 3.6" />
      <path d="M41.6 36.5c4.2-.2 7.4 1.5 8.6 4.4" />
      <path d="M40 43.6c3.4.6 5.9 2.8 6.5 5.6" />
    </svg>
  );
}

export function DocumentSketch({ className }: SketchProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={className}
      {...strokeProps}
    >
      <path d="M19 9.5c5.6-.9 12-.9 17.4 0l8.8 8.2c.7 12.6.8 26 0 38.3-8.2.9-18.4.9-26.6 0-.8-15-.7-31.2.4-46.5z" />
      <path d="M36.5 9.6c-.3 3.1-.3 5.8.1 8.4 2.8.3 5.6.2 8.4-.2" />
      <path d="M25 26c4.8-.5 9.6-.5 14.4 0" />
      <path d="M25 32.5c6-.5 11.4-.5 16.4 0" opacity="0.8" />
      <path d="M25 39c4.2-.4 8-.4 11.6 0" opacity="0.7" />
      <circle cx="42.5" cy="48" r="5.2" />
      <path d="M40 48.2l1.8 1.9 3.2-3.6" />
    </svg>
  );
}

export function LaunchSketch({ className }: SketchProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={className}
      {...strokeProps}
    >
      <path d="M27 9.5c-.6 13.3-.5 27.6.2 41.5" />
      <path d="M27 13.5c6.4-3.4 12.4-2.6 18.6-5.6 1.2 4.6 1.1 8.4-.2 12.6-6 2.1-12.2 3.2-18.4 4.2V13.5z" />
      <path d="M17 52.5c8.8 2 20.4 2 30.4.2" />
      <path d="M11 42.5l4.2 4.2" opacity="0.65" />
      <path d="M52 36.5l4.2 4.2" opacity="0.65" />
      <path d="M14.5 32l4.6 3.2" opacity="0.45" />
      <path d="M35 8.8c1.8-.7 3.6-.5 5.2.3" opacity="0.6" />
    </svg>
  );
}

export function Flourish({ className }: SketchProps) {
  return (
    <svg
      viewBox="0 0 260 16"
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
    >
      <path d="M6 8h96" strokeWidth="1" opacity="0.45" />
      <path d="M158 8h96" strokeWidth="1" opacity="0.45" />
      <path
        d="M118 8c4-3.4 8-3.4 12 0-4 3.4-8 3.4-12 0z"
        strokeWidth="1.2"
      />
      <circle cx="130" cy="8" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="108" cy="8" r="1.2" fill="currentColor" stroke="none" opacity="0.6" />
      <circle cx="152" cy="8" r="1.2" fill="currentColor" stroke="none" opacity="0.6" />
    </svg>
  );
}
