import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Card, CardHead } from "../dashboard/deck/primitives";
import { useSeen } from "../dashboard/deck/motionKit";
import { useWidth } from "../attendance/desk/deskParts";
import {
  BANDS,
  BAND_ORDER,
  bandOf,
  dayLabel,
  type Band,
  type Incident,
} from "./lateParts";
import { SpreadSkeleton } from "../skeletons/rows";

/**
 * Every late arrival on one axis: minutes past the cutoff.
 *
 * The axis is split into the three bands, each a zone you can click to read
 * only those incidents in the log below. Dots stack where they land, so a
 * tall column is a delay that keeps happening.
 */

const DOT = 12;
const STEP = DOT + 3;
const MAX_STACK = 9;

const DelaySpread: React.FC<{
  incidents: Incident[];
  loading: boolean;
  cutoff: string;
  band: Band | null;
  onBand: (band: Band | null) => void;
  withNames: boolean;
}> = ({ incidents, loading, cutoff, band, onBand, withNames }) => {
  const [ref, width] = useWidth<HTMLDivElement>();
  const seen = useSeen(ref);
  const reduce = useReducedMotion();
  const [hover, setHover] = React.useState<
    (Incident & { x: number; y: number }) | null
  >(null);

  const top = Math.max(...incidents.map((i) => i.lateMinutes), 0);
  const max = Math.max(45, Math.ceil((top + 1) / 15) * 15);
  const plot = Math.max(width - 8, 200);
  const xOf = (m: number) => 4 + (Math.min(m, max) / max) * plot;

  // Each band owns a zone with a gutter between zones. Inside a zone the dots
  // keep clear of both sides: a dot is placed on the zone's padded inner span,
  // by where its delay falls within the band.
  const GUTTER = 6;
  const PAD = DOT / 2 + 10;
  const zones = (
    [
      { band: "minor", from: 0, to: 5 },
      { band: "habit", from: 5, to: 20 },
      { band: "serious", from: 20, to: max },
    ] as { band: Band; from: number; to: number }[]
  ).map((z) => {
    const left = xOf(z.from) + (z.from === 0 ? 0 : GUTTER);
    const right = xOf(z.to) - (z.to === max ? 0 : GUTTER);
    return { ...z, left, w: right - left };
  });
  const zoneOf = (b: Band) => zones.find((z) => z.band === b)!;
  const dotX = (m: number) => {
    const z = zoneOf(bandOf(m));
    // Minutes in a band run from just past its start to its end.
    const lo = z.from === 0 ? 1 : z.from + 1;
    const span = Math.max(1, z.to - lo);
    const f = Math.min(1, Math.max(0, (Math.min(m, z.to) - lo) / span));
    // A zone too narrow to pad (a phone) keeps its dots in the middle.
    if (z.w < PAD * 2 + DOT) return z.left + z.w / 2;
    // Dots snap to slots at least a dot apart, so columns never overlap
    // however narrow the zone gets.
    const inner = z.w - PAD * 2;
    const slots = Math.max(1, Math.floor(inner / STEP));
    return z.left + PAD + (Math.round(f * slots) / slots) * inner;
  };
  /** The axis labels follow the same placement as the dots. */
  const tickX = (t: number) => (t === 0 ? xOf(0) : dotX(t));

  // Stack the dots in columns a dot wide, so neighbours never overlap. A
  // column never crosses into the next zone.
  const columns = new Map<string, { x: number; list: Incident[] }>();
  [...incidents]
    .sort((a, b) => a.lateMinutes - b.lateMinutes)
    .forEach((inc) => {
      const b = bandOf(inc.lateMinutes);
      const x = dotX(inc.lateMinutes);
      const key = `${b}-${x.toFixed(1)}`;
      const col = columns.get(key) || { x, list: [] };
      col.list.push(inc);
      columns.set(key, col);
    });

  const counts = BAND_ORDER.reduce(
    (acc, b) => ({
      ...acc,
      [b]: incidents.filter((i) => bandOf(i.lateMinutes) === b).length,
    }),
    {} as Record<Band, number>,
  );
  const tallest = Math.min(
    MAX_STACK,
    Math.max(3, ...[...columns.values()].map((c) => c.list.length)),
  );
  const plotH = tallest * STEP + 10;

  // Labels that would run into the one before them are left out.
  const ticks: number[] = [];
  [0, 5, 10, 15, 20, 30, 45, 60, 90, 120]
    .filter((t) => t <= max)
    .forEach((t) => {
      const last = ticks[ticks.length - 1];
      if (last == null || tickX(t) - tickX(last) >= (last === 0 ? 62 : 44))
        ticks.push(t);
    });

  let order = 0;

  return (
    <Card className="!h-auto !p-[26px]">
      <CardHead
        title="How late, how often"
        caption={`Each dot is one late arrival, placed by how far past ${cutoff} it was. Pick a zone to read only those.`}
        action={
          band && (
            <button
              type="button"
              onClick={() => onBand(null)}
              className="deck-focus h-8 rounded-full bg-[var(--deck-well)] px-3 text-[12.5px] font-semibold text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
            >
              Show every zone
            </button>
          )
        }
      />

      <div ref={ref} className="relative mt-6">
        {loading ? (
          <SpreadSkeleton />
        ) : (
          <>
            {/* Zones, each a button over its share of the axis. */}
            <div className="relative" style={{ height: plotH + 34 }}>
              {zones.map((z) => {
                const { left, w } = z;
                const share = incidents.length
                  ? Math.round((counts[z.band] / incidents.length) * 100)
                  : 0;
                const meta = BANDS[z.band];
                const dim = band && band !== z.band;
                return (
                  <button
                    key={z.band}
                    type="button"
                    aria-pressed={band === z.band}
                    onClick={() => onBand(band === z.band ? null : z.band)}
                    className="deck-focus group absolute top-0 rounded-2xl text-left transition-opacity"
                    style={{
                      left,
                      width: w,
                      height: plotH + 34,
                      background: meta.soft,
                      opacity: dim ? 0.35 : 1,
                    }}
                  >
                    <span className="absolute left-3 top-2.5 flex flex-col whitespace-nowrap">
                      <span className="flex items-baseline gap-1.5">
                        {w > 70 && (
                          <span
                            className="text-[11px] font-bold uppercase tracking-[0.08em]"
                            style={{ color: meta.ink }}
                          >
                            {meta.label}
                          </span>
                        )}
                        <span className="text-[12px] font-bold tabular-nums text-gray-900 dark:text-white">
                          {counts[z.band]}
                        </span>
                        {w > 110 && (
                          <span className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                            {share}%
                          </span>
                        )}
                      </span>
                    </span>
                  </button>
                );
              })}

              {/* The cutoff itself, the zero of this axis. */}
              <span
                aria-hidden
                className="absolute bottom-0 top-0 w-[2px] rounded-full bg-gray-900 dark:bg-white"
                style={{ left: xOf(0) - 1 }}
              />

              {[...columns.values()].map(({ x, list }) =>
                list.slice(0, MAX_STACK).map((inc, k) => {
                  const y = plotH + 30 - (k + 1) * STEP;
                  const b = bandOf(inc.lateMinutes);
                  const dim = band && band !== b;
                  const i = order++;
                  const more = k === MAX_STACK - 1 && list.length > MAX_STACK;
                  return (
                    <motion.span
                      key={`${inc.employeeId ?? "me"}-${inc.date}`}
                      className="pointer-events-auto absolute grid place-items-center rounded-full text-[8px] font-bold text-white"
                      style={{
                        left: x - DOT / 2,
                        top: y,
                        width: DOT,
                        height: DOT,
                        background: BANDS[b].ink,
                        boxShadow: "0 0 0 2px var(--deck-card)",
                      }}
                      initial={
                        reduce ? false : { opacity: 0, y: -26, scale: 0.4 }
                      }
                      animate={
                        seen
                          ? { opacity: dim ? 0.2 : 1, y: 0, scale: 1 }
                          : undefined
                      }
                      transition={{
                        type: "spring",
                        stiffness: 380,
                        damping: 20,
                        delay: reduce ? 0 : 0.2 + Math.min(i, 90) * 0.012,
                      }}
                      onMouseEnter={() => setHover({ ...inc, x, y })}
                      onMouseLeave={() => setHover(null)}
                    >
                      {more ? "+" : ""}
                    </motion.span>
                  );
                }),
              )}

              <AnimatePresence>
                {hover && (
                  <motion.div
                    key={`${hover.employeeId}-${hover.date}`}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.15 }}
                    className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-xl bg-gray-900 px-3 py-2 text-[12px] text-white shadow-lg dark:bg-gray-700"
                    style={{ left: hover.x, top: hover.y - 6 }}
                  >
                    <span className="font-semibold">
                      +{hover.lateDisplay || `${hover.lateMinutes}m`}
                    </span>
                    <span className="text-white/70">
                      {" "}
                      {withNames && hover.name ? `${hover.name}, ` : ""}
                      {dayLabel(hover.date, {
                        weekday: "short",
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Minutes past the cutoff. */}
            <div className="relative mt-2 h-5">
              {ticks.map((t) => (
                <span
                  key={t}
                  className="absolute -translate-x-1/2 text-[11px] font-medium tabular-nums text-gray-400 dark:text-gray-500"
                  style={{ left: tickX(t) }}
                >
                  {t === 0 ? cutoff : `+${t}m`}
                </span>
              ))}
            </div>

            {incidents.length === 0 && (
              <p className="absolute inset-x-0 top-12 text-center text-[13px] font-medium text-gray-500 dark:text-gray-400">
                Nobody arrived after {cutoff} in this range.
              </p>
            )}
          </>
        )}
      </div>
    </Card>
  );
};

export default DelaySpread;
