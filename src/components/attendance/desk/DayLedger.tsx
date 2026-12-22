import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowsPointingOutIcon,
  CalendarDaysIcon,
  ChevronRightIcon,
  PencilSquareIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { EmptyNote } from "../../dashboard/deck/primitives";
import { DECK_EASE } from "../../dashboard/deck/motionKit";
import type { DayRow } from "../DayTable";
import { toneOf } from "../rosterTone";
import { minutesOf } from "./deskParts";

/**
 * An employee's days as a ledger, a week to a block. Each day carries its
 * arrival as a marker on a small morning track, so a late week shows as
 * markers drifting right of the cutoff line before a single word is read.
 */

interface Props {
  rows: DayRow[];
  loading: boolean;
  cutoff?: string | null;
  statusFilter: string | null;
  onClearFilter: () => void;
  onSelect: (row: DayRow) => void;
  onRequestTimeChange?: (row: DayRow) => void;
  onViewFull?: () => void;
}

const WEEKS = 3;
const LO = 7 * 60 + 30;
const HI = 11 * 60;

const mondayOf = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - ((dt.getDay() + 6) % 7));
  return dt;
};

const Track: React.FC<{
  at: number | null;
  cutoffMin: number | null;
  ink: string;
  delay: number;
}> = ({ at, cutoffMin, ink, delay }) => {
  const reduce = useReducedMotion();
  const pct = (m: number) =>
    Math.min(100, Math.max(0, ((m - LO) / (HI - LO)) * 100));
  return (
    <span className="relative block h-6 w-full">
      <span className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-[var(--deck-well)]" />
      {cutoffMin !== null && (
        <>
          <span
            className="absolute top-1/2 h-[3px] -translate-y-1/2 rounded-r-full"
            style={{
              left: `${pct(cutoffMin)}%`,
              right: 0,
              background: "rgb(var(--warning-400) / 0.3)",
            }}
          />
          <span
            className="absolute inset-y-0 w-0.5 rounded-full bg-amber-500/70"
            style={{ left: `${pct(cutoffMin)}%` }}
          />
        </>
      )}
      {at !== null && (
        <motion.span
          className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[2.5px] border-[color:var(--deck-card)] shadow"
          style={{ background: ink }}
          initial={reduce ? false : { left: "0%", opacity: 0 }}
          animate={{ left: `${pct(at)}%`, opacity: 1 }}
          transition={{ delay, duration: 0.8, ease: DECK_EASE }}
        />
      )}
    </span>
  );
};

const DayLedger: React.FC<Props> = ({
  rows,
  loading,
  cutoff,
  statusFilter,
  onClearFilter,
  onSelect,
  onRequestTimeChange,
  onViewFull,
}) => {
  const reduce = useReducedMotion();
  const [weeks, setWeeks] = React.useState(WEEKS);
  const cutoffMin = minutesOf(cutoff);

  const filtered = statusFilter
    ? rows.filter(
        (r) =>
          r.status === statusFilter ||
          (statusFilter === "Present" &&
            (r.status === "On time" || r.status === "Late")),
      )
    : rows;

  const groups = React.useMemo(() => {
    const out: { key: string; label: string; days: DayRow[] }[] = [];
    filtered.forEach((r) => {
      const mon = mondayOf(r.date);
      const key = mon.toDateString();
      let g = out.find((x) => x.key === key);
      if (!g) {
        const sun = new Date(mon);
        sun.setDate(sun.getDate() + 6);
        const f = (d: Date) =>
          d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
        g = { key, label: `${f(mon)} - ${f(sun)}`, days: [] };
        out.push(g);
      }
      g.days.push(r);
    });
    return out;
  }, [filtered]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4 text-[11.5px] font-semibold text-gray-500 dark:text-gray-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full border-2 border-white bg-[var(--success)] shadow" />
            arrival
          </span>
          {cutoff && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-0.5 rounded bg-amber-500" />
              cutoff {cutoff}
            </span>
          )}
          <span>{filtered.length} days</span>
        </div>
        <div className="flex gap-2">
          <AnimatePresence>
            {statusFilter && (
              <motion.button
                type="button"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                onClick={onClearFilter}
                className="deck-focus inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold"
                style={{
                  background: toneOf(statusFilter).soft,
                  color: toneOf(statusFilter).ink,
                }}
              >
                {statusFilter} only
                <XMarkIcon className="h-3.5 w-3.5" />
              </motion.button>
            )}
          </AnimatePresence>
          {onViewFull && (
            <button
              type="button"
              onClick={onViewFull}
              className="deck-focus inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--deck-card)] px-3.5 text-[12.5px] font-semibold text-brand-700 ring-1 ring-inset ring-[var(--deck-edge)] dark:text-brand-300"
            >
              <ArrowsPointingOutIcon className="h-4 w-4" />
              Full record
            </button>
          )}
        </div>
      </div>

      {loading && !rows.length ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }, (_, i) => (
            <span
              key={i}
              className="deck-shimmer block h-48 rounded-[26px] bg-[var(--deck-well)]"
            />
          ))}
        </div>
      ) : !groups.length ? (
        <EmptyNote
          icon={CalendarDaysIcon}
          title={rows.length ? "No days match" : "No days loaded"}
          text={
            rows.length
              ? "Clear the filter to see every day."
              : "Fetch attendance in the range report above."
          }
        />
      ) : (
        <>
          {groups.slice(0, weeks).map((g) => {
            const worked = g.days.filter(
              (d) => d.status === "On time" || d.status === "Late",
            );
            const onTime = g.days.filter((d) => d.status === "On time").length;
            return (
              <motion.section
                key={g.key}
                initial={reduce ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.5, ease: DECK_EASE }}
                className="overflow-hidden rounded-[26px] border border-[var(--deck-edge)] bg-[var(--deck-card)] shadow-[var(--deck-shadow)]"
              >
                <header className="flex items-center justify-between gap-3 border-b border-dashed border-[var(--deck-line)] bg-[var(--deck-well)] px-5 py-3">
                  <span className="text-[13px] font-bold text-gray-900 dark:text-white">
                    Week of {g.label}
                  </span>
                  <span className="text-[12px] font-semibold text-gray-500 dark:text-gray-400">
                    {worked.length
                      ? `${onTime} of ${worked.length} on time`
                      : "No office days"}
                  </span>
                </header>
                <ul>
                  {g.days.map((d, i) => {
                    const tone = toneOf(d.status);
                    const weekend = d.status === "Weekend";
                    const at = minutesOf(d.arrival);
                    const [, , dayNum] = d.date.split("-");
                    return (
                      <li
                        key={d.date}
                        className="group border-b border-[var(--deck-line)] last:border-b-0"
                      >
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() => onSelect(d)}
                          onKeyDown={(e) =>
                            (e.key === "Enter" || e.key === " ") && onSelect(d)
                          }
                          className={`deck-focus grid cursor-pointer grid-cols-[64px_minmax(0,1fr)_minmax(140px,1.3fr)_110px_auto] items-center gap-4 px-5 transition-colors hover:bg-[var(--deck-well)] ${
                            weekend ? "py-1.5 opacity-55" : "py-3"
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <span
                              className={`grid place-items-center rounded-xl font-display font-extrabold tabular-nums ${
                                weekend
                                  ? "h-8 w-8 text-[13px]"
                                  : "h-11 w-11 text-[17px]"
                              }`}
                              style={{ background: tone.soft, color: tone.ink }}
                            >
                              {Number(dayNum)}
                            </span>
                          </span>
                          <span className="min-w-0">
                            <span className="block text-[13.5px] font-semibold text-gray-900 dark:text-white">
                              {d.weekday}
                            </span>
                            {!weekend && (
                              <span className="block text-[11.5px] text-gray-500 dark:text-gray-400">
                                {d.arrival
                                  ? `In at ${d.arrival}`
                                  : d.status === "Absent"
                                    ? "No punch"
                                    : d.status}
                              </span>
                            )}
                          </span>
                          <span className="min-w-0">
                            {!weekend && (
                              <Track
                                at={at}
                                cutoffMin={cutoffMin}
                                ink={tone.ink}
                                delay={0.1 + i * 0.05}
                              />
                            )}
                          </span>
                          <span className="flex items-center gap-2">
                            <span
                              className="inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-[11.5px] font-bold"
                              style={{ background: tone.soft, color: tone.ink }}
                            >
                              {d.status === "Work from home"
                                ? "Remote"
                                : d.status}
                            </span>
                            {d.lateDisplay && (
                              <span className="text-[11.5px] font-bold text-amber-600 dark:text-amber-400">
                                +{d.lateDisplay}
                              </span>
                            )}
                          </span>
                          <span className="flex items-center justify-end gap-1.5">
                            {d.status === "Late" &&
                              d.record &&
                              onRequestTimeChange && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onRequestTimeChange(d);
                                  }}
                                  className="deck-focus inline-flex h-8 items-center gap-1.5 rounded-full bg-amber-50 px-3 text-[12px] font-semibold text-amber-700 opacity-80 transition-opacity hover:opacity-100 group-hover:opacity-100 dark:bg-amber-400/10 dark:text-amber-300"
                                >
                                  <PencilSquareIcon className="h-3.5 w-3.5" />
                                  Ask for a fix
                                </button>
                              )}
                            {!weekend && (
                              <ChevronRightIcon className="h-4 w-4 text-gray-300 transition-transform group-hover:translate-x-0.5 group-hover:text-gray-500" />
                            )}
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </motion.section>
            );
          })}
          {groups.length > weeks && (
            <div className="text-center">
              <button
                type="button"
                onClick={() => setWeeks((w) => w + WEEKS)}
                className="deck-focus inline-flex h-10 items-center rounded-full bg-[var(--deck-card)] px-5 text-[13px] font-semibold text-brand-700 shadow-[var(--deck-shadow)] ring-1 ring-inset ring-[var(--deck-edge)] transition-transform hover:-translate-y-0.5 dark:text-brand-300"
              >
                Show earlier weeks ({groups.length - weeks} more)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default DayLedger;
