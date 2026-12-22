import React, { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ChevronRightIcon } from "@heroicons/react/24/outline";
import type { RosterDayRow, RosterTotals } from "../attendance/RosterTables";
import { attendanceRate } from "../attendance/rosterTone";
import "../../styles/today-hive.css";

/**
 * Today, as the hive: every person on the roster is one cell, coloured by how
 * their day went, beside the short list of things that need someone.
 *
 * The cells are grouped by state, so the colours cluster and the shape of the
 * day reads before any number does. A count tells you 2 people are late; the
 * hive shows you 2 cells in a sea of 160.
 */

export type HiveGroup =
  "present" | "late" | "remote" | "leave" | "absent" | "other";

export const groupOf = (status: string): HiveGroup => {
  if (status === "On time" || status === "Present") return "present";
  if (status === "Late") return "late";
  if (status === "Work from home") return "remote";
  if (status === "On leave") return "leave";
  if (status === "Absent" || status === "No record") return "absent";
  return "other";
};

/** The roster filter each group maps to (the row status TodayRoster matches). */
export const filterOf: Record<HiveGroup, string | null> = {
  present: "On time",
  late: "Late",
  remote: "Work from home",
  leave: "On leave",
  absent: "Absent",
  other: null,
};

/** Bright on navy; the light-ground status tokens would sink into it. */
const INK: Record<HiveGroup, string> = {
  present: "#34D399",
  late: "#FBBF24",
  remote: "#60A5FA",
  leave: "#2DD4BF",
  absent: "#F87171",
  other: "rgba(255,255,255,0.18)",
};

const LABEL: Record<HiveGroup, string> = {
  present: "In on time",
  late: "Late",
  remote: "Remote",
  leave: "On leave",
  absent: "Absent",
  other: "No shift",
};

const ORDER: HiveGroup[] = [
  "present",
  "late",
  "remote",
  "leave",
  "absent",
  "other",
];

export interface QueueItem {
  key: string;
  count: number | string;
  label: string;
  sub?: string;
  onClick?: () => void;
  /** The one item that wants action now: gets the gold point. */
  urgent?: boolean;
}

interface Props {
  dateLabel?: string;
  rows: RosterDayRow[];
  totals: RosterTotals;
  cutoffTime?: string | null;
  loading?: boolean;
  activeFilter: string | null;
  onFilter: (status: string | null) => void;
  queue: QueueItem[];
  queueFooter?: React.ReactNode;
}

const R = 12; // cell radius in SVG units
const W = Math.sqrt(3) * R;
const ROW_H = 1.5 * R;

const hexPoints = (cx: number, cy: number, r: number) =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 180) * (60 * i - 90);
    return `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
  }).join(" ");

const TodayHive: React.FC<Props> = ({
  dateLabel,
  rows,
  totals,
  cutoffTime,
  loading = false,
  activeFilter,
  onFilter,
  queue,
  queueFooter,
}) => {
  const reduce = useReducedMotion();
  const [hover, setHover] = useState<{
    i: number;
    x: number;
    y: number;
  } | null>(null);

  const cells = useMemo(() => {
    const sorted = [...rows].sort((a, b) => {
      const d =
        ORDER.indexOf(groupOf(a.status)) - ORDER.indexOf(groupOf(b.status));
      if (d) return d;
      return (a.checkInAt || a.checkIn || "~").localeCompare(
        b.checkInAt || b.checkIn || "~",
      );
    });
    const n = sorted.length;
    const cols = Math.max(8, Math.min(26, Math.ceil(Math.sqrt(n * 3))));
    return {
      cols,
      rowsCount: Math.max(1, Math.ceil(n / cols)),
      items: sorted.map((row, i) => {
        const r = Math.floor(i / cols);
        const c = i % cols;
        return {
          row,
          group: groupOf(row.status),
          cx: W / 2 + c * W + (r % 2 ? W / 2 : 0),
          cy: R + r * ROW_H,
        };
      }),
    };
  }, [rows]);

  const counts = useMemo(() => {
    const out: Record<HiveGroup, number> = {
      present: 0,
      late: 0,
      remote: 0,
      leave: 0,
      absent: 0,
      other: 0,
    };
    for (const c of cells.items) out[c.group] += 1;
    return out;
  }, [cells]);

  const vbW = cells.cols * W + W / 2;
  const vbH = cells.rowsCount * ROW_H + R / 2 + 1;
  const inNow = totals.onTime + totals.late + totals.workFromHome;
  const expected = inNow + totals.absent;
  const rate = attendanceRate(totals);
  const activeGroup = activeFilter ? groupOf(activeFilter) : null;
  const hovered = hover ? cells.items[hover.i] : null;

  const subline = [
    totals.late ? `${totals.late} late` : null,
    totals.absent ? `${totals.absent} absent` : null,
    totals.onLeave ? `${totals.onLeave} on approved leave` : null,
    totals.workFromHome ? `${totals.workFromHome} remote` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <section
      className="hive-band relative overflow-hidden rounded-[28px] text-white"
      aria-label="Today"
    >
      <div className="relative grid lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        {/* ---------------- The day ---------------- */}
        <div className="p-6 sm:p-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-sky-300/90">
            Today in the hive{dateLabel ? ` · ${dateLabel}` : ""}
          </p>

          <div className="mt-3 flex flex-wrap items-end gap-x-4 gap-y-2">
            <h2 className="font-display text-[30px] font-bold leading-[1.1] tracking-[-0.035em] sm:text-[38px]">
              {loading ? (
                "Reading the roster..."
              ) : expected ? (
                <>
                  {inNow} of {expected}{" "}
                  <span className="text-white/60">people are in</span>
                </>
              ) : (
                <span className="text-white/70">Nobody expected today</span>
              )}
            </h2>
            {!loading && rate !== null && (
              <span className="mb-1.5 rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold tabular-nums ring-1 ring-inset ring-white/15">
                {rate}% attendance
              </span>
            )}
          </div>
          <p className="mt-2 text-sm text-white/65">
            {subline || (loading ? " " : "Everyone expected is in.")}
            {cutoffTime && !loading && (
              <>
                {subline ? " · " : " "}measured against{" "}
                <span className="font-semibold text-white">{cutoffTime}</span>
              </>
            )}
          </p>

          {/* ---- The hive ---- */}
          <div className="relative mt-7" onMouseLeave={() => setHover(null)}>
            {loading ? (
              <div className="h-[84px] animate-pulse rounded-2xl bg-white/5" />
            ) : !cells.items.length ? (
              <p className="py-8 text-sm text-white/60">
                No punches recorded yet today.
              </p>
            ) : (
              <svg
                viewBox={`0 0 ${vbW.toFixed(1)} ${vbH.toFixed(1)}`}
                className="block h-auto"
                style={{ width: `min(100%, ${Math.round(cells.cols * 30)}px)` }}
                role="img"
                aria-label={ORDER.filter((g) => counts[g])
                  .map((g) => `${LABEL[g]} ${counts[g]}`)
                  .join(", ")}
              >
                {cells.items.map((c, i) => {
                  const dim = activeGroup && activeGroup !== c.group;
                  return (
                    <motion.polygon
                      key={`${c.row.employeeId}-${i}`}
                      points={hexPoints(c.cx, c.cy, R - 1.4)}
                      fill={INK[c.group]}
                      initial={reduce ? false : { opacity: 0, scale: 0.4 }}
                      animate={{ opacity: dim ? 0.16 : 1, scale: 1 }}
                      transition={{
                        duration: 0.35,
                        delay: reduce ? 0 : Math.min(i * 0.012, 0.8),
                      }}
                      style={{
                        transformOrigin: `${c.cx}px ${c.cy}px`,
                        cursor: "pointer",
                      }}
                      onMouseEnter={() =>
                        setHover({
                          i,
                          x: (c.cx / vbW) * 100,
                          y: (c.cy / vbH) * 100,
                        })
                      }
                      onClick={() => {
                        const f = filterOf[c.group];
                        onFilter(activeFilter === f ? null : f);
                      }}
                    >
                      <title>{`${c.row.name} - ${c.row.status}${c.row.checkIn ? `, ${c.row.checkIn}` : ""}`}</title>
                    </motion.polygon>
                  );
                })}
              </svg>
            )}

            {hovered && hover && (
              <div
                className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-white px-2.5 py-1.5 text-xs text-gray-900 shadow-lg"
                style={{
                  left: `min(${hover.x}%, 100%)`,
                  top: `calc(${hover.y}% - 14px)`,
                }}
              >
                <span className="font-semibold">{hovered.row.name}</span>
                <span className="text-gray-500">
                  {" "}
                  · {hovered.row.status}
                  {hovered.row.checkIn ? ` · ${hovered.row.checkIn}` : ""}
                </span>
              </div>
            )}
          </div>

          {/* ---- Legend, which is also the filter ---- */}
          <div className="mt-5 flex flex-wrap gap-1.5">
            {ORDER.filter((g) => g !== "other" || counts.other).map((g) => {
              const f = filterOf[g];
              const on = !!f && activeFilter === f;
              return (
                <button
                  key={g}
                  type="button"
                  disabled={!f}
                  onClick={() => onFilter(on ? null : f)}
                  aria-pressed={on}
                  className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[13px] transition-colors ${
                    on
                      ? "bg-white text-gray-900"
                      : "text-white/75 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <svg width="10" height="11" viewBox="-1 -1 2 2" aria-hidden>
                    <polygon points={hexPoints(0, 0, 1)} fill={INK[g]} />
                  </svg>
                  {LABEL[g]}
                  <span
                    className={`font-semibold tabular-nums ${on ? "" : "text-white"}`}
                  >
                    {loading ? "-" : counts[g]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ---------------- Needs you ---------------- */}
        <div className="border-t border-white/10 p-6 sm:p-8 lg:border-l lg:border-t-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/55">
            Needs you
          </p>
          <ul className="mt-3 divide-y divide-white/10">
            {queue.map((q) => {
              const body = (
                <>
                  <span className="relative w-14 shrink-0 font-display text-[26px] font-bold leading-none tracking-[-0.035em] tabular-nums">
                    {q.count}
                    {q.urgent && Number(q.count) > 0 && (
                      <span className="absolute -right-0.5 top-0 h-2 w-2 rounded-full bg-[#FBBF24]" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">
                      {q.label}
                    </span>
                    {q.sub && (
                      <span className="block truncate text-xs text-white/55">
                        {q.sub}
                      </span>
                    )}
                  </span>
                  {q.onClick && (
                    <ChevronRightIcon className="h-4 w-4 shrink-0 text-white/40 transition-transform group-hover:translate-x-0.5 group-hover:text-white" />
                  )}
                </>
              );
              return (
                <li key={q.key}>
                  {q.onClick ? (
                    <button
                      type="button"
                      onClick={q.onClick}
                      className="group -mx-3 flex w-[calc(100%+1.5rem)] items-center gap-3 rounded-xl px-3 py-3.5 text-left transition-colors hover:bg-white/[0.06]"
                    >
                      {body}
                    </button>
                  ) : (
                    <div className="flex items-center gap-3 py-3.5">{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
          {queueFooter && (
            <div className="mt-4 text-xs text-white/50">{queueFooter}</div>
          )}
        </div>
      </div>
    </section>
  );
};

export default TodayHive;
