import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { DECK_EASE } from "../dashboard/deck/motionKit";
import { hhmmMinutes, hourTick, instantMinutes } from "./wfhParts";

/**
 * A working day drawn on a clock axis.
 *
 * The planned hours are the pale band, each stretch actually worked is a
 * solid bar inside it, and the gaps between two stretches are hatched: that
 * is where the timer was paused. While the day runs, a needle marks now and
 * the last bar grows toward it.
 */

export interface TrackSegment {
  startedAt: string;
  endedAt: string | null;
}

const DayTrack: React.FC<{
  plannedStart?: string;
  plannedEnd?: string;
  segments: TrackSegment[];
  /** Local clock, ticking, while the day is live. */
  now?: number;
  live?: boolean;
  compact?: boolean;
  ink?: string;
}> = ({
  plannedStart,
  plannedEnd,
  segments,
  now = Date.now(),
  live = false,
  compact = false,
  ink = "rgb(var(--brand-600))",
}) => {
  const reduce = useReducedMotion();
  const ps = hhmmMinutes(plannedStart) ?? 9 * 60;
  const pe = hhmmMinutes(plannedEnd) ?? 17 * 60;
  const nowMin = instantMinutes(now);
  const bars = segments.map((s) => ({
    from: instantMinutes(s.startedAt),
    to: s.endedAt ? instantMinutes(s.endedAt) : nowMin,
  }));

  const first = Math.min(ps, ...bars.map((b) => b.from));
  const last = Math.max(pe, ...bars.map((b) => b.to), live ? nowMin : 0);
  const lo = Math.floor((first - 30) / 60) * 60;
  const hi = Math.ceil((last + 30) / 60) * 60;
  const pct = (m: number) => ((m - lo) / (hi - lo)) * 100;

  const hours: number[] = [];
  for (let h = lo; h <= hi; h += 60) hours.push(h);
  const step = hours.length > 12 ? 3 : hours.length > 7 ? 2 : 1;

  const height = compact ? 10 : 22;

  return (
    <div className="w-full">
      <div
        className="relative overflow-hidden rounded-full bg-[var(--deck-well)]"
        style={{ height }}
      >
        {/* The planned hours. */}
        <span
          className="absolute inset-y-0 rounded-full"
          style={{
            left: `${pct(ps)}%`,
            width: `${pct(pe) - pct(ps)}%`,
            background: `color-mix(in srgb, ${ink} 12%, transparent)`,
          }}
        />
        {/* Pauses: the space between one stretch and the next. */}
        {bars.slice(1).map((b, i) => {
          const gapFrom = bars[i].to;
          if (b.from - gapFrom < 1) return null;
          return (
            <span
              key={`gap-${i}`}
              className="wfh-hatch absolute inset-y-0"
              style={{
                left: `${pct(gapFrom)}%`,
                width: `${pct(b.from) - pct(gapFrom)}%`,
              }}
            />
          );
        })}
        {bars.map((b, i) => (
          <motion.span
            key={i}
            className="absolute inset-y-0 rounded-full"
            style={{ left: `${pct(b.from)}%`, background: ink }}
            initial={reduce ? false : { width: 0 }}
            animate={{ width: `${Math.max(0.6, pct(b.to) - pct(b.from))}%` }}
            transition={{
              duration: reduce ? 0 : 0.9,
              delay: reduce ? 0 : 0.15 + i * 0.12,
              ease: DECK_EASE,
            }}
          />
        ))}
        {live && (
          <span
            className="absolute inset-y-0 w-[2px] bg-gray-900 dark:bg-white"
            style={{ left: `${pct(nowMin)}%` }}
          />
        )}
      </div>
      {!compact && (
        <div className="relative mt-2 h-4">
          {hours
            .filter((_, i) => i % step === 0)
            .map((h) => (
              <span
                key={h}
                className="absolute -translate-x-1/2 text-[11px] font-medium tabular-nums text-gray-400 dark:text-gray-500"
                style={{ left: `${pct(h)}%` }}
              >
                {hourTick(h)}
              </span>
            ))}
        </div>
      )}
    </div>
  );
};

export default DayTrack;
