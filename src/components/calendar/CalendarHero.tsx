import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  CalendarDaysIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  FireIcon,
  SparklesIcon,
  SunIcon,
  UserGroupIcon,
} from "@heroicons/react/24/outline";
import type { LeaveRow } from "../leaves/leaveParts";
import { Face } from "../dashboard/deck/primitives";
import { CountUp } from "../dashboard/deck/motionKit";
import { getUpcomingHolidays } from "../../data/holidays";
import { dayStart, shortDay } from "../leaves/studio/studioParts";
import {
  awayOn,
  daysOfMonth,
  nameOf,
  personKey,
  relativeDay,
  sameDay,
  type CalendarView,
} from "./calendarParts";

/**
 * The calendar's opening panel: the month in large type, the controls that
 * move it, and four figures about it. The title slides with the month, in the
 * direction the reader stepped.
 */

interface Props {
  cursor: Date;
  direction: number;
  onStep: (n: number) => void;
  onToday: () => void;
  view: CalendarView;
  onView: (v: CalendarView) => void;
  leaves: LeaveRow[];
  isAdmin: boolean;
}

const VIEWS: { key: CalendarView; label: string }[] = [
  { key: "month", label: "Month" },
  { key: "timeline", label: "Timeline" },
  { key: "agenda", label: "Agenda" },
];

const Tile: React.FC<{
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  ink: string;
  label: string;
  delay: number;
  children: React.ReactNode;
}> = ({ icon: Icon, ink, label, delay, children }) => {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 14, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="min-w-0 rounded-[22px] bg-white/70 p-4 ring-1 ring-inset ring-[var(--deck-edge)] backdrop-blur transition-transform duration-300 hover:-translate-y-0.5 dark:bg-white/[0.04]"
    >
      <div className="flex items-center gap-2">
        <span
          className="grid h-7 w-7 shrink-0 place-items-center rounded-full"
          style={{
            background: `color-mix(in srgb, ${ink} 14%, transparent)`,
            color: ink,
          }}
        >
          <Icon className="h-3.5 w-3.5" />
        </span>
        <span className="truncate text-[12.5px] font-semibold text-gray-600 dark:text-gray-300">
          {label}
        </span>
      </div>
      <div className="mt-3 min-w-0">{children}</div>
    </motion.div>
  );
};

const CalendarHero: React.FC<Props> = ({
  cursor,
  direction,
  onStep,
  onToday,
  view,
  onView,
  leaves,
  isAdmin,
}) => {
  const reduce = useReducedMotion();
  const today = new Date();
  const days = daysOfMonth(cursor);
  const counts = days.map((d) => awayOn(leaves, d).length);
  const booked = counts.reduce((a, b) => a + b, 0);
  const people = new Set(
    leaves
      .filter((l) => days.some((d) => awayOn([l], d).length))
      .map(personKey),
  ).size;
  const peak = Math.max(0, ...counts);
  const peakDay = peak ? days[counts.indexOf(peak)] : null;

  const awayToday = awayOn(leaves, today);
  const holiday = getUpcomingHolidays(today, 1)[0];
  const next = leaves
    .filter((l) => dayStart(l.startDate) >= dayStart())
    .sort((a, b) => dayStart(a.startDate) - dayStart(b.startDate))[0];
  const year = today.getFullYear();
  const takenThisYear = leaves
    .filter(
      (l) =>
        l.status === "approved" && new Date(l.startDate).getFullYear() === year,
    )
    .reduce((a, l) => a + (l.totalDays || 0), 0);

  const monthName = cursor.toLocaleDateString(undefined, { month: "long" });
  const isThisMonth =
    cursor.getMonth() === today.getMonth() &&
    cursor.getFullYear() === today.getFullYear();

  const line = isAdmin
    ? people
      ? `${people} ${people === 1 ? "person is" : "people are"} away in ${monthName}, ${booked} ${booked === 1 ? "day" : "days"} booked between them.`
      : `Nobody has booked time off in ${monthName} yet.`
    : booked
      ? `You have ${booked} ${booked === 1 ? "day" : "days"} of leave on the calendar in ${monthName}.`
      : `Nothing booked in ${monthName}. Plan ahead, and your days appear here.`;

  const btn =
    "grid h-11 w-11 place-items-center rounded-full bg-white/70 text-gray-600 ring-1 ring-inset ring-[var(--deck-edge)] backdrop-blur transition-all hover:-translate-y-0.5 hover:text-gray-900 dark:bg-white/5 dark:text-gray-300 dark:hover:text-white";

  return (
    <section className="relative isolate overflow-hidden rounded-[32px] border border-[var(--deck-edge)] bg-[var(--deck-card)] p-5 shadow-[var(--deck-shadow)] sm:p-8">
      <span aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        {[
          {
            c: "rgb(var(--brand-400) / 0.26)",
            x: "-10%",
            y: "-35%",
            s: 420,
            d: 0,
          },
          { c: "var(--tone-leave-soft)", x: "58%", y: "-45%", s: 400, d: 3 },
          {
            c: "rgb(var(--danger-300) / 0.12)",
            x: "30%",
            y: "60%",
            s: 340,
            d: 6,
          },
        ].map((b, i) => (
          <motion.span
            key={i}
            className="absolute rounded-full blur-3xl"
            style={{
              left: b.x,
              top: b.y,
              width: b.s,
              height: b.s,
              background: b.c,
            }}
            animate={
              reduce
                ? undefined
                : {
                    x: [0, 28, -18, 0],
                    y: [0, 18, -12, 0],
                    scale: [1, 1.08, 0.95, 1],
                  }
            }
            transition={{
              duration: 18,
              repeat: Infinity,
              delay: b.d,
              ease: "easeInOut",
            }}
          />
        ))}
      </span>

      <div className="flex flex-col gap-8 xl:flex-row xl:items-center xl:justify-between">
        <div className="min-w-0">
          <motion.p
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex h-7 items-center gap-2 rounded-full bg-white/70 px-3 text-[12px] font-semibold text-gray-600 ring-1 ring-inset ring-[var(--deck-edge)] backdrop-blur dark:bg-white/5 dark:text-gray-300"
          >
            <CalendarDaysIcon className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" />
            {isAdmin ? "Team calendar" : "Your calendar"}
          </motion.p>

          <div className="relative mt-4 h-[44px] overflow-hidden sm:h-[56px]">
            <AnimatePresence
              initial={false}
              custom={direction}
              mode="popLayout"
            >
              <motion.h1
                key={`${cursor.getFullYear()}-${cursor.getMonth()}`}
                custom={direction}
                initial={
                  reduce
                    ? false
                    : {
                        y: direction >= 0 ? 48 : -48,
                        opacity: 0,
                        filter: "blur(6px)",
                      }
                }
                animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
                exit={
                  reduce
                    ? undefined
                    : {
                        y: direction >= 0 ? -48 : 48,
                        opacity: 0,
                        filter: "blur(6px)",
                      }
                }
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-x-0 top-0 whitespace-nowrap font-display text-[36px] font-bold leading-[1.15] tracking-[-0.045em] text-gray-900 dark:text-white sm:text-[46px]"
              >
                {monthName}{" "}
                <span className="text-gray-400 dark:text-white/40">
                  {cursor.getFullYear()}
                </span>
              </motion.h1>
            </AnimatePresence>
          </div>

          <motion.p
            key={line}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="mt-3 max-w-[54ch] text-[15px] leading-relaxed text-gray-600 dark:text-gray-300"
          >
            {line}
          </motion.p>

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => onStep(-1)}
              className={btn}
            >
              <ChevronLeftIcon className="h-[18px] w-[18px]" />
            </button>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => onStep(1)}
              className={btn}
            >
              <ChevronRightIcon className="h-[18px] w-[18px]" />
            </button>
            <button
              type="button"
              onClick={onToday}
              disabled={isThisMonth}
              className="inline-flex h-11 items-center rounded-full bg-gray-900 px-5 text-[13.5px] font-semibold text-white transition-all hover:-translate-y-0.5 disabled:translate-y-0 disabled:opacity-40 dark:bg-white dark:text-gray-900"
            >
              Today
            </button>

            <div
              role="tablist"
              aria-label="Calendar view"
              className="relative flex h-11 items-center rounded-full bg-white/70 p-1 ring-1 ring-inset ring-[var(--deck-edge)] backdrop-blur dark:bg-white/5"
            >
              {VIEWS.map((v) => {
                const on = v.key === view;
                return (
                  <button
                    key={v.key}
                    role="tab"
                    aria-selected={on}
                    type="button"
                    onClick={() => onView(v.key)}
                    className={`relative h-9 rounded-full px-3.5 text-[13px] font-semibold transition-colors sm:px-4 ${
                      on
                        ? "text-white"
                        : "text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
                    }`}
                  >
                    {on && (
                      <motion.span
                        layoutId="cal-view-pill"
                        className="absolute inset-0 rounded-full bg-brand-600 shadow-[0_10px_24px_-12px_rgb(var(--brand-600))]"
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 34,
                        }}
                      />
                    )}
                    <span className="relative">{v.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 xl:w-[460px] xl:shrink-0">
          {isAdmin ? (
            <>
              <Tile
                icon={SunIcon}
                ink="rgb(var(--brand-600))"
                label="Away today"
                delay={0.1}
              >
                {awayToday.length ? (
                  <div className="flex items-center gap-2.5">
                    <span className="flex -space-x-2">
                      {awayToday.slice(0, 3).map((l) => (
                        <Face
                          key={l._id}
                          name={nameOf(l)}
                          size={28}
                          ring
                          single
                        />
                      ))}
                    </span>
                    <span className="font-display text-[20px] font-bold tracking-tight text-gray-900 dark:text-white">
                      <CountUp value={awayToday.length} />
                    </span>
                  </div>
                ) : (
                  <p className="font-display text-[20px] font-bold tracking-tight text-gray-900 dark:text-white">
                    Everyone in
                  </p>
                )}
              </Tile>
              <Tile
                icon={FireIcon}
                ink="rgb(var(--warning-500))"
                label="Busiest day"
                delay={0.16}
              >
                <p className="font-display text-[20px] font-bold tracking-tight text-gray-900 dark:text-white">
                  {peakDay ? shortDay(peakDay.toISOString()) : "-"}
                </p>
                <p className="mt-0.5 truncate text-[12px] text-gray-500 dark:text-gray-400">
                  {peak ? `${peak} away at once` : "No overlaps"}
                </p>
              </Tile>
              <Tile
                icon={UserGroupIcon}
                ink="var(--tone-leave)"
                label="Days booked"
                delay={0.22}
              >
                <p className="font-display text-[20px] font-bold tracking-tight text-gray-900 dark:text-white">
                  <CountUp value={booked} />
                </p>
                <p className="mt-0.5 truncate text-[12px] text-gray-500 dark:text-gray-400">
                  across {people} {people === 1 ? "person" : "people"}
                </p>
              </Tile>
            </>
          ) : (
            <>
              <Tile
                icon={SunIcon}
                ink="rgb(var(--brand-600))"
                label="Next time off"
                delay={0.1}
              >
                <p className="font-display text-[20px] font-bold tracking-tight text-gray-900 dark:text-white">
                  {next ? shortDay(next.startDate) : "Nothing booked"}
                </p>
                {next && (
                  <p className="mt-0.5 truncate text-[12px] text-gray-500 dark:text-gray-400">
                    {relativeDay(new Date(next.startDate))}
                  </p>
                )}
              </Tile>
              <Tile
                icon={CalendarDaysIcon}
                ink="var(--tone-leave)"
                label="This month"
                delay={0.16}
              >
                <p className="font-display text-[20px] font-bold tracking-tight text-gray-900 dark:text-white">
                  <CountUp value={booked} />{" "}
                  <span className="text-[13px] font-semibold text-gray-500">
                    {booked === 1 ? "day" : "days"}
                  </span>
                </p>
              </Tile>
              <Tile
                icon={UserGroupIcon}
                ink="rgb(var(--success-500))"
                label={`Taken in ${year}`}
                delay={0.22}
              >
                <p className="font-display text-[20px] font-bold tracking-tight text-gray-900 dark:text-white">
                  <CountUp value={takenThisYear} />{" "}
                  <span className="text-[13px] font-semibold text-gray-500">
                    {takenThisYear === 1 ? "day" : "days"}
                  </span>
                </p>
              </Tile>
            </>
          )}
          <Tile
            icon={SparklesIcon}
            ink="rgb(var(--danger-500))"
            label="Next holiday"
            delay={0.28}
          >
            <p className="truncate font-display text-[17px] font-bold tracking-tight text-gray-900 dark:text-white">
              {holiday ? holiday.holiday.name : "None listed"}
            </p>
            {holiday && (
              <p className="mt-0.5 truncate text-[12px] text-gray-500 dark:text-gray-400">
                {sameDay(holiday.date, today)
                  ? "Today"
                  : `${shortDay(holiday.date.toISOString())} - ${relativeDay(holiday.date).toLowerCase()}`}
              </p>
            )}
          </Tile>
        </div>
      </div>
    </section>
  );
};

export default CalendarHero;
