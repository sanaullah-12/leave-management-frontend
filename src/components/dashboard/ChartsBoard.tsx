import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

/**
 * The Charts tab, drawn in the product's own shapes rather than stock chart
 * furniture: the year as columns of hive cells, leave types as a ranked list,
 * and a request split as one proportional bar. Each answers one question in a
 * sentence first, and the graphic shows the shape behind that sentence.
 */

const hexPoints = (cx: number, cy: number, r: number) =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 180) * (60 * i - 90);
    return `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
  }).join(" ");

/* ------------------------------------------------------------------ */
/* The year in cells                                                   */
/* ------------------------------------------------------------------ */

export interface MonthPoint {
  month: string;
  value: number;
}

/** Stack height for the busiest month; every other month is scaled to it. */
const MAX_CELLS = 10;

export const LeaveYear: React.FC<{
  data: MonthPoint[];
  unit: string;
  /** The heading sentence's subject, e.g. "requests this year". */
  title: string;
  caption?: string;
}> = ({ data, unit, title, caption }) => {
  const reduce = useReducedMotion();
  const now = new Date().getMonth();
  const [hover, setHover] = useState<number | null>(null);

  const model = useMemo(() => {
    const max = Math.max(0, ...data.map((d) => d.value));
    const per = Math.max(1, Math.ceil(max / MAX_CELLS));
    const total = data.reduce((a, d) => a + d.value, 0);
    const peak = data.reduce(
      (best, d, i) => (d.value > data[best].value ? i : best),
      0,
    );
    const soFar = data.slice(0, now + 1);
    const avg = soFar.length ? total / soFar.length : 0;
    return { per, total, peak, avg, max };
  }, [data, now]);

  // Geometry: one column per month, cells stacked bottom-up, every other
  // cell nudged half a step so a column reads as honeycomb, not a bar.
  // Drawn in real pixels from the measured width, so the cells and labels
  // stay their size instead of growing with the column.
  const boxRef = useRef<HTMLDivElement>(null);
  const [boxW, setBoxW] = useState(0);
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBoxW(Math.max(240, e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const colW = boxW / Math.max(1, data.length);
  const R = Math.min(10, colW / 4.2);
  const cellH = R * 1.55;
  const top = 10;
  const height = top + MAX_CELLS * cellH + R + 4;
  const width = data.length * colW;
  const shown = hover ?? now;
  const shownPoint = data[shown];

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-700 dark:text-brand-300">
            {new Date().getFullYear()}
          </p>
          <h2 className="mt-1 font-display text-[28px] font-bold leading-tight tracking-[-0.035em] text-gray-900 dark:text-white">
            {model.total}{" "}
            <span className="text-gray-400 dark:text-gray-500">{title}</span>
          </h2>
          {caption && (
            <p className="mt-1 text-[13px] text-gray-500 dark:text-gray-400">
              {caption}
            </p>
          )}
        </div>
        <dl className="flex gap-8 text-[13px]">
          <div>
            <dt className="text-gray-500 dark:text-gray-400">Busiest month</dt>
            <dd className="mt-0.5 font-display text-[17px] font-bold tracking-[-0.015em] text-gray-900 dark:text-white">
              {model.max
                ? `${data[model.peak].month} · ${data[model.peak].value}`
                : "-"}
            </dd>
          </div>
          <div>
            <dt className="text-gray-500 dark:text-gray-400">
              Monthly average
            </dt>
            <dd className="mt-0.5 text-[17px] font-bold tabular-nums tracking-[-0.02em] text-gray-900 dark:text-white">
              {model.avg ? model.avg.toFixed(1) : "-"}
            </dd>
          </div>
          <div className="min-w-[96px]">
            <dt className="text-gray-500 dark:text-gray-400">
              {shownPoint?.month ?? "-"}
            </dt>
            <dd className="mt-0.5 text-[17px] font-bold tabular-nums tracking-[-0.02em] text-brand-700 dark:text-brand-300">
              {shownPoint ? `${shownPoint.value} ${unit}` : "-"}
            </dd>
          </div>
        </dl>
      </div>

      <div ref={boxRef} className="mt-6" onMouseLeave={() => setHover(null)}>
        <svg
          width={width}
          height={height + 22}
          viewBox={`0 0 ${width} ${height + 22}`}
          className="block"
          role="img"
          aria-label={data.map((d) => `${d.month} ${d.value}`).join(", ")}
        >
          {data.map((d, col) => {
            const cx = col * colW + colW / 2;
            const filled = d.value
              ? Math.max(1, Math.round(d.value / model.per))
              : 0;
            const future = col > now;
            const active = col === shown;
            return (
              <g
                key={d.month}
                onMouseEnter={() => setHover(col)}
                style={{ cursor: "default" }}
              >
                {/* Hit area for the whole column */}
                <rect
                  x={col * colW}
                  y={0}
                  width={colW}
                  height={height + 22}
                  fill="transparent"
                />
                {Array.from({ length: MAX_CELLS }, (_, k) => {
                  const cy = top + (MAX_CELLS - 1 - k) * cellH + R;
                  const x = cx + (k % 2 ? R * 0.5 : -R * 0.5);
                  const on = k < filled;
                  return (
                    <motion.polygon
                      key={k}
                      points={hexPoints(x, cy, R - 1.2)}
                      className={
                        on
                          ? active
                            ? "fill-brand-600 dark:fill-brand-300"
                            : "fill-brand-300 dark:fill-brand-700"
                          : future
                            ? "fill-transparent stroke-gray-200 dark:stroke-gray-700"
                            : "fill-brand-100 dark:fill-white/[0.07]"
                      }
                      strokeWidth={future && !on ? 1 : 0}
                      initial={reduce || !on ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.3,
                        delay: reduce ? 0 : col * 0.04 + k * 0.025,
                      }}
                    />
                  );
                })}
                <text
                  x={cx}
                  y={height + 16}
                  textAnchor="middle"
                  className={`text-[11px] ${
                    active
                      ? "fill-gray-900 font-semibold dark:fill-white"
                      : "fill-gray-400 dark:fill-gray-500"
                  }`}
                >
                  {d.month}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <p className="mt-2 text-[11px] text-gray-400 dark:text-gray-500">
        Each cell is{" "}
        {model.per === 1
          ? `one ${unit.replace(/s$/, "")}`
          : `up to ${model.per} ${unit}`}
        . Outlined cells are months still ahead.
      </p>
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* Ranked list                                                         */
/* ------------------------------------------------------------------ */

export const RankedBars: React.FC<{
  title: string;
  caption?: string;
  items: { name: string; value: number }[];
  unit: string;
  empty: string;
}> = ({ title, caption, items, unit, empty }) => {
  const sorted = [...items].sort((a, b) => b.value - a.value);
  const total = sorted.reduce((a, d) => a + d.value, 0);
  const max = Math.max(1, ...sorted.map((d) => d.value));

  return (
    <section>
      <h3 className="font-display text-[16px] font-bold tracking-[-0.015em] text-gray-900 dark:text-gray-100">
        {title}
      </h3>
      {caption && (
        <p className="mt-0.5 text-[13px] text-gray-500 dark:text-gray-400">
          {caption}
        </p>
      )}
      {total === 0 ? (
        <p className="py-10 text-sm text-gray-400 dark:text-gray-500">
          {empty}
        </p>
      ) : (
        <ol className="mt-5 space-y-4">
          {sorted.map((d, i) => (
            <li key={d.name}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="flex items-baseline gap-2.5 font-semibold text-gray-900 dark:text-gray-100">
                  <span className="w-4 text-xs tabular-nums text-gray-400">
                    {i + 1}
                  </span>
                  {d.name}
                </span>
                <span className="tabular-nums text-gray-500 dark:text-gray-400">
                  <span className="font-semibold text-gray-900 dark:text-gray-100">
                    {d.value}
                  </span>{" "}
                  {unit} · {Math.round((d.value / total) * 100)}%
                </span>
              </div>
              <div className="ml-[26px] mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--surface-hover)]">
                <motion.div
                  className={`h-full rounded-full ${i === 0 ? "bg-brand-600 dark:bg-brand-300" : "bg-brand-300 dark:bg-brand-700"}`}
                  initial={{ width: 0 }}
                  animate={{ width: `${(d.value / max) * 100}%` }}
                  transition={{
                    duration: 0.6,
                    delay: i * 0.06,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                />
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* One proportional split                                              */
/* ------------------------------------------------------------------ */

export interface SplitPart {
  label: string;
  value: number;
  color: string;
  onClick?: () => void;
}

export const SplitMeter: React.FC<{
  title: string;
  /** The sentence the split answers, e.g. "5 still waiting on you". */
  headline: React.ReactNode;
  parts: SplitPart[];
  footnote?: React.ReactNode;
}> = ({ title, headline, parts, footnote }) => {
  const total = parts.reduce((a, p) => a + p.value, 0);
  return (
    <section>
      <h3 className="font-display text-[16px] font-bold tracking-[-0.015em] text-gray-900 dark:text-gray-100">
        {title}
      </h3>
      <p className="mt-3 font-display text-[26px] font-bold leading-tight tracking-[-0.035em] text-gray-900 dark:text-white">
        {headline}
      </p>

      <div className="mt-5 flex h-3 gap-[3px] overflow-hidden rounded-full bg-[var(--surface-hover)]">
        {total > 0 &&
          parts.map((p, i) =>
            p.value ? (
              <motion.div
                key={p.label}
                className="h-full first:rounded-l-full last:rounded-r-full"
                style={{ background: p.color }}
                initial={{ flexGrow: 0 }}
                animate={{ flexGrow: p.value }}
                transition={{
                  duration: 0.6,
                  delay: i * 0.08,
                  ease: [0.22, 1, 0.36, 1],
                }}
              />
            ) : null,
          )}
      </div>

      <ul className="mt-5 divide-y divide-[var(--pane-divider)]">
        {parts.map((p) => {
          const body = (
            <>
              <span className="flex items-center gap-2.5 text-sm text-gray-600 dark:text-gray-300">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ background: p.color }}
                />
                {p.label}
              </span>
              <span className="text-sm tabular-nums text-gray-500 dark:text-gray-400">
                <span className="font-semibold text-gray-900 dark:text-gray-100">
                  {p.value}
                </span>
                {total ? ` · ${Math.round((p.value / total) * 100)}%` : ""}
              </span>
            </>
          );
          return (
            <li key={p.label}>
              {p.onClick ? (
                <button
                  type="button"
                  onClick={p.onClick}
                  className="-mx-2 flex w-[calc(100%+1rem)] items-center justify-between rounded-lg px-2 py-2.5 transition-colors hover:bg-[var(--pane-well)]"
                >
                  {body}
                </button>
              ) : (
                <div className="flex items-center justify-between py-2.5">
                  {body}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {footnote && (
        <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
          {footnote}
        </p>
      )}
    </section>
  );
};
