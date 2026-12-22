import React, { useId } from "react";
import "../styles/stafhive-mark.css";

/**
 * The Stafhive mark: two people with hexagon heads, standing side by side,
 * joined by one gold hive cell that is the crossbar of the H.
 *
 * Solid shapes only, so it still reads at 16px. Drawn in its own 194 x 238
 * grid and centred in a square box so it can be sized like any icon.
 */

export const BRAND = {
  royal: "#1D4ED8",
  sky: "#38BDF8",
  gold: "#FBBF24",
  ink: "#0F172A",
  navy: "#0F1E5A",
} as const;

/**
 * "auto" follows light/dark mode; "color" is for light grounds; "white" for
 * royal-blue, navy or dark grounds.
 */
export type MarkTone = "auto" | "color" | "white";

const hex = (cx: number, cy: number, r: number) =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 180) * (60 * i - 90);
    return `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
  }).join(" ");

const LEFT_BODY = "M0,238 V126 A35,35 0 0 1 70,126 V238 Z";
const RIGHT_BODY = "M123,238 V126 A35,35 0 0 1 193,126 V238 Z";

interface StafhiveMarkProps {
  /** Pixel size of the square box. Default 36. */
  size?: number;
  tone?: MarkTone;
  /** Loading state: heads bob in turn and the gold cell breathes. */
  animated?: boolean;
  className?: string;
  title?: string;
}

const StafhiveMark: React.FC<StafhiveMarkProps> = ({
  size = 36,
  tone = "auto",
  animated = false,
  className = "",
  title = "Stafhive",
}) => {
  const id = "sh" + useId().replace(/:/g, "");
  const left = tone === "white" ? "#FFFFFF" : tone === "color" ? BRAND.royal : "var(--mark-left)";
  const right = BRAND.sky;

  return (
    <svg
      width={size}
      height={size}
      viewBox="-22 0 238 238"
      className={`${animated ? "shm-live" : ""} ${className}`}
      role="img"
      aria-label={title}
    >
      <defs>
        {/* The gold cell sits in a gap cut out of both bodies. */}
        <mask id={id} maskUnits="userSpaceOnUse" x="-22" y="0" width="238" height="238">
          <rect x="-22" y="0" width="238" height="238" fill="#fff" />
          <polygon points={hex(96.5, 160, 55)} fill="#000" />
        </mask>
      </defs>
      <polygon className="shm-head shm-head-l" points={hex(35, 36, 34)} fill={left} />
      <polygon className="shm-head shm-head-r" points={hex(158, 36, 34)} fill={right} />
      <g mask={`url(#${id})`}>
        <path d={LEFT_BODY} fill={left} />
        <path d={RIGHT_BODY} fill={right} />
      </g>
      <polygon className="shm-cell" points={hex(96.5, 160, 46)} fill={BRAND.gold} />
    </svg>
  );
};

export default StafhiveMark;

interface WordmarkProps {
  tone?: MarkTone;
  /** Font size in px. The mark beside it should be about 1.2x this. */
  size?: number;
  className?: string;
}

/**
 * "Stafhive" set in Inter Bold with -4.5% tracking. "hive" takes the brand
 * colour and the dot of its i is a gold hive cell.
 */
export const StafhiveWordmark: React.FC<WordmarkProps> = ({
  tone = "auto",
  size = 20,
  className = "",
}) => {
  const staf = tone === "white" ? "#FFFFFF" : tone === "color" ? BRAND.ink : "var(--mark-staf)";
  const hive = tone === "white" ? BRAND.sky : tone === "color" ? BRAND.royal : "var(--mark-hive)";
  const cell = size * 0.3;
  return (
    <span
      className={`inline-flex items-baseline font-bold leading-none ${className}`}
      style={{ fontSize: size, letterSpacing: "-0.045em" }}
      aria-label="Stafhive"
    >
      <span aria-hidden="true" style={{ color: staf }}>
        Staf
      </span>
      <span aria-hidden="true" style={{ color: hive }}>
        h
        <span className="relative inline-block">
          {"ı"}
          <svg
            className="absolute left-1/2 -translate-x-1/2"
            style={{ top: size * 0.25 - cell }}
            width={cell}
            height={cell}
            viewBox="-1 -1 2 2"
          >
            <polygon points={hex(0, 0, 1)} fill={BRAND.gold} />
          </svg>
        </span>
        ve
      </span>
    </span>
  );
};

/** Mark + wordmark, the primary lockup. */
export const StafhiveLockup: React.FC<WordmarkProps & { markSize?: number }> = ({
  tone = "auto",
  size = 20,
  markSize,
  className = "",
}) => (
  <span className={`inline-flex items-center gap-2 ${className}`}>
    <StafhiveMark size={markSize ?? Math.round(size * 1.35)} tone={tone} />
    <StafhiveWordmark size={size} tone={tone} />
  </span>
);
