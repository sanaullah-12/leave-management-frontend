import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ChevronDownIcon,
  MagnifyingGlassIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { Card, Face } from "../../dashboard/deck/primitives";
import { DECK_EASE } from "../../dashboard/deck/motionKit";
import type { RosterDayRow } from "../RosterTables";
import { toneOf } from "../rosterTone";
import { clockLabel, minutesAt, minutesOf, useNow } from "./deskParts";

/**
 * Today as lanes: one per person, across the working hours. A bar runs from
 * the first punch to the last (or to now, still growing, for someone who has
 * not left). Remote and leave days fill the lane in their own pattern; an
 * absence leaves it empty and says so. The cutoff and "now" cut across all
 * lanes, so who crossed which line reads at a glance.
 */

interface Props {
  rows: RosterDayRow[];
  cutoff?: string | null;
  loading?: boolean;
  filter: string | null;
  onFilter: (status: string | null) => void;
  onOpen: (row: RosterDayRow) => void;
}

const SHOW = 10;

const sameStatus = (a: string, b: string) =>
  a === b ||
  (["Present", "On time"].includes(a) && ["Present", "On time"].includes(b));

const DayLanes: React.FC<Props> = ({
  rows,
  cutoff,
  loading,
  filter,
  onFilter,
  onOpen,
}) => {
  const reduce = useReducedMotion();
  const now = useNow(30000);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const [query, setQuery] = React.useState("");
  const [sort, setSort] = React.useState<"arrival" | "name">("arrival");
  const [all, setAll] = React.useState(false);
  const cutoffMin = minutesOf(cutoff);

  const lanes = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows
      .map((r) => {
        const from = minutesAt(r.checkInAt) ?? minutesOf(r.checkIn);
        const out = minutesOf(r.checkOut);
        return {
          r,
          from,
          to: out ?? (from !== null ? Math.max(nowMin, from + 10) : null),
          live: from !== null && out === null,
        };
      })
      .filter(({ r }) => !filter || sameStatus(r.status, filter))
      .filter(
        ({ r }) =>
          !q ||
          r.name.toLowerCase().includes(q) ||
          (r.department || "").toLowerCase().includes(q),
      )
      .sort((a, b) =>
        sort === "name"
          ? a.r.name.localeCompare(b.r.name)
          : (a.from ?? 9999) - (b.from ?? 9999),
      );
  }, [rows, query, sort, filter, nowMin]);

  const lo = 7 * 60;
  const hi = Math.max(20 * 60, ...lanes.map((l) => (l.to ?? 0) + 30));
  const pct = (m: number) =>
    Math.min(100, Math.max(0, ((m - lo) / (hi - lo)) * 100));
  const hours: number[] = [];
  for (let h = 7; h * 60 <= hi; h += 1) hours.push(h);
  const shown = all ? lanes : lanes.slice(0, SHOW);

  return (
    <Card className="!h-auto !p-0 overflow-hidden" label="Today, hour by hour">
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 pb-4 pt-6 sm:px-7">
        <div>
          <h2 className="deck-title text-gray-900 dark:text-white">
            Hour by hour
          </h2>
          <p className="mt-1 text-[13px] text-gray-500 dark:text-gray-400">
            Each lane is one person's day, from first punch to last
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <AnimatePresence>
            {filter && (
              <motion.button
                type="button"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                onClick={() => onFilter(null)}
                className="deck-focus inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold"
                style={{
                  background: toneOf(filter).soft,
                  color: toneOf(filter).ink,
                }}
              >
                {filter === "Present" ? "On time" : filter} only
                <XMarkIcon className="h-3.5 w-3.5" />
              </motion.button>
            )}
          </AnimatePresence>
          <label className="relative">
            <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find someone"
              className="h-9 w-48 rounded-full bg-[var(--deck-well)] pl-9 pr-3 text-[13px] text-gray-900 outline-none ring-1 ring-inset ring-transparent placeholder:text-gray-400 focus:ring-brand-400 dark:text-white"
            />
          </label>
          <div className="flex rounded-full bg-[var(--deck-well)] p-1">
            {(["arrival", "name"] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setSort(k)}
                className={`relative h-7 rounded-full px-3 text-[12px] font-semibold ${
                  sort === k ? "text-gray-900 dark:text-white" : "text-gray-500"
                }`}
              >
                {sort === k && (
                  <motion.span
                    layoutId="lanes-sort"
                    className="absolute inset-0 rounded-full bg-white shadow-sm dark:bg-white/10"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <span className="relative">
                  {k === "arrival" ? "By arrival" : "A - Z"}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* hour scale */}
      <div className="grid grid-cols-[230px_1fr_72px] border-y border-[var(--deck-line)] bg-[var(--deck-well)] px-6 py-2 sm:px-7">
        <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-gray-400">
          {lanes.length} {lanes.length === 1 ? "person" : "people"}
        </span>
        <div className="relative h-4">
          {hours.map((h) => (
            <span
              key={h}
              className="absolute -translate-x-1/2 text-[10.5px] font-semibold tabular-nums text-gray-400"
              style={{ left: `${pct(h * 60)}%` }}
            >
              {h % 2 === 1 ? `${h % 12 || 12}${h >= 12 ? "p" : "a"}` : ""}
            </span>
          ))}
        </div>
        <span className="text-right text-[10.5px] font-bold uppercase tracking-[0.12em] text-gray-400">
          Worked
        </span>
      </div>

      <div className="relative px-6 sm:px-7">
        {/* the two lines that cross every lane */}
        <div className="pointer-events-none absolute inset-y-0 left-[calc(230px+1.75rem)] right-[calc(72px+1.75rem)] hidden sm:block">
          {hours.map((h) => (
            <span
              key={h}
              className="absolute inset-y-0 border-l border-[var(--deck-line)]"
              style={{ left: `${pct(h * 60)}%`, opacity: 0.6 }}
            />
          ))}
          {cutoffMin !== null && (
            <span
              className="absolute inset-y-0 z-10 border-l-2 border-dashed border-amber-500/80"
              style={{ left: `${pct(cutoffMin)}%` }}
            />
          )}
          {nowMin > lo && nowMin < hi && (
            <span
              className="absolute inset-y-0 z-10 border-l-2 border-brand-500"
              style={{ left: `${pct(nowMin)}%` }}
            >
              <span className="absolute -left-[5px] -top-1 h-2 w-2 rounded-full bg-brand-500" />
            </span>
          )}
        </div>

        {loading ? (
          <div className="space-y-3 py-4">
            {Array.from({ length: 6 }, (_, i) => (
              <span
                key={i}
                className="deck-shimmer block h-10 rounded-2xl bg-[var(--deck-well)]"
              />
            ))}
          </div>
        ) : !lanes.length ? (
          <p className="py-14 text-center text-[13.5px] font-medium text-gray-400">
            {rows.length
              ? "Nobody matches that."
              : "Nothing recorded yet today."}
          </p>
        ) : (
          <ul className="py-2">
            <AnimatePresence initial={false}>
              {shown.map(({ r, from, to, live }, i) => {
                const tone = toneOf(r.status);
                const remote = r.status === "Work from home";
                const leave = r.status === "On leave";
                return (
                  <motion.li
                    key={r.employeeId}
                    layout={!reduce}
                    initial={reduce ? false : { opacity: 0, x: -14 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 14 }}
                    transition={{
                      delay: Math.min(i, 12) * 0.035,
                      duration: 0.4,
                      ease: DECK_EASE,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => onOpen(r)}
                      className="deck-focus group grid w-full grid-cols-[230px_1fr_72px] items-center rounded-2xl py-2 text-left transition-colors hover:bg-[var(--deck-well)]"
                    >
                      <span className="flex min-w-0 items-center gap-3 pl-1">
                        <span className="relative">
                          <Face name={r.name} size={34} />
                          <span
                            className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[color:var(--deck-card)]"
                            style={{ background: tone.ink }}
                          />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-[13.5px] font-semibold text-gray-900 dark:text-white">
                            {r.name}
                          </span>
                          <span className="block truncate text-[11.5px] text-gray-500 dark:text-gray-400">
                            {r.department || "No department"}
                          </span>
                        </span>
                      </span>

                      <span className="relative block h-8">
                        <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-[var(--deck-line)]" />
                        {remote || leave ? (
                          <motion.span
                            className="absolute inset-y-1 left-[8%] right-[30%] flex origin-left items-center justify-center rounded-full text-[11px] font-bold"
                            style={{
                              color: tone.ink,
                              background: leave
                                ? `repeating-linear-gradient(135deg, ${tone.soft} 0 6px, transparent 6px 12px)`
                                : "transparent",
                              border: `1.5px dashed ${tone.ink}`,
                            }}
                            initial={reduce ? false : { scaleX: 0 }}
                            animate={{ scaleX: 1 }}
                            transition={{
                              delay: 0.15 + i * 0.03,
                              duration: 0.7,
                              ease: DECK_EASE,
                            }}
                          >
                            {remote ? "Working remotely" : "On leave"}
                          </motion.span>
                        ) : from === null || to === null ? (
                          <span className="absolute left-[2%] top-1/2 -translate-y-1/2 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-600 dark:bg-rose-400/10 dark:text-rose-300">
                            No punch today
                          </span>
                        ) : (
                          <motion.span
                            className="absolute inset-y-1 flex origin-left items-center overflow-hidden rounded-full shadow-sm"
                            style={{
                              left: `${pct(from)}%`,
                              width: `${Math.max(pct(to) - pct(from), 1.5)}%`,
                              background: `linear-gradient(90deg, ${tone.ink}, color-mix(in srgb, ${tone.ink} 60%, white))`,
                            }}
                            initial={reduce ? false : { scaleX: 0 }}
                            animate={{ scaleX: 1 }}
                            transition={{
                              delay: 0.15 + i * 0.03,
                              duration: 0.8,
                              ease: DECK_EASE,
                            }}
                          >
                            <span className="whitespace-nowrap px-2.5 text-[11px] font-bold text-white">
                              {r.checkIn || clockLabel(from)}
                            </span>
                            {live && (
                              <span
                                aria-hidden
                                className="att-live-stripes absolute inset-y-0 right-0 w-10"
                              />
                            )}
                          </motion.span>
                        )}
                      </span>

                      <span className="pr-1 text-right">
                        <span className="block font-display text-[13px] font-bold tabular-nums text-gray-900 dark:text-white">
                          {r.workedDisplay || "-"}
                        </span>
                        {r.lateDisplay && (
                          <span className="block text-[10.5px] font-semibold text-amber-600 dark:text-amber-400">
                            +{r.lateDisplay}
                          </span>
                        )}
                      </span>
                    </button>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}
      </div>

      {lanes.length > SHOW && (
        <div className="border-t border-[var(--deck-line)] px-6 py-3 text-center sm:px-7">
          <button
            type="button"
            onClick={() => setAll((v) => !v)}
            className="deck-focus inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold text-brand-700 hover:bg-brand-50 dark:text-brand-300 dark:hover:bg-white/5"
          >
            {all ? "Show fewer" : `Show all ${lanes.length}`}
            <ChevronDownIcon
              className={`h-4 w-4 transition-transform ${all ? "rotate-180" : ""}`}
            />
          </button>
        </div>
      )}
    </Card>
  );
};

export default DayLanes;
