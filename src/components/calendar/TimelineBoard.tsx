import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CalendarDaysIcon } from "@heroicons/react/24/outline";
import type { LeaveRow } from "../leaves/leaveParts";
import { Face } from "../dashboard/deck/primitives";
import { getHoliday } from "../../data/holidays";
import {
  dayStart,
  DAY,
  typeInk,
  typeLabel,
} from "../leaves/studio/studioParts";
import {
  HOLIDAY_STRIPES,
  daysOfMonth,
  isWeekend,
  monthEnd,
  monthStart,
  nameOf,
  personKey,
  sameDay,
  soft,
} from "./calendarParts";

/**
 * The month as one row per person and one column per day, each absence a bar
 * along its row: who is away, and who overlaps whom. Names stay pinned on the
 * left while the days scroll underneath on a narrow screen.
 */

interface Props {
  cursor: Date;
  direction: number;
  leaves: LeaveRow[];
  isAdmin: boolean;
  selectedLeaveId?: string | null;
  onSelectLeave: (l: LeaveRow) => void;
  onSelectDay: (d: Date) => void;
  /** A phone: a narrower names column showing first names. */
  compact?: boolean;
}

const COL = 34;

const TimelineBoard: React.FC<Props> = ({
  cursor,
  direction,
  leaves,
  isAdmin,
  selectedLeaveId,
  onSelectLeave,
  onSelectDay,
  compact = false,
}) => {
  const reduce = useReducedMotion();
  const days = daysOfMonth(cursor);
  const a = dayStart(monthStart(cursor));
  const b = dayStart(monthEnd(cursor));
  const today = new Date();
  const todayIndex = days.findIndex((d) => sameDay(d, today));
  const NAME = compact ? 116 : 180;
  const scroller = React.useRef<HTMLDivElement>(null);

  // Open on today (or the month's start), not wherever the last month left it.
  React.useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = Math.max(0, (todayIndex - 2) * COL);
  }, [cursor, todayIndex]);

  const rows = React.useMemo(() => {
    const map = new Map<
      string,
      { name: string; items: LeaveRow[]; days: number }
    >();
    leaves
      .filter((l) => dayStart(l.startDate) <= b && dayStart(l.endDate) >= a)
      .forEach((l) => {
        const k = personKey(l);
        const row = map.get(k) || { name: nameOf(l), items: [], days: 0 };
        row.items.push(l);
        const s = Math.max(dayStart(l.startDate), a);
        const e = Math.min(dayStart(l.endDate), b);
        row.days += Math.round((e - s) / DAY) + 1;
        map.set(k, row);
      });
    return [...map.entries()].sort(
      (x, y) =>
        Math.min(...x[1].items.map((l) => dayStart(l.startDate))) -
        Math.min(...y[1].items.map((l) => dayStart(l.startDate))),
    );
  }, [leaves, a, b]);

  return (
    <section className="overflow-hidden rounded-[28px] border border-[var(--deck-edge)] bg-[var(--deck-card)] shadow-[var(--deck-shadow)]">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.div
          key={`${cursor.getFullYear()}-${cursor.getMonth()}`}
          initial={
            reduce ? false : { x: direction >= 0 ? 60 : -60, opacity: 0 }
          }
          animate={{ x: 0, opacity: 1 }}
          exit={
            reduce ? undefined : { x: direction >= 0 ? -60 : 60, opacity: 0 }
          }
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          {rows.length === 0 ? (
            <div className="grid place-items-center px-6 py-20 text-center">
              <motion.span
                initial={reduce ? false : { scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="grid h-14 w-14 place-items-center rounded-full bg-brand-600/10 text-brand-600 dark:text-brand-400"
              >
                <CalendarDaysIcon className="h-6 w-6" />
              </motion.span>
              <p className="mt-4 font-display text-[18px] font-bold text-gray-900 dark:text-white">
                A clear month
              </p>
              <p className="mt-1 text-[13.5px] text-gray-500 dark:text-gray-400">
                {isAdmin ? "Nobody is away" : "You have nothing booked"} in{" "}
                {cursor.toLocaleDateString(undefined, { month: "long" })}.
              </p>
            </div>
          ) : (
            <div
              ref={scroller}
              className="overflow-x-auto [scrollbar-width:thin]"
            >
              <div style={{ minWidth: NAME + days.length * COL }}>
                {/* Day header */}
                <div className="flex border-b border-[var(--deck-line)]">
                  <div
                    style={{ width: NAME }}
                    className="sticky left-0 z-20 flex shrink-0 items-end bg-[var(--deck-card)] px-4 pb-3 text-[11px] font-bold uppercase tracking-[0.12em] text-gray-500 dark:text-white/55"
                  >
                    {isAdmin
                      ? `${rows.length} ${rows.length === 1 ? "person" : "people"}`
                      : "You"}
                  </div>
                  <div className="flex flex-1">
                    {days.map((d, i) => {
                      const isToday = i === todayIndex;
                      const holiday = getHoliday(d);
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() => onSelectDay(d)}
                          title={holiday?.name}
                          className="deck-focus flex flex-1 flex-col items-center gap-1 py-2.5"
                          style={{ minWidth: COL }}
                        >
                          <span
                            className={`text-[10px] font-bold uppercase ${
                              isWeekend(d)
                                ? "text-gray-400 dark:text-white/35"
                                : "text-gray-500 dark:text-white/55"
                            }`}
                          >
                            {d.toLocaleDateString(undefined, {
                              weekday: "narrow",
                            })}
                          </span>
                          <span
                            className={`grid h-6 w-6 place-items-center rounded-full text-[12px] font-bold tabular-nums ${
                              isToday
                                ? "bg-brand-600 text-white"
                                : holiday
                                  ? "text-rose-600 dark:text-rose-400"
                                  : "text-gray-800 dark:text-gray-100"
                            }`}
                          >
                            {d.getDate()}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Rows */}
                <div className="relative">
                  {/* Columns behind the bars: weekends, holidays, today. */}
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-y-0 right-0 flex"
                    style={{ left: NAME }}
                  >
                    {days.map((d, i) => {
                      const holiday = getHoliday(d);
                      return (
                        <span
                          key={i}
                          className="relative flex-1 border-l border-[var(--deck-line)] first:border-l-0"
                          style={{
                            minWidth: COL,
                            background: holiday
                              ? HOLIDAY_STRIPES
                              : isWeekend(d)
                                ? "var(--deck-well)"
                                : undefined,
                          }}
                        >
                          {i === todayIndex && (
                            <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-brand-500/60" />
                          )}
                        </span>
                      );
                    })}
                  </div>

                  {rows.map(([key, row], ri) => (
                    <div
                      key={key}
                      className="relative flex h-[58px] border-b border-[var(--deck-line)] last:border-b-0"
                    >
                      <div
                        style={{ width: NAME }}
                        className="sticky left-0 z-20 flex shrink-0 items-center gap-2.5 bg-[var(--deck-card)] px-3 sm:px-4"
                      >
                        <Face name={row.name} size={compact ? 26 : 30} />
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] font-semibold text-gray-900 dark:text-white">
                            {isAdmin
                              ? compact
                                ? row.name.split(" ")[0]
                                : row.name
                              : "Your leave"}
                          </span>
                          <span className="block text-[11.5px] text-gray-500 dark:text-gray-400">
                            {row.days} {row.days === 1 ? "day" : "days"}
                          </span>
                        </span>
                      </div>
                      <div className="relative flex-1">
                        {row.items.map((l) => {
                          const s = Math.max(dayStart(l.startDate), a);
                          const e = Math.min(dayStart(l.endDate), b);
                          const col = Math.round((s - a) / DAY);
                          const span = Math.round((e - s) / DAY) + 1;
                          const ink = typeInk(l.leaveType);
                          const pending = l.status === "pending";
                          const sel = selectedLeaveId === l._id;
                          return (
                            <motion.button
                              key={l._id}
                              type="button"
                              onClick={() => onSelectLeave(l)}
                              initial={
                                reduce ? false : { scaleX: 0, opacity: 0 }
                              }
                              animate={{ scaleX: 1, opacity: 1 }}
                              whileHover={{ y: -2 }}
                              transition={{
                                delay: reduce ? 0 : 0.1 + ri * 0.05,
                                duration: 0.5,
                                ease: [0.22, 1, 0.36, 1],
                              }}
                              title={`${typeLabel(l.leaveType)} leave${pending ? " (pending)" : ""}`}
                              className={`deck-focus absolute top-1/2 z-10 flex h-8 -translate-y-1/2 items-center gap-1.5 overflow-hidden rounded-full px-2.5 text-[11.5px] font-semibold ${
                                sel
                                  ? "outline outline-2 outline-offset-2 outline-brand-500"
                                  : ""
                              }`}
                              style={{
                                left: `calc(${(col / days.length) * 100}% + 3px)`,
                                width: `calc(${(span / days.length) * 100}% - 6px)`,
                                transformOrigin: "left center",
                                background: pending ? soft(ink, 16) : ink,
                                border: pending
                                  ? `1.5px dashed ${ink}`
                                  : "none",
                                color: pending ? ink : "#fff",
                                boxShadow: `0 10px 22px -14px ${ink}`,
                              }}
                            >
                              <span className="truncate">
                                {span > 1
                                  ? typeLabel(l.leaveType)
                                  : typeLabel(l.leaveType).charAt(0)}
                              </span>
                            </motion.button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </section>
  );
};

export default TimelineBoard;
