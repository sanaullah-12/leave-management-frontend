import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { LeaveRow } from "../leaves/leaveParts";
import { getHoliday } from "../../data/holidays";
import { typeInk, typeLabel } from "../leaves/studio/studioParts";
import {
  HOLIDAY_STRIPES,
  WEEKDAYS,
  awayOn,
  isWeekend,
  monthWeeks,
  nameOf,
  sameDay,
  soft,
  weekSegments,
} from "./calendarParts";

/**
 * The month as weeks, with each absence drawn as one bar across the days it
 * covers - the shape of the month at a glance. Approved leave is solid,
 * pending leave is dashed, public holidays are striped, and busier days sit
 * on a deeper wash.
 *
 * On a phone a day is ~50px wide, too narrow for names: the bars thin to
 * coloured threads and a tap on the day lists who is away underneath.
 */

interface Props {
  cursor: Date;
  direction: number;
  leaves: LeaveRow[];
  isAdmin: boolean;
  compact: boolean;
  selectedDay: Date;
  onSelectDay: (d: Date) => void;
  selectedLeaveId?: string | null;
  onSelectLeave: (l: LeaveRow) => void;
}

const MonthBoard: React.FC<Props> = ({
  cursor,
  direction,
  leaves,
  isAdmin,
  compact,
  selectedDay,
  onSelectDay,
  selectedLeaveId,
  onSelectLeave,
}) => {
  const reduce = useReducedMotion();
  const [hoverId, setHoverId] = React.useState<string | null>(null);
  const weeks = React.useMemo(() => monthWeeks(cursor), [cursor]);
  const today = new Date();

  const peak = React.useMemo(() => {
    let max = 0;
    weeks.flat().forEach((d) => {
      max = Math.max(max, awayOn(leaves, d).length);
    });
    return max;
  }, [weeks, leaves]);

  const TOP = compact ? 36 : 40;
  const LANE = compact ? 8 : 26;
  const BAR = compact ? 5 : 22;
  const MAX_LANES = 3;

  return (
    <section className="overflow-hidden rounded-[28px] border border-[var(--deck-edge)] bg-[var(--deck-card)] shadow-[var(--deck-shadow)]">
      <div className="grid grid-cols-7 border-b border-[var(--deck-line)] px-1.5 sm:px-3">
        {WEEKDAYS.map((d, i) => (
          <div
            key={d}
            className={`py-3 text-center text-[11px] font-bold uppercase tracking-[0.12em] ${
              i >= 5
                ? "text-gray-400 dark:text-white/35"
                : "text-gray-500 dark:text-white/55"
            }`}
          >
            {compact ? d.charAt(0) : d}
          </div>
        ))}
      </div>

      <div className="relative overflow-hidden">
        <AnimatePresence initial={false} custom={direction} mode="popLayout">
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
            className="p-1.5 sm:p-3"
          >
            {weeks.map((week, wi) => {
              const { segs, lanes } = weekSegments(week, leaves);
              const shown = segs.filter((s) => s.lane < MAX_LANES);
              const height = compact
                ? 66
                : Math.max(124, TOP + Math.min(lanes, MAX_LANES) * LANE + 30);
              return (
                <div key={wi} className="relative" style={{ height }}>
                  <div className="absolute inset-0 grid grid-cols-7 gap-1 py-0.5 sm:gap-1.5">
                    {week.map((day) => {
                      const inMonth = day.getMonth() === cursor.getMonth();
                      const isToday = sameDay(day, today);
                      const selected = sameDay(day, selectedDay);
                      const holiday = getHoliday(day);
                      const count = awayOn(leaves, day).length;
                      const visible = shown.filter(
                        (s) =>
                          s.col <= week.indexOf(day) &&
                          s.col + s.span > week.indexOf(day),
                      ).length;
                      const more = count - visible;
                      const heat = peak ? count / peak : 0;
                      return (
                        <button
                          key={day.toISOString()}
                          type="button"
                          onClick={() => onSelectDay(day)}
                          aria-pressed={selected}
                          aria-label={`${day.toDateString()}${holiday ? `, ${holiday.name}` : ""}, ${count} away`}
                          className={`deck-focus group relative flex min-w-0 flex-col rounded-[14px] text-left transition-[box-shadow,background-color] duration-200 sm:rounded-[16px] ${
                            selected
                              ? "ring-2 ring-inset ring-brand-500"
                              : "hover:ring-1 hover:ring-inset hover:ring-[var(--deck-edge)]"
                          } ${inMonth ? "" : "opacity-40"}`}
                          style={{
                            background: holiday
                              ? `${HOLIDAY_STRIPES}, rgb(var(--danger-500) / 0.05)`
                              : count
                                ? `rgb(var(--brand-500) / ${0.04 + heat * 0.12})`
                                : isWeekend(day)
                                  ? "var(--deck-well)"
                                  : undefined,
                          }}
                        >
                          <span
                            className={`flex items-center gap-1.5 ${compact ? "justify-center pt-1.5" : "px-2.5 pt-2"}`}
                          >
                            <span className="relative grid h-7 w-7 shrink-0 place-items-center">
                              {isToday && !reduce && (
                                <span className="absolute inset-0 animate-ping rounded-full bg-brand-500/30" />
                              )}
                              <span
                                className={`relative grid h-7 w-7 place-items-center rounded-full text-[13px] font-bold tabular-nums ${
                                  isToday
                                    ? "bg-brand-600 text-white shadow-[0_8px_18px_-8px_rgb(var(--brand-600))]"
                                    : holiday
                                      ? "text-rose-600 dark:text-rose-400"
                                      : isWeekend(day)
                                        ? "text-gray-400 dark:text-white/40"
                                        : "text-gray-800 dark:text-gray-100"
                                }`}
                              >
                                {day.getDate()}
                              </span>
                            </span>
                            {!compact && holiday && (
                              <span
                                title={holiday.name}
                                className="min-w-0 truncate text-[11px] font-semibold text-rose-600 dark:text-rose-400"
                              >
                                {holiday.name}
                              </span>
                            )}
                          </span>
                          {more > 0 && (
                            <span
                              className={`absolute font-bold text-gray-500 dark:text-white/60 ${
                                compact
                                  ? "bottom-1 right-1 text-[9px]"
                                  : "bottom-2 left-2.5 text-[11px]"
                              }`}
                            >
                              +{more}
                              {compact ? "" : " more"}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {shown.map((s) => {
                    const ink = typeInk(s.leave.leaveType);
                    const pending = s.leave.status === "pending";
                    const hot =
                      hoverId === s.leave._id ||
                      selectedLeaveId === s.leave._id;
                    const radius = compact ? 999 : 10;
                    const style: React.CSSProperties = {
                      top: TOP + s.lane * LANE,
                      height: BAR,
                      left: `calc(${(s.col / 7) * 100}% + ${compact ? 5 : 8}px)`,
                      width: `calc(${(s.span / 7) * 100}% - ${compact ? 10 : 16}px)`,
                      background: pending ? soft(ink, 16) : ink,
                      border: pending ? `1.5px dashed ${ink}` : "none",
                      color: pending ? ink : "#fff",
                      borderTopLeftRadius: s.head ? radius : 2,
                      borderBottomLeftRadius: s.head ? radius : 2,
                      borderTopRightRadius: s.tail ? radius : 2,
                      borderBottomRightRadius: s.tail ? radius : 2,
                      transformOrigin: "left center",
                      boxShadow: hot ? `0 10px 22px -10px ${ink}` : undefined,
                    };
                    const anim = {
                      initial: reduce ? false : { scaleX: 0, opacity: 0 },
                      animate: {
                        scaleX: 1,
                        opacity: 1,
                        y: hot && !compact ? -1 : 0,
                      },
                      transition: {
                        delay: reduce ? 0 : 0.12 + wi * 0.05 + s.lane * 0.04,
                        duration: 0.5,
                        ease: [0.22, 1, 0.36, 1] as const,
                      },
                    };
                    if (compact) {
                      return (
                        <motion.span
                          key={`${s.leave._id}-${wi}`}
                          aria-hidden
                          {...anim}
                          className="pointer-events-none absolute"
                          style={{
                            ...style,
                            border: pending ? `1px dashed ${ink}` : "none",
                          }}
                        />
                      );
                    }
                    const label = isAdmin
                      ? nameOf(s.leave)
                      : `${typeLabel(s.leave.leaveType)} leave`;
                    return (
                      <motion.button
                        key={`${s.leave._id}-${wi}`}
                        type="button"
                        {...anim}
                        onMouseEnter={() => setHoverId(s.leave._id)}
                        onMouseLeave={() => setHoverId(null)}
                        onFocus={() => setHoverId(s.leave._id)}
                        onBlur={() => setHoverId(null)}
                        onClick={() => onSelectLeave(s.leave)}
                        title={`${label} - ${typeLabel(s.leave.leaveType)}${pending ? " (pending)" : ""}`}
                        className={`deck-focus absolute z-10 flex items-center gap-1.5 overflow-hidden px-2 text-left text-[11.5px] font-semibold transition-[filter] duration-200 ${
                          hot ? "brightness-110" : ""
                        } ${selectedLeaveId === s.leave._id ? "outline outline-2 outline-offset-2 outline-brand-500" : ""}`}
                        style={style}
                      >
                        {s.head && (
                          <span
                            className="h-1.5 w-1.5 shrink-0 rounded-full"
                            style={{
                              background: pending
                                ? ink
                                : "rgb(255 255 255 / 0.85)",
                            }}
                          />
                        )}
                        <span className="truncate">{label}</span>
                      </motion.button>
                    );
                  })}
                </div>
              );
            })}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
};

export default MonthBoard;
