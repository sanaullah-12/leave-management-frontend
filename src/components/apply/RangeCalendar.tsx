import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeftIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import type { LeaveRow } from "../leaves/leaveParts";
import { dayStart, typeInk, typeLabel } from "../leaves/studio/studioParts";
import { getHoliday } from "../../data/holidays";
import { DECK_EASE } from "../dashboard/deck/motionKit";
import {
  isWeekend,
  leaveOn,
  monthGrid,
  quickPicks,
  soft,
  spanDays,
} from "./applyParts";

/**
 * A two-tap range picker. The first tap sets the first day, the second the
 * last; while choosing the second, the range follows the pointer. Days
 * before `earliest` (past days, and the notice period for planned types)
 * cannot be picked, public holidays are striped, and days already covered by
 * one of your own requests carry that request's colour underneath.
 */

interface Props {
  start: Date | null;
  end: Date | null;
  onChange: (start: Date | null, end: Date | null) => void;
  ink: string;
  mine: LeaveRow[];
  /** First day that may be picked. */
  earliest: Date;
  /** Shown on days that are closed only by the notice period. */
  noticeTip?: string;
}

const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const RangeCalendar: React.FC<Props> = ({
  start,
  end,
  onChange,
  ink,
  mine,
  earliest,
  noticeTip,
}) => {
  const reduce = useReducedMotion();
  const today = dayStart();
  const [cursor, setCursor] = React.useState(() => {
    const d = start || new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [dir, setDir] = React.useState(1);
  const [hover, setHover] = React.useState<Date | null>(null);

  // Follow a quick pick into another month.
  React.useEffect(() => {
    if (!start) return;
    if (
      start.getMonth() !== cursor.getMonth() ||
      start.getFullYear() !== cursor.getFullYear()
    ) {
      setDir(start > cursor ? 1 : -1);
      setCursor(new Date(start.getFullYear(), start.getMonth(), 1));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start?.getTime()]);

  const step = (n: number) => {
    setDir(n);
    setCursor((c) => new Date(c.getFullYear(), c.getMonth() + n, 1));
  };
  const canBack =
    new Date(cursor.getFullYear(), cursor.getMonth(), 1).getTime() >
    new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime();

  const pick = (d: Date) => {
    if (!start || end) return onChange(d, null);
    if (d < start) return onChange(d, null);
    onChange(start, d);
  };

  const lo = start;
  const hi = end || (start && hover && hover >= start ? hover : null);
  const inRange = (d: Date) =>
    !!lo && !!hi && dayStart(d) >= dayStart(lo) && dayStart(d) <= dayStart(hi);
  const isEdge = (d: Date) =>
    (!!lo && dayStart(d) === dayStart(lo)) ||
    (!!hi && dayStart(d) === dayStart(hi));

  const picks = quickPicks(earliest);
  const floor = dayStart(earliest);
  const cells = monthGrid(cursor);
  const title = cursor.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  return (
    <div>
      {picks.length > 0 && (
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {picks.map((p) => {
            const on =
              start &&
              end &&
              dayStart(start) === dayStart(p.start) &&
              dayStart(end) === dayStart(p.end);
            return (
              <motion.button
                key={p.label}
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => onChange(p.start, p.end)}
                className={`deck-focus inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold ring-1 ring-inset transition-colors ${
                  on
                    ? "text-white ring-transparent"
                    : "bg-[var(--deck-well)] text-gray-600 ring-[var(--deck-line)] hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
                }`}
                style={on ? { background: ink } : undefined}
              >
                {p.label}
                <span className={on ? "text-white/80" : "text-gray-400"}>
                  {spanDays(p.start, p.end)}d
                </span>
              </motion.button>
            );
          })}
        </div>
      )}

      <div className="mt-4 flex items-center justify-between">
        <div className="relative h-7 flex-1 overflow-hidden">
          <AnimatePresence initial={false} custom={dir} mode="popLayout">
            <motion.p
              key={title}
              initial={{ y: dir > 0 ? 24 : -24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: dir > 0 ? -24 : 24, opacity: 0 }}
              transition={{ duration: 0.35, ease: DECK_EASE }}
              className="absolute font-display text-[17px] font-bold text-gray-900 dark:text-white"
            >
              {title}
            </motion.p>
          </AnimatePresence>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            aria-label="Previous month"
            disabled={!canBack}
            onClick={() => step(-1)}
            className="grid h-9 w-9 place-items-center rounded-full bg-[var(--deck-well)] text-gray-600 transition-all hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-35 dark:text-gray-300"
          >
            <ChevronLeftIcon className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => step(1)}
            className="grid h-9 w-9 place-items-center rounded-full bg-[var(--deck-well)] text-gray-600 transition-all hover:-translate-y-0.5 dark:text-gray-300"
          >
            <ChevronRightIcon className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-7 text-center text-[11.5px] font-semibold text-gray-400">
        {WEEK.map((w) => (
          <span key={w} className="py-1.5">
            <span className="sm:hidden">{w.charAt(0)}</span>
            <span className="hidden sm:inline">{w}</span>
          </span>
        ))}
      </div>

      <div
        className="relative overflow-hidden"
        onMouseLeave={() => setHover(null)}
      >
        <AnimatePresence initial={false} custom={dir} mode="popLayout">
          <motion.div
            key={title}
            initial={
              reduce ? false : { x: dir > 0 ? "30%" : "-30%", opacity: 0 }
            }
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: dir > 0 ? "-30%" : "30%", opacity: 0 }}
            transition={{ duration: 0.4, ease: DECK_EASE }}
            className="grid grid-cols-7 gap-y-1.5"
          >
            {cells.map((d, i) => {
              if (!d) return <span key={`e${i}`} />;
              const past = dayStart(d) < floor;
              const notice = past && dayStart(d) >= today;
              const isToday = dayStart(d) === today;
              const hol = getHoliday(d);
              const off = hol?.type === "public";
              const booked = past ? undefined : leaveOn(mine, d);
              const range = inRange(d);
              const edge = isEdge(d);
              const col = i % 7;
              const first = lo && dayStart(d) === dayStart(lo);
              const last = hi && dayStart(d) === dayStart(hi);
              const tip = [
                notice ? noticeTip : "",
                hol?.name,
                booked
                  ? `Already requested: ${typeLabel(booked.leaveType)} (${booked.status})`
                  : "",
              ]
                .filter(Boolean)
                .join(" - ");
              return (
                <div key={d.toISOString()} className="relative h-11 sm:h-12">
                  {range && (
                    <span
                      className="absolute inset-y-1 left-0 right-0"
                      style={{
                        background: soft(ink, 16),
                        borderTopLeftRadius: first || col === 0 ? 999 : 0,
                        borderBottomLeftRadius: first || col === 0 ? 999 : 0,
                        borderTopRightRadius: last || col === 6 ? 999 : 0,
                        borderBottomRightRadius: last || col === 6 ? 999 : 0,
                      }}
                    />
                  )}
                  <button
                    type="button"
                    disabled={past}
                    title={tip || undefined}
                    aria-label={`${d.toDateString()}${tip ? `, ${tip}` : ""}`}
                    aria-pressed={!!edge}
                    onClick={() => pick(d)}
                    onMouseEnter={() => setHover(d)}
                    className={`deck-focus relative mx-auto grid h-full w-11 place-items-center rounded-full text-[13.5px] font-semibold tabular-nums transition-colors sm:w-12 ${
                      past
                        ? "cursor-not-allowed text-gray-300 dark:text-gray-600"
                        : edge
                          ? "text-white"
                          : isWeekend(d) || off
                            ? "text-gray-400 hover:bg-gray-500/10 dark:text-gray-500"
                            : "text-gray-800 hover:bg-gray-500/10 dark:text-gray-100"
                    }`}
                    style={
                      off && !edge && !past
                        ? {
                            backgroundImage:
                              "repeating-linear-gradient(135deg, rgb(var(--danger-400) / 0.18) 0 3px, transparent 3px 7px)",
                          }
                        : undefined
                    }
                  >
                    {edge && (
                      <motion.span
                        layoutId={first ? "apply-edge-start" : "apply-edge-end"}
                        className="absolute inset-0.5 rounded-full"
                        style={{
                          background: ink,
                          boxShadow: `0 8px 18px -8px ${ink}`,
                        }}
                        transition={{
                          type: "spring",
                          stiffness: 480,
                          damping: 34,
                        }}
                      />
                    )}
                    <span className="relative">{d.getDate()}</span>
                    {isToday && !edge && (
                      <span className="absolute bottom-1 h-[3px] w-3 rounded-full bg-brand-500" />
                    )}
                    {booked && (
                      <span
                        className="absolute bottom-0.5 h-[3px] w-5 rounded-full"
                        style={{
                          background: edge ? "#fff" : typeInk(booked.leaveType),
                          opacity: booked.status === "pending" ? 0.55 : 1,
                        }}
                      />
                    )}
                  </button>
                </div>
              );
            })}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-[11.5px] font-medium text-gray-500 dark:text-gray-400">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-3 w-3 rounded-full"
            style={{
              backgroundImage:
                "repeating-linear-gradient(135deg, rgb(var(--danger-400) / 0.45) 0 2px, transparent 2px 4px)",
            }}
          />
          Public holiday
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-[3px] w-4 rounded-full bg-gray-400" />
          Already requested
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-[3px] w-3 rounded-full bg-brand-500" />
          Today
        </span>
      </div>
    </div>
  );
};

export default RangeCalendar;
