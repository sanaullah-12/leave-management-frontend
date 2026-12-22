import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CalendarDaysIcon,
  SparklesIcon,
  SunIcon,
} from "@heroicons/react/24/outline";
import type { LeaveRow } from "../leaves/leaveParts";
import { Face } from "../dashboard/deck/primitives";
import { getHoliday, getHolidaysForYear } from "../../data/holidays";
import {
  dayStart,
  monthShort,
  rangeText,
  statusOf,
  typeInk,
  typeLabel,
} from "../leaves/studio/studioParts";
import { awayOn, nameOf, progressOf, relativeDay, soft } from "./calendarParts";

/**
 * Beside the calendar: the day you picked (or the request you picked), then
 * what is coming up and the month's public holidays. Below the calendar on a
 * phone, where the same panel answers a tap on a day.
 */

const Panel: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = "",
}) => (
  <section
    className={`rounded-[28px] border border-[var(--deck-edge)] bg-[var(--deck-card)] p-5 shadow-[var(--deck-shadow)] sm:p-6 ${className}`}
  >
    {children}
  </section>
);

const Overline: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-gray-500 dark:text-white/55">
    {children}
  </p>
);

const TypeChip: React.FC<{ type: string }> = ({ type }) => {
  const ink = typeInk(type);
  return (
    <span
      className="inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-[11px] font-bold"
      style={{ background: soft(ink, 14), color: ink }}
    >
      {typeLabel(type)}
    </span>
  );
};

const StatusDot: React.FC<{ status: string }> = ({ status }) => {
  const s = statusOf(status);
  return (
    <span
      className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold"
      style={{ color: s.ink }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ background: s.ink }}
      />
      {s.label}
    </span>
  );
};

/* ---------------------------------------------------------------- */

const DayCard: React.FC<{
  day: Date;
  leaves: LeaveRow[];
  isAdmin: boolean;
  onSelectLeave: (l: LeaveRow) => void;
}> = ({ day, leaves, isAdmin, onSelectLeave }) => {
  const reduce = useReducedMotion();
  const away = awayOn(leaves, day);
  const holiday = getHoliday(day);
  return (
    <Panel>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <span className="grid h-[60px] w-[60px] shrink-0 place-items-center rounded-[18px] bg-brand-600 text-white shadow-[0_14px_30px_-14px_rgb(var(--brand-600))]">
            <span className="text-center leading-none">
              <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-white/75">
                {monthShort(day.toISOString())}
              </span>
              <span className="mt-1 block font-display text-[24px] font-bold">
                {day.getDate()}
              </span>
            </span>
          </span>
          <div>
            <p className="font-display text-[18px] font-bold tracking-tight text-gray-900 dark:text-white">
              {day.toLocaleDateString(undefined, { weekday: "long" })}
            </p>
            <p className="text-[13px] text-gray-500 dark:text-gray-400">
              {relativeDay(day)}
            </p>
          </div>
        </div>
        <span className="inline-flex h-7 shrink-0 items-center rounded-full bg-[var(--deck-well)] px-3 text-[12px] font-bold text-gray-700 dark:text-gray-200">
          {isAdmin ? `${away.length} away` : away.length ? "Off" : "Working"}
        </span>
      </div>

      {holiday && (
        <div className="mt-4 flex items-center gap-2.5 rounded-2xl bg-rose-500/[0.08] px-3.5 py-3 text-[13px] font-semibold text-rose-700 ring-1 ring-inset ring-rose-500/15 dark:text-rose-300">
          <SparklesIcon className="h-4 w-4 shrink-0" />
          {holiday.name} - public holiday
        </div>
      )}

      {away.length === 0 ? (
        <div className="mt-5 flex items-center gap-3 rounded-2xl bg-[var(--deck-well)] px-4 py-4">
          <SunIcon className="h-5 w-5 shrink-0 text-amber-500" />
          <p className="text-[13.5px] text-gray-600 dark:text-gray-300">
            {isAdmin
              ? "Everyone is in on this day."
              : "You are working this day."}
          </p>
        </div>
      ) : (
        <ul className="mt-5 space-y-2">
          {away.map((l, i) => {
            const p = progressOf(l, day);
            const ink = typeInk(l.leaveType);
            return (
              <motion.li
                key={l._id}
                initial={reduce ? false : { opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05, duration: 0.35 }}
              >
                <button
                  type="button"
                  onClick={() => onSelectLeave(l)}
                  className="deck-focus group flex w-full items-center gap-3 rounded-2xl px-2.5 py-2.5 text-left transition-colors hover:bg-[var(--deck-well)]"
                >
                  <Face name={nameOf(l)} size={36} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-[13.5px] font-semibold text-gray-900 dark:text-white">
                        {isAdmin
                          ? nameOf(l)
                          : `${typeLabel(l.leaveType)} leave`}
                      </span>
                      {l.status === "pending" && <StatusDot status="pending" />}
                    </span>
                    <span className="mt-1.5 flex items-center gap-2">
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--deck-well)]">
                        <motion.span
                          className="block h-full rounded-full"
                          style={{ background: ink }}
                          initial={reduce ? false : { width: 0 }}
                          animate={{ width: `${(p.index / p.total) * 100}%` }}
                          transition={{ delay: 0.15 + i * 0.05, duration: 0.7 }}
                        />
                      </span>
                      <span className="shrink-0 text-[11px] tabular-nums text-gray-500 dark:text-gray-400">
                        {p.total > 1
                          ? `Day ${p.index} of ${p.total}`
                          : "One day"}
                      </span>
                    </span>
                  </span>
                  {isAdmin && <TypeChip type={l.leaveType} />}
                </button>
              </motion.li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
};

const LeaveCard: React.FC<{
  leave: LeaveRow;
  isAdmin: boolean;
  onBack: () => void;
  onOpen: () => void;
}> = ({ leave, isAdmin, onBack, onOpen }) => {
  const ink = typeInk(leave.leaveType);
  const s = statusOf(leave.status);
  const total =
    leave.totalDays || progressOf(leave, new Date(leave.endDate)).total;
  return (
    <Panel className="relative overflow-hidden">
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-40"
        style={{
          background: `linear-gradient(180deg, ${soft(ink, 16)}, transparent)`,
        }}
      />
      <div className="relative">
        <button
          type="button"
          onClick={onBack}
          className="deck-focus inline-flex items-center gap-1.5 rounded-full text-[12.5px] font-semibold text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
        >
          <ArrowLeftIcon className="h-3.5 w-3.5" />
          Back to the day
        </button>
        <div className="mt-4 flex items-center gap-3">
          <Face name={nameOf(leave)} size={44} ring />
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-[17px] font-bold text-gray-900 dark:text-white">
              {isAdmin ? nameOf(leave) : "Your leave"}
            </p>
            <StatusDot status={leave.status} />
          </div>
          <TypeChip type={leave.leaveType} />
        </div>
        <p className="mt-5 font-display text-[44px] font-bold leading-none tracking-[-0.04em] text-gray-900 dark:text-white">
          {total}
          <span className="ml-2 text-[15px] font-semibold tracking-normal text-gray-500 dark:text-gray-400">
            {total === 1 ? "day" : "days"} of{" "}
            {typeLabel(leave.leaveType).toLowerCase()} leave
          </span>
        </p>
        <p className="mt-2 text-[14px] font-medium text-gray-700 dark:text-gray-200">
          {rangeText(leave.startDate, leave.endDate)}
          <span className="text-gray-400">
            {" "}
            - {relativeDay(new Date(leave.startDate)).toLowerCase()}
          </span>
        </p>
        {leave.reason && (
          <div className="mt-4 rounded-2xl bg-[var(--deck-well)] px-4 py-3 text-[13.5px] leading-relaxed text-gray-700 dark:text-gray-200">
            {leave.reason}
          </div>
        )}
        <div className="mt-4 h-1 overflow-hidden rounded-full bg-[var(--deck-well)]">
          <motion.span
            className="block h-full rounded-full"
            style={{ background: s.ink }}
            initial={{ width: 0 }}
            animate={{ width: leave.status === "pending" ? "50%" : "100%" }}
            transition={{ duration: 0.8 }}
          />
        </div>
        <button
          type="button"
          onClick={onOpen}
          className="deck-focus group mt-5 inline-flex h-10 items-center gap-2 rounded-full bg-gray-900 px-4 text-[13px] font-semibold text-white transition-transform hover:-translate-y-0.5 dark:bg-white dark:text-gray-900"
        >
          {isAdmin && leave.status === "pending"
            ? "Review request"
            : "Open in leave requests"}
          <ArrowRightIcon className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>
    </Panel>
  );
};

/* ---------------------------------------------------------------- */

interface SideProps {
  day: Date;
  cursor: Date;
  leaves: LeaveRow[];
  isAdmin: boolean;
  selectedLeave: LeaveRow | null;
  onSelectLeave: (l: LeaveRow) => void;
  onClearLeave: () => void;
  onOpenRequests: (l: LeaveRow) => void;
  onJump: (d: Date) => void;
}

export const CalendarSide: React.FC<SideProps> = ({
  day,
  cursor,
  leaves,
  isAdmin,
  selectedLeave,
  onSelectLeave,
  onClearLeave,
  onOpenRequests,
  onJump,
}) => {
  const reduce = useReducedMotion();
  const upcoming = leaves
    .filter((l) => dayStart(l.endDate) >= dayStart())
    .sort((a, b) => dayStart(a.startDate) - dayStart(b.startDate))
    .slice(0, 5);
  const holidays = getHolidaysForYear(cursor.getFullYear()).filter(
    (h) => h.date.getMonth() === cursor.getMonth(),
  );

  return (
    <div className="space-y-5">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={
            selectedLeave ? `l-${selectedLeave._id}` : `d-${day.toDateString()}`
          }
          initial={reduce ? false : { opacity: 0, y: 12, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduce ? undefined : { opacity: 0, y: -8, scale: 0.98 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
          {selectedLeave ? (
            <LeaveCard
              leave={selectedLeave}
              isAdmin={isAdmin}
              onBack={onClearLeave}
              onOpen={() => onOpenRequests(selectedLeave)}
            />
          ) : (
            <DayCard
              day={day}
              leaves={leaves}
              isAdmin={isAdmin}
              onSelectLeave={onSelectLeave}
            />
          )}
        </motion.div>
      </AnimatePresence>

      <Panel>
        <div className="flex items-center justify-between">
          <Overline>Coming up</Overline>
          <CalendarDaysIcon className="h-4 w-4 text-gray-400" />
        </div>
        {upcoming.length === 0 ? (
          <p className="mt-4 text-[13.5px] text-gray-500 dark:text-gray-400">
            Nothing booked ahead.
          </p>
        ) : (
          <ul className="mt-3 space-y-1">
            {upcoming.map((l) => {
              const ink = typeInk(l.leaveType);
              return (
                <li key={l._id}>
                  <button
                    type="button"
                    onClick={() => {
                      onJump(new Date(l.startDate));
                      onSelectLeave(l);
                    }}
                    className="deck-focus flex w-full items-center gap-3 rounded-2xl px-2 py-2 text-left transition-colors hover:bg-[var(--deck-well)]"
                  >
                    <span
                      className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] text-center leading-none"
                      style={{ background: soft(ink, 14), color: ink }}
                    >
                      <span>
                        <span className="block text-[9px] font-bold uppercase tracking-[0.12em]">
                          {monthShort(l.startDate)}
                        </span>
                        <span className="mt-0.5 block font-display text-[16px] font-bold">
                          {new Date(l.startDate).getDate()}
                        </span>
                      </span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-semibold text-gray-900 dark:text-white">
                        {isAdmin
                          ? nameOf(l)
                          : `${typeLabel(l.leaveType)} leave`}
                      </span>
                      <span className="block truncate text-[12px] text-gray-500 dark:text-gray-400">
                        {rangeText(l.startDate, l.endDate)} -{" "}
                        {relativeDay(new Date(l.startDate)).toLowerCase()}
                      </span>
                    </span>
                    {l.status === "pending" && <StatusDot status="pending" />}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <Panel>
        <div className="flex items-center justify-between">
          <Overline>
            Holidays in{" "}
            {cursor.toLocaleDateString(undefined, { month: "long" })}
          </Overline>
          <SparklesIcon className="h-4 w-4 text-rose-500" />
        </div>
        {holidays.length === 0 ? (
          <p className="mt-4 text-[13.5px] text-gray-500 dark:text-gray-400">
            No public holidays this month.
          </p>
        ) : (
          <ul className="mt-3 space-y-1">
            {holidays.map((h) => (
              <li key={h.date.toISOString()}>
                <button
                  type="button"
                  onClick={() => onJump(h.date)}
                  className="deck-focus flex w-full items-center justify-between gap-3 rounded-2xl px-2 py-2.5 text-left transition-colors hover:bg-[var(--deck-well)]"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className="h-2 w-2 shrink-0 rounded-full bg-rose-500" />
                    <span className="truncate text-[13.5px] font-medium text-gray-800 dark:text-gray-100">
                      {h.holiday.name}
                    </span>
                  </span>
                  <span className="shrink-0 text-[12px] tabular-nums text-gray-500 dark:text-gray-400">
                    {h.date.toLocaleDateString(undefined, {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                    })}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
};

/* ---------------------------------------------------------------- */

export const AgendaList: React.FC<{
  cursor: Date;
  leaves: LeaveRow[];
  isAdmin: boolean;
  selectedLeaveId?: string | null;
  onSelectLeave: (l: LeaveRow) => void;
}> = ({ cursor, leaves, isAdmin, selectedLeaveId, onSelectLeave }) => {
  const reduce = useReducedMotion();
  const a = new Date(cursor.getFullYear(), cursor.getMonth(), 1).getTime();
  const b = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getTime();
  const items = leaves
    .filter((l) => dayStart(l.startDate) <= b && dayStart(l.endDate) >= a)
    .sort((x, y) => dayStart(x.startDate) - dayStart(y.startDate));

  if (!items.length) {
    return (
      <Panel className="grid place-items-center py-16 text-center">
        <span className="grid h-14 w-14 place-items-center rounded-full bg-brand-600/10 text-brand-600 dark:text-brand-400">
          <CalendarDaysIcon className="h-6 w-6" />
        </span>
        <p className="mt-4 font-display text-[18px] font-bold text-gray-900 dark:text-white">
          A clear month
        </p>
        <p className="mt-1 text-[13.5px] text-gray-500 dark:text-gray-400">
          No leave booked in{" "}
          {cursor.toLocaleDateString(undefined, { month: "long" })}.
        </p>
      </Panel>
    );
  }

  return (
    <div className="space-y-2.5">
      {items.map((l, i) => {
        const ink = typeInk(l.leaveType);
        const start = new Date(l.startDate);
        const sel = selectedLeaveId === l._id;
        return (
          <motion.button
            key={l._id}
            type="button"
            onClick={() => onSelectLeave(l)}
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              delay: Math.min(i, 10) * 0.04,
              duration: 0.4,
              ease: [0.22, 1, 0.36, 1],
            }}
            whileHover={{ y: -2 }}
            className={`deck-focus flex w-full items-stretch overflow-hidden rounded-[22px] border bg-[var(--deck-card)] text-left shadow-[var(--deck-shadow)] ${
              sel ? "border-brand-500" : "border-[var(--deck-edge)]"
            }`}
          >
            <span
              className="grid w-[76px] shrink-0 place-items-center py-4 text-center leading-none"
              style={{ background: soft(ink, 12), color: ink }}
            >
              <span>
                <span className="block text-[10px] font-bold uppercase tracking-[0.14em]">
                  {monthShort(l.startDate)}
                </span>
                <span className="mt-1 block font-display text-[26px] font-bold">
                  {start.getDate()}
                </span>
                <span className="mt-1 block text-[10.5px] font-semibold opacity-80">
                  {start.toLocaleDateString(undefined, { weekday: "short" })}
                </span>
              </span>
            </span>
            <span className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3.5">
              {isAdmin && <Face name={nameOf(l)} size={36} />}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold text-gray-900 dark:text-white">
                  {isAdmin ? nameOf(l) : `${typeLabel(l.leaveType)} leave`}
                </span>
                <span className="mt-0.5 block truncate text-[12.5px] text-gray-500 dark:text-gray-400">
                  {rangeText(l.startDate, l.endDate)} - {l.totalDays}{" "}
                  {l.totalDays === 1 ? "day" : "days"}
                </span>
              </span>
              <span className="flex shrink-0 flex-col items-end gap-1.5">
                {isAdmin && <TypeChip type={l.leaveType} />}
                <StatusDot status={l.status} />
              </span>
            </span>
          </motion.button>
        );
      })}
    </div>
  );
};
