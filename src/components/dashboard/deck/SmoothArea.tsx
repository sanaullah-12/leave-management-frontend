import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { DECK_EASE, DRAW_EASE, useSeen } from "./motionKit";

/**
 * A smooth area chart with one pinned reading.
 *
 * Drawn as a single SVG stretched to its box (so it fills any card width) with
 * every mark that must keep its shape - the dot, the bubble, the labels - laid
 * over it in HTML at the same percentages. Strokes use non-scaling-stroke so
 * stretching never thickens them.
 *
 * The curve is monotone: it never swings above or below the data between two
 * points, so a smooth line still tells the truth about a dip or a peak.
 */

export interface AreaPoint {
  key: string;
  /** The axis label, e.g. "Mo". */
  label: string;
  /** A second line under the label, e.g. the day of the month. */
  sub?: string;
  /** Null draws no point (no reading that day). */
  value: number | null;
  /** The bubble's second line for this point. */
  note?: string;
}

interface Props {
  points: AreaPoint[];
  format: (value: number) => string;
  /** A dashed line across the chart, e.g. the arrival cut-off. */
  reference?: { value: number; label: string };
  /** Index shown before anyone hovers; defaults to the last reading. */
  initialIndex?: number;
  height?: number;
  /** Lower values draw higher (e.g. earlier arrivals at the top). */
  invert?: boolean;
  icon?: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  ariaLabel: string;
}

const W = 1000;

/* d3's monotoneX tangents (Steffen's method), so the curve never overshoots. */
const sign = (x: number) => (x < 0 ? -1 : 1);
const slope3 = (
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
) => {
  const h0 = x1 - x0;
  const h1 = x2 - x1;
  const s0 = (y1 - y0) / (h0 || 1);
  const s1 = (y2 - y1) / (h1 || 1);
  const p = (s0 * h1 + s1 * h0) / (h0 + h1 || 1);
  return (
    (sign(s0) + sign(s1)) *
      Math.min(Math.abs(s0), Math.abs(s1), 0.5 * Math.abs(p)) || 0
  );
};

function monotonePath(pts: { x: number; y: number }[]) {
  const n = pts.length;
  if (n === 0) return "";
  if (n === 1) return `M${pts[0].x},${pts[0].y}`;
  if (n === 2) return `M${pts[0].x},${pts[0].y}L${pts[1].x},${pts[1].y}`;

  const t: number[] = new Array(n);
  for (let i = 1; i < n - 1; i += 1) {
    t[i] = slope3(
      pts[i - 1].x,
      pts[i - 1].y,
      pts[i].x,
      pts[i].y,
      pts[i + 1].x,
      pts[i + 1].y,
    );
  }
  const h0 = pts[1].x - pts[0].x;
  t[0] = h0 ? ((3 * (pts[1].y - pts[0].y)) / h0 - t[1]) / 2 : 0;
  const hn = pts[n - 1].x - pts[n - 2].x;
  t[n - 1] = hn ? ((3 * (pts[n - 1].y - pts[n - 2].y)) / hn - t[n - 2]) / 2 : 0;

  let d = `M${pts[0].x},${pts[0].y}`;
  for (let i = 0; i < n - 1; i += 1) {
    const dx = (pts[i + 1].x - pts[i].x) / 3;
    d += `C${pts[i].x + dx},${pts[i].y + dx * t[i]},${pts[i + 1].x - dx},${pts[i + 1].y - dx * t[i + 1]},${pts[i + 1].x},${pts[i + 1].y}`;
  }
  return d;
}

const SmoothArea: React.FC<Props> = ({
  points,
  format,
  reference,
  initialIndex,
  height = 210,
  invert = false,
  icon: Icon,
  ariaLabel,
}) => {
  const gradientId = React.useId().replace(/:/g, "");
  const clipId = `${gradientId}-draw`;
  const boxRef = React.useRef<HTMLDivElement>(null);
  const seen = useSeen(boxRef);
  const reduce = useReducedMotion();
  const n = points.length;

  const values = points
    .map((p) => p.value)
    .filter((v): v is number => v !== null && Number.isFinite(v));
  const lastReading = (() => {
    for (let i = n - 1; i >= 0; i -= 1) if (points[i].value !== null) return i;
    return -1;
  })();

  const [active, setActive] = React.useState<number>(
    initialIndex ?? lastReading,
  );
  // A new series (another tab or range) starts on its own latest reading.
  const signature = points.map((p) => `${p.key}:${p.value}`).join("|");
  React.useEffect(() => {
    setActive(initialIndex ?? lastReading);
  }, [initialIndex, lastReading, signature]);

  if (!values.length) return null;

  // Pad the range so a small wobble reads as a wobble, not a cliff: the band
  // the data occupies never fills more than about half the height.
  const lo = Math.min(...values, ...(reference ? [reference.value] : []));
  const hi = Math.max(...values, ...(reference ? [reference.value] : []));
  const span = Math.max(hi - lo, Math.abs(hi) * 0.12, 1);
  const min = Math.max(lo >= 0 ? 0 : -Infinity, lo - span * 0.9);
  const max = hi + span * 0.25;
  // Headroom above for the bubble (about 64px with its gap, so a short chart
  // gives it a larger share), a little below so the curve never sits on the
  // axis.
  const top = Math.min(0.45, Math.max(0.3, 64 / height));
  const bottom = 0.06;
  const yOf = (v: number) => {
    const r = (v - min) / (max - min);
    const u = invert ? r : 1 - r;
    return (top + u * (1 - top - bottom)) * 100;
  };
  const xOf = (i: number) => (n === 1 ? 50 : (i / (n - 1)) * 100);

  const plotted = points
    .map((p, i) =>
      p.value === null ? null : { x: (xOf(i) / 100) * W, y: yOf(p.value) },
    )
    .filter((p): p is { x: number; y: number } => p !== null);

  const line = monotonePath(plotted);
  const area = plotted.length
    ? `${line}L${plotted[plotted.length - 1].x},100L${plotted[0].x},100Z`
    : "";

  const activePoint = active >= 0 ? points[active] : undefined;
  const ax = active >= 0 ? xOf(active) : 0;
  const ay = activePoint?.value != null ? yOf(activePoint.value) : null;

  // Keep the bubble inside the card near either edge.
  const bubbleShift = ax < 14 ? "0%" : ax > 86 ? "-100%" : "-50%";
  const crowded = n > 16;

  return (
    <div className="select-none">
      <div
        ref={boxRef}
        className="relative"
        style={{ height }}
        role="img"
        aria-label={ariaLabel}
      >
        <svg
          viewBox={`0 0 ${W} 100`}
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full overflow-visible"
          aria-hidden
        >
          <defs>
            <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
              <stop
                offset="0%"
                stopColor="rgb(var(--brand-500))"
                stopOpacity="0.34"
              />
              <stop
                offset="100%"
                stopColor="rgb(var(--brand-500))"
                stopOpacity="0"
              />
            </linearGradient>
            {/* Draws the series in from the left, again for each new series. */}
            <clipPath id={clipId}>
              <motion.rect
                key={signature}
                x={-20}
                y={-20}
                height={140}
                initial={{ width: reduce ? W + 40 : 0 }}
                animate={{ width: seen ? W + 40 : 0 }}
                transition={{ duration: 1.8, ease: DRAW_EASE, delay: 0.6 }}
              />
            </clipPath>
          </defs>
          {reference && (
            <line
              x1="0"
              x2={W}
              y1={yOf(reference.value)}
              y2={yOf(reference.value)}
              stroke="rgb(var(--warning-500))"
              strokeWidth="1.5"
              strokeDasharray="6 6"
              vectorEffect="non-scaling-stroke"
            />
          )}
          <g clipPath={`url(#${clipId})`}>
            <path d={area} fill={`url(#${gradientId})`} />
            <path
              d={line}
              fill="none"
              stroke="rgb(var(--brand-600))"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              className="dark:[stroke:rgb(var(--brand-300))]"
            />
          </g>
        </svg>

        {reference && (
          <span
            className="absolute left-0 -translate-y-1/2 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-200 dark:bg-gray-900 dark:text-amber-300 dark:ring-amber-400/30"
            style={{ top: `${yOf(reference.value)}%` }}
          >
            {reference.label}
          </span>
        )}

        {/* The pinned reading: a guide down to the axis, the dot, the bubble. */}
        {activePoint && ay !== null && (
          <motion.div
            key={signature}
            className="pointer-events-none absolute inset-0 z-10"
            initial={reduce ? false : { opacity: 0, y: 6 }}
            animate={seen ? { opacity: 1, y: 0 } : { opacity: 0, y: 6 }}
            transition={{ duration: 0.5, ease: DECK_EASE, delay: 2.3 }}
          >
            <span
              aria-hidden
              className="pointer-events-none absolute bottom-0 border-l-2 border-dotted border-gray-900/40 dark:border-white/40"
              style={{ left: `${ax}%`, top: `${ay}%` }}
            />
            <span
              aria-hidden
              className="pointer-events-none absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-gray-950 bg-white shadow dark:border-white dark:bg-gray-900"
              style={{ left: `${ax}%`, top: `${ay}%` }}
            />
            <div
              className="pointer-events-none absolute z-10 flex items-center gap-2.5 whitespace-nowrap rounded-2xl bg-white py-2 pl-2 pr-3.5 shadow-[0_12px_28px_-12px_rgb(var(--brand-950)/0.45)] dark:bg-gray-950 dark:shadow-[0_12px_28px_-12px_rgb(0_0_0/0.9)]"
              style={{
                left: `${ax}%`,
                top: `${ay}%`,
                transform: `translate(${bubbleShift}, calc(-100% - 16px))`,
              }}
            >
              {Icon && (
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-brand-600 text-white">
                  <Icon className="h-4 w-4" />
                </span>
              )}
              <span className="leading-tight">
                <span className="block font-display text-[15px] font-bold tabular-nums tracking-[-0.02em] text-gray-900 dark:text-white">
                  {format(activePoint.value as number)}
                </span>
                {activePoint.note && (
                  <span className="block text-[11px] text-gray-500 dark:text-gray-400">
                    {activePoint.note}
                  </span>
                )}
              </span>
            </div>
          </motion.div>
        )}

        {/* One invisible column per point, so the whole width is the hover
            target and each reading can be reached with the keyboard. */}
        <div className="absolute inset-0 flex">
          {points.map((p, i) => (
            <button
              key={p.key}
              type="button"
              tabIndex={p.value === null ? -1 : 0}
              aria-label={`${p.label} ${p.sub ?? ""}: ${p.value === null ? "no reading" : format(p.value)}`}
              onMouseEnter={() => p.value !== null && setActive(i)}
              onFocus={() => p.value !== null && setActive(i)}
              className="h-full flex-1 focus:outline-none"
            />
          ))}
        </div>
      </div>

      {/* The axis: the active day sits in a dark pill. */}
      <div className="mt-3 flex">
        {points.map((p, i) => {
          const on = i === active;
          const hidden = crowded && !on && i % 2 === 1 && i !== n - 1;
          return (
            <div
              key={p.key}
              className="flex flex-1 flex-col items-center"
              aria-hidden
            >
              <span
                className={`grid h-7 min-w-[30px] place-items-center rounded-full px-1.5 text-[11.5px] font-semibold transition-colors ${
                  on
                    ? "bg-gray-950 text-white dark:bg-white dark:text-gray-950"
                    : hidden
                      ? "text-transparent"
                      : "text-gray-500 dark:text-gray-400"
                }`}
              >
                {p.label}
              </span>
              {p.sub && (
                <span
                  className={`mt-1 text-[10.5px] tabular-nums ${
                    hidden
                      ? "text-transparent"
                      : "text-gray-400 dark:text-gray-500"
                  }`}
                >
                  {p.sub}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default SmoothArea;
