import React, { useMemo } from "react";
import type { RosterDayRow } from "../attendance/RosterTables";

/**
 * The morning as a time axis: one dot per check-in, the cut-off as a line,
 * and the late side of it shaded. "2 late" is a count; this shows whether
 * they were two minutes late or forty, and whether the office trickles in or
 * arrives at once.
 */

/** "09:41 AM" or "09:41" -> minutes since midnight. */
export const toMinutes = (t?: string | null): number | null => {
  if (!t) return null;
  const m = t.trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*([AaPp][Mm])?$/);
  if (!m) return null;
  let h = Number(m[1]);
  const min = Number(m[2]);
  const ap = m[3]?.toUpperCase();
  if (ap === "PM" && h < 12) h += 12;
  if (ap === "AM" && h === 12) h = 0;
  return h * 60 + min;
};

const label = (mins: number) => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const ap = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, "0")} ${ap}`;
};

const LANE = 16; // px between stacked dots
const DOT = 12;

interface Props {
  rows: RosterDayRow[];
  cutoffTime?: string | null;
}

const ArrivalTimeline: React.FC<Props> = ({ rows, cutoffTime }) => {
  const model = useMemo(() => {
    const cutoff = toMinutes(cutoffTime);
    const arrivals = rows
      .map((r) => ({ row: r, t: toMinutes(r.checkIn) }))
      .filter((a): a is { row: RosterDayRow; t: number } => a.t !== null)
      .sort((a, b) => a.t - b.t);
    if (!arrivals.length) return null;

    const first = arrivals[0].t;
    const last = arrivals[arrivals.length - 1].t;
    const lo = Math.floor(Math.min(first, (cutoff ?? first) - 45) / 30) * 30;
    const hi = Math.ceil(Math.max(last, (cutoff ?? last) + 30) / 30) * 30;
    const span = Math.max(30, hi - lo);
    const pct = (t: number) => ((t - lo) / span) * 100;

    // Stack dots that would overlap, lowest free lane first.
    const lanes: number[] = [];
    const dots = arrivals.map((a) => {
      const x = pct(a.t);
      let lane = lanes.findIndex((lastX) => x - lastX > 1.8);
      if (lane === -1) {
        lane = lanes.length;
        lanes.push(x);
      } else lanes[lane] = x;
      return { ...a, x, lane, late: cutoff !== null && a.t > cutoff };
    });

    const ticks: number[] = [];
    for (let t = lo; t <= hi; t += 30) ticks.push(t);
    const median = arrivals[Math.floor((arrivals.length - 1) / 2)].t;
    const lateCount = dots.filter((d) => d.late).length;

    return {
      dots,
      ticks,
      pct,
      cutoff,
      lanes: Math.max(1, lanes.length),
      first,
      median,
      lateCount,
    };
  }, [rows, cutoffTime]);

  if (!model) return null;
  const height = model.lanes * LANE + 8;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-baseline gap-x-6 gap-y-1 text-[13px] text-gray-500 dark:text-gray-400">
        <span>
          First in{" "}
          <span className="font-semibold text-gray-900 dark:text-gray-100">
            {label(model.first)}
          </span>
        </span>
        <span>
          Typical arrival{" "}
          <span className="font-semibold text-gray-900 dark:text-gray-100">
            {label(model.median)}
          </span>
        </span>
        {model.cutoff !== null && (
          <span>
            After cut-off{" "}
            <span className="font-semibold text-[var(--warning-text)]">
              {model.lateCount}
            </span>
          </span>
        )}
      </div>

      <div className="relative" style={{ height: height + 28 }}>
        {/* Late zone */}
        {model.cutoff !== null && (
          <div
            className="absolute bottom-7 top-0 right-0 rounded-r-lg bg-[var(--warning-soft)]"
            style={{ left: `${model.pct(model.cutoff)}%` }}
            aria-hidden
          />
        )}

        {/* Dots, stacked upward from the axis */}
        {model.dots.map((d) => (
          <span
            key={`${d.row.employeeId}-${d.t}`}
            title={`${d.row.name} · ${d.row.checkIn}`}
            className="absolute rounded-full ring-2 ring-[color:var(--surface-base)] transition-transform hover:scale-125"
            style={{
              width: DOT,
              height: DOT,
              left: `calc(${d.x}% - ${DOT / 2}px)`,
              bottom: 28 + 4 + d.lane * LANE,
              background: d.late ? "var(--warning)" : "var(--success)",
            }}
          />
        ))}

        {/* Cut-off line */}
        {model.cutoff !== null && (
          <div
            className="absolute bottom-7 top-0 border-l-2 border-dashed border-[var(--warning)]"
            style={{ left: `${model.pct(model.cutoff)}%` }}
          >
            <span className="absolute -top-0.5 left-1.5 whitespace-nowrap text-[11px] font-semibold text-[var(--warning-text)]">
              Cut-off {label(model.cutoff)}
            </span>
          </div>
        )}

        {/* Axis */}
        <div className="absolute inset-x-0 bottom-7 border-t border-[var(--border-strong)]" />
        {model.ticks.map((t, i) => (
          <span
            key={t}
            /* The end labels hang inward so they never leave the axis. */
            className={`absolute bottom-0 whitespace-nowrap text-[11px] tabular-nums text-gray-400 dark:text-gray-500 ${
              i === 0 ? "" : i === model.ticks.length - 1 ? "-translate-x-full" : "-translate-x-1/2"
            }`}
            style={{ left: `${model.pct(t)}%` }}
          >
            {label(t)}
          </span>
        ))}
      </div>
    </div>
  );
};

export default ArrivalTimeline;
