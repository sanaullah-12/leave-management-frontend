import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { DECK_EASE } from "../dashboard/deck/motionKit";
import { clockText, type Impact } from "./tcParts";

/**
 * The comparison a time change is about, on one short timeline.
 *
 * The start time splits the track into on time and late. The machine's
 * punch sits in the late part; the requested time slides back from it to
 * where it was asked to be, so the eye reads "moved from here to there"
 * and sees at once whether it lands before the start time or still after it.
 */

const RewindTrack: React.FC<{
  impact: Impact;
  /** Draw the machine time as replaced, for an approved change. */
  applied?: boolean;
  /** Draw the requested time as refused, for a rejected change. */
  refused?: boolean;
  delay?: number;
}> = ({ impact, applied = false, refused = false, delay = 0 }) => {
  const reduce = useReducedMotion();
  const { machine, requested, due } = impact;
  if (machine == null || requested == null) return null;

  const lo = Math.min(requested, due ?? requested) - 18;
  const hi = machine + 14;
  const pct = (m: number) => ((m - lo) / (hi - lo)) * 100;
  const dueAt = due != null ? pct(due) : null;
  const machineAt = pct(machine);
  const askAt = pct(requested);
  const askInk = refused
    ? "rgb(var(--gray-400))"
    : impact.clears
      ? "var(--success)"
      : "rgb(var(--warning-500))";

  const t = {
    duration: reduce ? 0 : 0.9,
    delay: reduce ? 0 : 0.2 + delay,
    ease: DECK_EASE,
  };

  return (
    <div className="relative h-[66px] select-none" aria-hidden>
      {/* Requested time, above the track. */}
      <motion.span
        className="absolute top-0 -translate-x-1/2 whitespace-nowrap text-[11.5px] font-bold tabular-nums"
        style={{ color: askInk }}
        initial={reduce ? false : { left: `${machineAt}%`, opacity: 0 }}
        animate={{ left: `${askAt}%`, opacity: 1 }}
        transition={t}
      >
        {refused ? "asked " : "to "}
        {clockText(requested)}
      </motion.span>

      <div className="absolute inset-x-0 top-[26px] h-3 overflow-hidden rounded-full bg-[var(--deck-line)]">
        {dueAt != null && (
          <>
            <span
              className="absolute inset-y-0 left-0"
              style={{
                width: `${dueAt}%`,
                background:
                  "color-mix(in srgb, var(--success) 16%, transparent)",
              }}
            />
            <span
              className="tc-hatch absolute inset-y-0 right-0"
              style={{ left: `${dueAt}%` }}
            />
          </>
        )}
        {/* The stretch the request takes back. */}
        <motion.span
          className="absolute inset-y-0"
          style={{
            background: `linear-gradient(90deg, ${askInk}, color-mix(in srgb, ${askInk} 35%, transparent))`,
            opacity: refused ? 0.45 : 0.85,
          }}
          initial={reduce ? false : { left: `${machineAt}%`, width: "0%" }}
          animate={{ left: `${askAt}%`, width: `${machineAt - askAt}%` }}
          transition={t}
        />
      </div>

      {/* The start time, a line through the track. */}
      {dueAt != null && (
        <span
          className="absolute top-[20px] h-6 w-[2px] -translate-x-1/2 rounded-full bg-gray-900 dark:bg-white"
          style={{ left: `${dueAt}%` }}
        />
      )}

      {/* The machine's punch. */}
      <span
        className="absolute top-[24px] h-4 w-4 -translate-x-1/2 rounded-full ring-[3px] ring-[color:var(--deck-card)]"
        style={{
          left: `${machineAt}%`,
          background: applied
            ? "rgb(var(--gray-400))"
            : "rgb(var(--danger-500))",
        }}
      />
      <motion.span
        className="absolute top-[24px] h-4 w-4 -translate-x-1/2 rounded-full ring-[3px] ring-[color:var(--deck-card)]"
        style={{ background: askInk }}
        initial={reduce ? false : { left: `${machineAt}%`, scale: 0.4 }}
        animate={{ left: `${askAt}%`, scale: 1 }}
        transition={t}
      />

      {/* Machine time, below the track. */}
      <span
        className={`absolute bottom-0 -translate-x-1/2 whitespace-nowrap text-[11.5px] font-semibold tabular-nums ${
          applied ? "text-gray-400 line-through" : ""
        }`}
        style={{
          left: `${machineAt}%`,
          color: applied ? undefined : "rgb(var(--danger-500))",
        }}
      >
        machine {clockText(machine)}
      </span>
    </div>
  );
};

export default RewindTrack;
