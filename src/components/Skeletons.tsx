import React from "react";

/* ----------------------------------------------------------------------------
 * Skeleton building blocks.
 *
 * Every placeholder in the app is made of these. The rule they follow: the
 * card is real and only what is written on it is a placeholder. So a skeleton
 * uses the same surface, radius, padding and grid as the thing it stands in
 * for, and the page does not move when the data lands.
 *
 *   skeletons/rows.tsx    lists and card grids inside a panel
 *   skeletons/pages.tsx   whole screens, and the route fallback
 * -------------------------------------------------------------------------- */

/**
 * One placeholder shape. `.skeleton` provides the colour and the sweep (see
 * index.css); size and radius come from `className`.
 */
export const Skeleton: React.FC<{
  className?: string;
  style?: React.CSSProperties;
}> = ({ className = "", style }) => (
  <div aria-hidden className={`skeleton ${className}`} style={style} />
);

/** Repeats a placeholder `n` times. */
export const times = (n: number, render: (i: number) => React.ReactNode) =>
  Array.from({ length: n }, (_, i) => render(i));

/** Widths that vary down a list, so rows read as text and not as stripes. */
const WIDTHS = ["w-3/5", "w-2/5", "w-1/2", "w-2/3", "w-5/12"];
export const widthAt = (i: number) => WIDTHS[i % WIDTHS.length];

/** Two lines of text: a title and the quieter line under it. */
export const TextLines: React.FC<{ i?: number; className?: string }> = ({
  i = 0,
  className = "",
}) => (
  <div className={`min-w-0 flex-1 space-y-2 ${className}`}>
    <Skeleton className={`h-3.5 ${widthAt(i)}`} />
    <Skeleton className={`h-3 ${widthAt(i + 1)}`} />
  </div>
);

/** Says "loading" once to a screen reader, and hides the shapes from it. */
export const Loading: React.FC<{
  label?: string;
  className?: string;
  children: React.ReactNode;
}> = ({ label = "Loading", className = "", children }) => (
  <div role="status" aria-busy="true" className={className}>
    {children}
    {/* Last, so `space-y` does not push the first shape down past it. */}
    <span className="sr-only">{label}</span>
  </div>
);

/* ------------------------------ Page header ------------------------------ */

/** Stands in for SectionHeader: on a phone only its description shows. */
export const HeaderSkeleton: React.FC<{ action?: boolean }> = ({
  action = true,
}) => (
  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
    <div className="min-w-0 flex-1">
      <Skeleton className="mb-2 hidden h-3 w-20 sm:block" />
      <Skeleton className="hidden h-7 w-56 sm:block" />
      <Skeleton className="mt-2.5 h-4 w-full max-w-sm" />
    </div>
    {action && <Skeleton className="h-10 w-32 rounded-full" />}
  </div>
);

/** Stands in for a deck card's title and caption. */
export const CardHeadSkeleton: React.FC<{ action?: boolean }> = ({
  action = false,
}) => (
  <div className="flex items-start justify-between gap-4">
    <div className="min-w-0 flex-1">
      <Skeleton className="h-5 w-36" />
      <Skeleton className="mt-2 h-3.5 w-52 max-w-full" />
    </div>
    {action && <Skeleton className="h-8 w-20 rounded-full" />}
  </div>
);

/* -------------------------------- Chart ---------------------------------- */

const CURVE =
  "M0 74 C 30 60 48 34 80 40 S 132 78 166 62 S 218 18 252 26 S 316 66 344 52 S 386 30 400 34";

/** An area chart's outline: gridlines, a curve and the wash under it. */
export const ChartSkeleton: React.FC<{ className?: string }> = ({
  className = "h-[200px]",
}) => (
  <div aria-hidden className={`skeleton-breathe relative w-full ${className}`}>
    <div className="absolute inset-0 flex flex-col justify-between">
      {times(4, (i) => (
        <span key={i} className="h-px w-full bg-[var(--deck-line)]" />
      ))}
    </div>
    <svg
      viewBox="0 0 400 100"
      preserveAspectRatio="none"
      className="absolute inset-0 h-full w-full"
    >
      <path d={`${CURVE} L400 100 L0 100 Z`} fill="var(--deck-bone)" />
      <path
        d={CURVE}
        fill="none"
        stroke="var(--deck-bone-strong)"
        strokeWidth="3"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  </div>
);

/** A ring, for donuts and percentage dials. */
export const RingSkeleton: React.FC<{ size: number; stroke?: number }> = ({
  size,
  stroke = 10,
}) => (
  <span
    aria-hidden
    className="skeleton-breathe block shrink-0 rounded-full"
    style={{
      width: size,
      height: size,
      border: `${stroke}px solid var(--deck-bone)`,
    }}
  />
);

/** A half dial with its figure inside, as in the leave hero. */
export const GaugeSkeleton: React.FC = () => (
  <div aria-hidden className="relative mx-auto h-[132px] w-[244px]">
    <svg
      viewBox="0 0 244 132"
      className="skeleton-breathe h-full w-full overflow-visible"
    >
      <path
        d="M 18 122 A 104 104 0 0 1 226 122"
        fill="none"
        stroke="var(--deck-bone)"
        strokeWidth="16"
        strokeLinecap="round"
      />
    </svg>
    <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-2">
      <Skeleton className="h-10 w-14 rounded-xl" />
      <Skeleton className="h-3.5 w-24" />
    </div>
  </div>
);
