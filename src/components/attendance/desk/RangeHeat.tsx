import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CalendarDaysIcon } from "@heroicons/react/24/outline";
import { Card, EmptyNote } from "../../dashboard/deck/primitives";
import { CountUp, DECK_EASE, useSeen } from "../../dashboard/deck/motionKit";
import { toneOf } from "../rosterTone";
import { clockLabel, useWidth } from "./deskParts";

/**
 * A range, read three ways in one card: a calendar where every working day is
 * a tile (how full the office was, or how one person's day went), the split
 * by status as rows that filter the list further down, and the spread of
 * arrival times against the cutoff.
 */

export interface HeatDay {
  date: string;
  /** 0..1 - how much of the day was attended. */
  level: number;
  /** The status that colours the tile, for one person. */
  status?: string;
  late?: number;
  present?: number;
  absent?: number;
  note?: string;
}

export interface SplitRow {
  label: string;
  count: number;
  ink: string;
}

interface Props {
  isAdmin: boolean;
  from: string;
  to: string;
  days: HeatDay[];
  split: SplitRow[];
  splitTotal: number;
  rate: number | null;
  arrivals: number[];
  cutoffMin: number | null;
  loading: boolean;
  fetched: boolean;
  selected: string | null;
  onSelect: (label: string) => void;
  onOpenDay?: (date: string) => void;
}

const pad = (n: number) => String(n).padStart(2, "0");
const isoOf = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dayOf = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
};

/* ------------------------------------------------------------------ */

const Calendar: React.FC<{
  isAdmin: boolean;
  from: string;
  to: string;
  days: HeatDay[];
  onOpenDay?: (date: string) => void;
}> = ({ isAdmin, from, to, days, onOpenDay }) => {
  const reduce = useReducedMotion();
  const [ref, width] = useWidth<HTMLDivElement>();
  const seen = useSeen(ref);
  const [hover, setHover] = React.useState<
    (HeatDay & { x: number; y: number }) | null
  >(null);
  const byDate = React.useMemo(
    () => new Map(days.map((d) => [d.date, d])),
    [days],
  );

  /* weeks as columns, Monday on top */
  const start = dayOf(from);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  const end = dayOf(to);
  const weeks: Date[][] = [];
  for (let d = new Date(start); d <= end;) {
    const week: Date[] = [];
    for (let k = 0; k < 7; k += 1) {
      week.push(new Date(d));
      d.setDate(d.getDate() + 1);
    }
    weeks.push(week);
  }
  // Tiles grow to fill the card: a short range gets big, readable tiles.
  const gap = weeks.length > 30 ? 3 : 5;
  const fit = width ? (width - 40) / weeks.length - gap : 26;
  const cellW = Math.round(Math.max(11, Math.min(90, fit)));
  const cell = Math.round(Math.max(11, Math.min(34, fit)));
  const today = isoOf(new Date());

  return (
    <div ref={ref} className="relative overflow-x-auto pb-1">
      <div className="inline-flex gap-2">
        <div
          className="grid text-[10px] font-semibold text-gray-400"
          style={{ gridTemplateRows: `16px repeat(7, ${cell}px)`, rowGap: gap }}
        >
          <span />
          {["Mon", "", "Wed", "", "Fri", "", ""].map((d, i) => (
            <span key={i} className="flex items-center pr-1">
              {d}
            </span>
          ))}
        </div>
        <div className="flex" style={{ gap }}>
          {weeks.map((week, w) => {
            const first = week.find((d) => d.getDate() === 1);
            const label = w === 0 ? week[6] : first;
            return (
              <div
                key={w}
                className="grid"
                style={{
                  gridTemplateRows: `16px repeat(7, ${cell}px)`,
                  rowGap: gap,
                }}
              >
                <span className="whitespace-nowrap text-[10px] font-semibold text-gray-400">
                  {label?.toLocaleDateString(undefined, { month: "short" })}
                </span>
                {week.map((d, k) => {
                  const iso = isoOf(d);
                  const inRange = iso >= from && iso <= to && iso <= today;
                  const weekend = k >= 5;
                  const hit = byDate.get(iso);
                  let bg = "var(--deck-well)";
                  if (inRange && hit) {
                    if (isAdmin) {
                      // Most days sit near full, so the scale starts at 60% attended
                      // to keep the differences between them visible.
                      const t = Math.max(
                        0,
                        Math.min(1, (hit.level - 0.6) / 0.4),
                      );
                      bg = `color-mix(in srgb, rgb(var(--brand-600)) ${Math.round(14 + t * t * 86)}%, transparent)`;
                    } else bg = toneOf(hit.status || "Absent").ink;
                  }
                  return (
                    <motion.button
                      key={iso}
                      type="button"
                      disabled={!inRange || !hit}
                      onClick={() => hit && onOpenDay?.(iso)}
                      onMouseEnter={(e) => {
                        if (!hit) return;
                        const box = (
                          e.currentTarget as HTMLElement
                        ).getBoundingClientRect();
                        const host = ref.current!.getBoundingClientRect();
                        setHover({
                          ...hit,
                          x: box.left - host.left + cellW / 2,
                          y: box.top - host.top,
                        });
                      }}
                      onMouseLeave={() => setHover(null)}
                      className="relative rounded-[6px] outline-none transition-transform hover:z-10 hover:scale-125 focus-visible:ring-2 focus-visible:ring-brand-500 disabled:hover:scale-100"
                      style={{
                        width: cellW,
                        height: cell,
                        background: inRange ? bg : "transparent",
                        opacity: !inRange ? 0.25 : weekend && !hit ? 0.5 : 1,
                        border: !inRange
                          ? "1px dashed var(--deck-line)"
                          : undefined,
                        borderRadius: cell > 20 ? 8 : 4,
                      }}
                      initial={reduce ? false : { scale: 0, opacity: 0 }}
                      animate={
                        seen
                          ? {
                              scale: 1,
                              opacity: !inRange
                                ? 0.25
                                : weekend && !hit
                                  ? 0.5
                                  : 1,
                            }
                          : undefined
                      }
                      transition={{
                        delay: (w + k) * 0.018,
                        duration: 0.35,
                        ease: DECK_EASE,
                      }}
                    >
                      {isAdmin && hit && (hit.late || 0) > 0 && cell > 14 && (
                        <span
                          className="absolute bottom-0 left-0 right-0 rounded-b-[inherit] bg-amber-500"
                          style={{
                            height: Math.max(
                              2,
                              ((hit.late || 0) /
                                Math.max(1, hit.present || 1)) *
                                cell *
                                0.6,
                            ),
                          }}
                        />
                      )}
                      {iso === today && (
                        <span className="absolute inset-[-3px] rounded-[inherit] ring-2 ring-gray-900 dark:ring-white" />
                      )}
                    </motion.button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      <AnimatePresence>
        {hover && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            className="pointer-events-none absolute z-30 w-max -translate-x-1/2 -translate-y-full rounded-xl border border-[var(--deck-edge)] bg-[var(--deck-card)] px-3 py-2 shadow-[var(--deck-float-shadow)]"
            style={{ left: hover.x, top: hover.y - 6 }}
          >
            <p className="text-[12px] font-bold text-gray-900 dark:text-white">
              {dayOf(hover.date).toLocaleDateString(undefined, {
                weekday: "short",
                day: "numeric",
                month: "short",
              })}
            </p>
            <p className="text-[11px] text-gray-500 dark:text-gray-400">
              {isAdmin
                ? `${hover.present ?? 0} in, ${hover.late ?? 0} late, ${hover.absent ?? 0} absent`
                : `${hover.status}${hover.note ? ` - ${hover.note}` : ""}`}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

/* ------------------------------------------------------------------ */

const Spread: React.FC<{ arrivals: number[]; cutoffMin: number | null }> = ({
  arrivals,
  cutoffMin,
}) => {
  const reduce = useReducedMotion();
  const ref = React.useRef<HTMLDivElement>(null);
  const seen = useSeen(ref);
  if (!arrivals.length) return null;
  const lo =
    Math.floor(Math.min(...arrivals, cutoffMin ?? Infinity) / 30) * 30 - 30;
  const hi = Math.ceil(Math.max(...arrivals, cutoffMin ?? 0) / 30) * 30 + 30;
  const step = 10;
  const bins: number[] = [];
  for (let t = lo; t < hi; t += step)
    bins.push(arrivals.filter((a) => a >= t && a < t + step).length);
  const max = Math.max(1, ...bins);
  const W = 100;
  const H = 40;
  const pts = bins.map((b, i) => [
    (i / (bins.length - 1)) * W,
    H - (b / max) * (H - 4),
  ]);
  const line = pts
    .map((p, i) => {
      if (!i) return `M${p[0]},${p[1]}`;
      const prev = pts[i - 1];
      const cx = (prev[0] + p[0]) / 2;
      return `C${cx},${prev[1]} ${cx},${p[1]} ${p[0]},${p[1]}`;
    })
    .join(" ");
  const cut = cutoffMin !== null ? ((cutoffMin - lo) / (hi - lo)) * W : null;
  const sorted = [...arrivals].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];

  return (
    <div ref={ref}>
      <div className="flex items-baseline justify-between">
        <p className="text-[12.5px] font-bold text-gray-900 dark:text-white">
          Arrival spread
        </p>
        <p className="text-[11.5px] text-gray-500 dark:text-gray-400">
          typical{" "}
          <b className="font-bold text-gray-800 dark:text-gray-100">
            {clockLabel(median)}
          </b>
        </p>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="mt-2 h-[72px] w-full overflow-visible"
      >
        <defs>
          <linearGradient id="att-spread-early" x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="0"
              stopColor="rgb(var(--brand-500))"
              stopOpacity="0.45"
            />
            <stop
              offset="1"
              stopColor="rgb(var(--brand-500))"
              stopOpacity="0"
            />
          </linearGradient>
          <linearGradient id="att-spread-late" x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="0"
              stopColor="rgb(var(--warning-500))"
              stopOpacity="0.5"
            />
            <stop
              offset="1"
              stopColor="rgb(var(--warning-500))"
              stopOpacity="0"
            />
          </linearGradient>
          {cut !== null && (
            <>
              <clipPath id="att-spread-a">
                <rect x="0" y="-5" width={cut} height={H + 10} />
              </clipPath>
              <clipPath id="att-spread-b">
                <rect x={cut} y="-5" width={W - cut} height={H + 10} />
              </clipPath>
            </>
          )}
        </defs>
        <motion.g
          initial={reduce ? false : { opacity: 0 }}
          animate={seen ? { opacity: 1 } : undefined}
          transition={{ duration: 0.8, delay: 0.3 }}
        >
          <path
            d={`${line} L${W},${H} L0,${H} Z`}
            fill="url(#att-spread-early)"
            clipPath={cut !== null ? "url(#att-spread-a)" : undefined}
          />
          {cut !== null && (
            <path
              d={`${line} L${W},${H} L0,${H} Z`}
              fill="url(#att-spread-late)"
              clipPath="url(#att-spread-b)"
            />
          )}
        </motion.g>
        <motion.path
          d={line}
          fill="none"
          strokeWidth="1.6"
          vectorEffect="non-scaling-stroke"
          style={{ stroke: "rgb(var(--brand-600))" }}
          initial={reduce ? false : { pathLength: 0 }}
          animate={seen ? { pathLength: 1 } : undefined}
          transition={{ duration: 1.3, ease: DECK_EASE }}
        />
        {cut !== null && (
          <line
            x1={cut}
            x2={cut}
            y1={-2}
            y2={H}
            strokeDasharray="2 2"
            vectorEffect="non-scaling-stroke"
            style={{ stroke: "rgb(var(--warning-500))" }}
            strokeWidth="1.5"
          />
        )}
      </svg>
      <div className="mt-1 flex justify-between text-[10.5px] font-semibold text-gray-400">
        <span>{clockLabel(lo)}</span>
        {cutoffMin !== null && (
          <span className="text-amber-600 dark:text-amber-400">
            cutoff {clockLabel(cutoffMin)}
          </span>
        )}
        <span>{clockLabel(hi)}</span>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */

const RangeHeat: React.FC<Props> = ({
  isAdmin,
  from,
  to,
  days,
  split,
  splitTotal,
  rate,
  arrivals,
  cutoffMin,
  loading,
  fetched,
  selected,
  onSelect,
  onOpenDay,
}) => {
  const reduce = useReducedMotion();

  return (
    <Card className="!h-auto" label="Range report">
      {!fetched && !loading ? (
        <EmptyNote
          icon={CalendarDaysIcon}
          title="Nothing loaded for this range yet"
          text="Press Fetch attendance above and the calendar fills in."
        />
      ) : (
        <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="deck-overline text-gray-400">
                  {isAdmin
                    ? "Office fullness, day by day"
                    : "Every working day"}
                </p>
                <p className="mt-1 font-display text-[44px] font-extrabold leading-none tracking-tight text-gray-900 dark:text-white">
                  {loading ? (
                    "-"
                  ) : rate === null ? (
                    "-"
                  ) : (
                    <CountUp value={`${rate}%`} duration={1.4} />
                  )}
                  <span className="ml-2 align-middle text-[14px] font-semibold tracking-normal text-gray-500">
                    attended
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-2 text-[11px] font-semibold text-gray-400">
                {isAdmin ? (
                  <>
                    Fewer
                    {[20, 45, 70, 100].map((v) => (
                      <span
                        key={v}
                        className="h-3 w-3 rounded-[4px]"
                        style={{
                          background: `color-mix(in srgb, rgb(var(--brand-500)) ${v}%, transparent)`,
                        }}
                      />
                    ))}
                    More
                    <span className="ml-2 h-3 w-3 rounded-[4px] bg-amber-500" />
                    late share
                  </>
                ) : (
                  [
                    "On time",
                    "Late",
                    "Work from home",
                    "On leave",
                    "Absent",
                  ].map((s) => (
                    <span key={s} className="inline-flex items-center gap-1">
                      <span
                        className="h-3 w-3 rounded-[4px]"
                        style={{ background: toneOf(s).ink }}
                      />
                      {s === "Work from home" ? "Remote" : s}
                    </span>
                  ))
                )}
              </div>
            </div>
            <div className="mt-6">
              {loading ? (
                <div className="grid grid-cols-[repeat(14,1fr)] gap-1.5">
                  {Array.from({ length: 70 }, (_, i) => (
                    <span
                      key={i}
                      className="deck-shimmer aspect-square rounded-md bg-[var(--deck-bone)]"
                    />
                  ))}
                </div>
              ) : (
                <Calendar
                  isAdmin={isAdmin}
                  from={from}
                  to={to}
                  days={days}
                  onOpenDay={onOpenDay}
                />
              )}
            </div>
          </div>

          <div className="min-w-0 space-y-6 xl:border-l xl:border-[var(--deck-line)] xl:pl-8">
            <div>
              <p className="text-[12.5px] font-bold text-gray-900 dark:text-white">
                The split
              </p>
              <p className="text-[11.5px] text-gray-500 dark:text-gray-400">
                Click one to list only those below
              </p>
              <ul className="mt-3 space-y-1">
                {split.map((row, i) => {
                  const share = splitTotal ? row.count / splitTotal : 0;
                  const on = selected === row.label;
                  return (
                    <li key={row.label}>
                      <motion.button
                        type="button"
                        onClick={() => onSelect(row.label)}
                        aria-pressed={on}
                        whileHover={reduce ? undefined : { x: 3 }}
                        className={`deck-focus relative w-full rounded-2xl px-3 py-2 text-left transition-colors ${
                          on ? "" : "hover:bg-[var(--deck-well)]"
                        } ${selected && !on ? "opacity-50" : ""}`}
                        style={
                          on
                            ? {
                                background: `color-mix(in srgb, ${row.ink} 12%, transparent)`,
                              }
                            : undefined
                        }
                      >
                        <span className="flex items-center justify-between gap-3">
                          <span className="flex items-center gap-2 text-[13px] font-semibold text-gray-700 dark:text-gray-200">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ background: row.ink }}
                            />
                            {row.label}
                          </span>
                          <span className="text-[13px] tabular-nums text-gray-500">
                            <b className="font-display text-[15px] font-extrabold text-gray-900 dark:text-white">
                              {loading ? "-" : row.count}
                            </b>{" "}
                            {Math.round(share * 100)}%
                          </span>
                        </span>
                        <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-[var(--deck-well)]">
                          <motion.span
                            className="block h-full rounded-full"
                            style={{ background: row.ink }}
                            initial={reduce ? false : { width: 0 }}
                            animate={{ width: `${share * 100}%` }}
                            transition={{
                              delay: 0.2 + i * 0.08,
                              duration: 0.9,
                              ease: DECK_EASE,
                            }}
                          />
                        </span>
                      </motion.button>
                    </li>
                  );
                })}
              </ul>
            </div>
            <Spread arrivals={arrivals} cutoffMin={cutoffMin} />
          </div>
        </div>
      )}
    </Card>
  );
};

export default RangeHeat;
