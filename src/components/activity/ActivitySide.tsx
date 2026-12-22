import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  CalendarDaysIcon,
  PaperAirplaneIcon,
} from "@heroicons/react/24/outline";
import type { LeaveRow } from "../leaves/leaveParts";
import { Card } from "../dashboard/deck/primitives";
import { DECK_EASE } from "../dashboard/deck/motionKit";
import {
  DAY,
  dayStart,
  rangeText,
  statusOf,
  typeInk,
  typeLabel,
} from "../leaves/studio/studioParts";
import {
  CORE,
  balanceOf,
  daysUntil,
  isOngoing,
  soft,
  type Bal,
} from "./activityParts";

/**
 * The page's side column: the next time off as a countdown, and the yearly
 * allowance as three tanks whose water level is what is left.
 */

/* -------------------------------------------------------------------------
   Up next
   ------------------------------------------------------------------------- */

export const NextUp: React.FC<{
  leave?: LeaveRow;
  onOpen: (id: string) => void;
  onApply: () => void;
}> = ({ leave, onOpen, onApply }) => {
  const reduce = useReducedMotion();

  if (!leave) {
    return (
      <Card className="!h-auto overflow-hidden">
        <p className="text-[12.5px] font-semibold text-gray-500 dark:text-gray-400">
          Up next
        </p>
        <div className="mt-4 flex items-center gap-4">
          <motion.span
            animate={
              reduce ? undefined : { rotate: [0, -8, 8, 0], y: [0, -3, 0] }
            }
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-brand-500/10 text-brand-600 dark:text-brand-400"
          >
            <PaperAirplaneIcon className="h-6 w-6 -rotate-12" />
          </motion.span>
          <div className="min-w-0">
            <p className="font-display text-[17px] font-bold text-gray-900 dark:text-white">
              Nothing planned yet
            </p>
            <p className="mt-0.5 text-[13px] text-gray-500 dark:text-gray-400">
              A break on the calendar is something to look forward to.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onApply}
          className="deck-focus mt-5 inline-flex h-9 items-center rounded-full bg-gray-900 px-4 text-[13px] font-semibold text-white transition-transform hover:-translate-y-0.5 dark:bg-white dark:text-gray-900"
        >
          Plan time off
        </button>
      </Card>
    );
  }

  const ink = typeInk(leave.leaveType);
  const st = statusOf(leave.status);
  const now = isOngoing(leave);
  const until = daysUntil(leave.startDate);
  const total = Math.max(1, leave.totalDays || 1);
  const dayIndex = now
    ? Math.min(
        total,
        Math.round((dayStart() - dayStart(leave.startDate)) / DAY) + 1,
      )
    : 0;
  const dots = Math.min(total, 14);

  return (
    <Card className="!h-auto overflow-hidden">
      <button
        type="button"
        onClick={() => onOpen(leave._id)}
        className="deck-focus block w-full rounded-2xl text-left"
      >
        <div className="flex items-center justify-between gap-3">
          <p className="text-[12.5px] font-semibold text-gray-500 dark:text-gray-400">
            {now ? "You are on leave" : "Up next"}
          </p>
          <span
            className="inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-[11.5px] font-semibold"
            style={{ background: soft(st.ink, 14), color: st.ink }}
          >
            {st.label}
          </span>
        </div>

        <div className="mt-4 flex items-center gap-5">
          <div className="relative grid h-[104px] w-[104px] shrink-0 place-items-center">
            <motion.svg
              viewBox="0 0 104 104"
              className="absolute inset-0"
              animate={reduce ? undefined : { rotate: 360 }}
              transition={{ duration: 26, repeat: Infinity, ease: "linear" }}
            >
              <circle
                cx="52"
                cy="52"
                r="49"
                fill="none"
                strokeWidth="2"
                strokeDasharray="3 7"
                strokeLinecap="round"
                style={{ stroke: soft(ink, 55) }}
              />
            </motion.svg>
            <span
              className="absolute inset-[10px] rounded-full"
              style={{ background: soft(ink, 12) }}
            />
            <div className="relative text-center">
              <span
                className="block font-display text-[34px] font-extrabold leading-none tabular-nums"
                style={{ color: ink }}
              >
                {now ? (
                  dayIndex
                ) : until === 0 ? (
                  "0"
                ) : (
                  <motion.span
                    className="inline-block"
                    initial={reduce ? false : { scale: 0.4, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{
                      delay: 0.3,
                      type: "spring",
                      stiffness: 320,
                      damping: 14,
                    }}
                  >
                    {until}
                  </motion.span>
                )}
              </span>
              <span className="mt-1 block text-[11px] font-semibold text-gray-500 dark:text-gray-400">
                {now
                  ? `day of ${total}`
                  : until === 0
                    ? "starts today"
                    : until === 1
                      ? "day to go"
                      : "days to go"}
              </span>
            </div>
          </div>

          <div className="min-w-0">
            <p className="font-display text-[19px] font-bold text-gray-900 dark:text-white">
              {typeLabel(leave.leaveType)} leave
            </p>
            <p className="mt-1 inline-flex items-center gap-1.5 text-[13px] font-medium text-gray-600 dark:text-gray-300">
              <CalendarDaysIcon className="h-4 w-4 text-gray-400" />
              {rangeText(leave.startDate, leave.endDate)}
            </p>
            <p className="mt-0.5 text-[12.5px] text-gray-500 dark:text-gray-400">
              {total} {total === 1 ? "day" : "days"}
              {leave.reason ? ` - ${leave.reason}` : ""}
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-1.5" aria-hidden>
          {Array.from({ length: dots }, (_, i) => {
            const done = now && i < dayIndex;
            return (
              <motion.span
                key={i}
                initial={reduce ? false : { scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{
                  delay: 0.5 + i * 0.05,
                  type: "spring",
                  stiffness: 400,
                  damping: 18,
                }}
                className="h-2.5 flex-1 rounded-full"
                style={{
                  minWidth: 10,
                  background: done ? ink : soft(ink, 22),
                }}
              />
            );
          })}
        </div>
      </button>
    </Card>
  );
};

/* -------------------------------------------------------------------------
   Allowance tanks
   ------------------------------------------------------------------------- */

const WAVE = "M0 10 Q 25 2 50 10 T 100 10 T 150 10 T 200 10 V 24 H 0 Z";

const Tank: React.FC<{ type: string; bal: Bal; index: number }> = ({
  type,
  bal,
  index,
}) => {
  const reduce = useReducedMotion();
  const ink = typeInk(type);
  const pct =
    bal.total > 0 ? Math.max(0, Math.min(1, bal.remaining / bal.total)) : 0;
  const low = pct <= 0.25;

  return (
    <div className="group flex min-w-0 flex-col items-center">
      <div
        className="relative h-[150px] w-full max-w-[84px] overflow-hidden rounded-[26px] ring-1 ring-inset ring-[var(--deck-edge)] transition-transform duration-300 group-hover:-translate-y-1"
        style={{ background: soft(ink, 7) }}
      >
        <motion.div
          className="absolute inset-x-0 bottom-0"
          initial={reduce ? false : { height: "0%" }}
          animate={{ height: `${pct * 100}%` }}
          transition={{
            delay: 0.3 + index * 0.15,
            duration: 1.6,
            ease: DECK_EASE,
          }}
          style={{
            background: `linear-gradient(to top, ${ink}, ${soft(ink, 70)})`,
          }}
        >
          {pct > 0 && (
            <>
              <motion.svg
                viewBox="0 0 200 24"
                preserveAspectRatio="none"
                className="absolute -top-[11px] left-0 h-3 w-[200%]"
                animate={reduce ? undefined : { x: ["0%", "-50%"] }}
                transition={{
                  duration: 3.2 + index * 0.6,
                  repeat: Infinity,
                  ease: "linear",
                }}
                style={{ fill: soft(ink, 45) }}
              >
                <path d={WAVE} />
              </motion.svg>
              <motion.svg
                viewBox="0 0 200 24"
                preserveAspectRatio="none"
                className="absolute -top-[8px] left-0 h-3 w-[200%]"
                animate={reduce ? undefined : { x: ["-50%", "0%"] }}
                transition={{
                  duration: 2.4 + index * 0.4,
                  repeat: Infinity,
                  ease: "linear",
                }}
                style={{ fill: soft(ink, 85) }}
              >
                <path d={WAVE} />
              </motion.svg>
            </>
          )}
          {!reduce &&
            [0, 1, 2].map((b) => (
              <motion.span
                key={b}
                className="absolute bottom-0 h-1.5 w-1.5 rounded-full bg-white/50"
                style={{ left: `${25 + b * 22}%` }}
                animate={{ y: [0, -90], opacity: [0, 0.9, 0] }}
                transition={{
                  duration: 3 + b,
                  repeat: Infinity,
                  delay: 1.5 + b * 1.1 + index * 0.5,
                  ease: "easeOut",
                }}
              />
            ))}
        </motion.div>
        <div className="absolute left-1/2 top-2.5 -translate-x-1/2 rounded-2xl bg-white/75 px-2.5 py-1 text-center shadow-sm backdrop-blur dark:bg-gray-900/60">
          <span className="font-display text-[22px] font-extrabold tabular-nums text-gray-900 mix-blend-normal dark:text-white">
            {bal.remaining}
          </span>
          <span className="block text-[10.5px] font-semibold text-gray-500 dark:text-gray-300">
            of {bal.total}
          </span>
        </div>
      </div>
      <p className="mt-2.5 text-[13px] font-semibold text-gray-800 dark:text-gray-100">
        {typeLabel(type)}
      </p>
      <p
        className="text-[11.5px] font-medium"
        style={{ color: low ? "rgb(var(--danger-500))" : undefined }}
      >
        <span className={low ? "" : "text-gray-500 dark:text-gray-400"}>
          {low && bal.remaining > 0
            ? "Running low"
            : bal.remaining <= 0
              ? "All used"
              : `${bal.used} used`}
        </span>
      </p>
    </div>
  );
};

export const Allowance: React.FC<{
  balance?: Record<string, Bal>;
  year: number;
}> = ({ balance, year }) => {
  const used = CORE.reduce((s, k) => s + balanceOf(balance, k).used, 0);
  const total = CORE.reduce((s, k) => s + balanceOf(balance, k).total, 0);
  return (
    <Card className="!h-auto">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-[17px] font-bold text-gray-900 dark:text-white">
          Allowance
        </h2>
        <span className="text-[12px] font-medium text-gray-500 dark:text-gray-400">
          {year} - {used} of {total} used
        </span>
      </div>
      <div className="mt-5 grid grid-cols-3 gap-3">
        {CORE.map((k, i) => (
          <Tank key={k} type={k} bal={balanceOf(balance, k)} index={i} />
        ))}
      </div>
    </Card>
  );
};
