import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { LateEntry } from "../../hooks/useLateHours";
import { Card, CardHead, Shimmer } from "../dashboard/deck/primitives";
import { DECK_EASE, useSeen } from "../dashboard/deck/motionKit";
import {
  BANDS,
  bandOf,
  dayLabel,
  dayOf,
  duration,
  type Incident,
} from "./lateParts";
import { MorningsSkeleton } from "../skeletons/rows";

/* ------------------------------------------------------------------ */
/*  Weekday hotspots                                                   */
/* ------------------------------------------------------------------ */

const WEEKDAYS = [
  { day: 1, short: "Mon", long: "Mondays" },
  { day: 2, short: "Tue", long: "Tuesdays" },
  { day: 3, short: "Wed", long: "Wednesdays" },
  { day: 4, short: "Thu", long: "Thursdays" },
  { day: 5, short: "Fri", long: "Fridays" },
];

/**
 * Late arrivals by weekday. The worst day is named in a sentence above the
 * columns, because "which morning slips" is the question this card answers.
 */
export const WeekdayHotspots: React.FC<{
  incidents: Incident[];
  loading: boolean;
  /** Said under the title when the incidents are not the whole range. */
  scope?: string;
}> = ({ incidents, loading, scope }) => {
  const ref = React.useRef<HTMLDivElement>(null);
  const seen = useSeen(ref);
  const reduce = useReducedMotion();

  const stats = WEEKDAYS.map((w) => {
    const list = incidents.filter((i) => dayOf(i.date).getDay() === w.day);
    const total = list.reduce((n, i) => n + i.lateMinutes, 0);
    return {
      ...w,
      count: list.length,
      avg: list.length ? Math.round(total / list.length) : 0,
    };
  });
  const max = Math.max(1, ...stats.map((s) => s.count));
  const worst = stats.reduce((a, b) => (b.count > a.count ? b : a), stats[0]);
  const share = incidents.length ? worst.count / incidents.length : 0;

  return (
    <Card className="!h-auto !p-[26px]">
      <CardHead
        title="Which mornings slip"
        caption={
          incidents.length
            ? `${worst.long} carry ${Math.round(share * 100)}% of late arrivals${scope ? `, ${scope}` : ""}`
            : "No late arrivals to place yet"
        }
      />
      <div ref={ref} className="mt-6 grid h-40 grid-cols-5 items-end gap-3">
        {stats.map((s, i) => {
          const isWorst = incidents.length > 0 && s === worst;
          const ink = s.count ? BANDS[bandOf(s.avg)].ink : "var(--deck-line)";
          return (
            <div
              key={s.day}
              className="flex h-full flex-col items-center justify-end gap-2"
            >
              {loading ? (
                <Shimmer className="h-1/2 w-full" />
              ) : (
                <>
                  <span
                    className={`text-[12px] font-bold tabular-nums ${
                      isWorst ? "" : "text-gray-500 dark:text-gray-400"
                    }`}
                    style={isWorst ? { color: ink } : undefined}
                  >
                    {s.count}
                  </span>
                  <motion.span
                    className={`relative w-full overflow-hidden rounded-xl ${isWorst ? "" : "opacity-70"}`}
                    style={{
                      background: s.count
                        ? `linear-gradient(180deg, ${ink}, color-mix(in srgb, ${ink} 35%, transparent))`
                        : "var(--deck-line)",
                    }}
                    initial={{ height: 6 }}
                    animate={{
                      height: seen ? `max(6px, ${(s.count / max) * 78}%)` : 6,
                    }}
                    transition={{
                      duration: reduce ? 0 : 0.9,
                      delay: reduce ? 0 : 0.15 + i * 0.08,
                      ease: DECK_EASE,
                    }}
                  >
                    {isWorst && (
                      <span
                        aria-hidden
                        className="lw-gap absolute inset-0 opacity-30"
                        style={{ ["--lw-ink" as string]: "#fff" }}
                      />
                    )}
                  </motion.span>
                </>
              )}
              <span
                className={`text-[11.5px] font-semibold ${
                  isWorst
                    ? "text-gray-900 dark:text-white"
                    : "text-gray-400 dark:text-gray-500"
                }`}
              >
                {s.short}
              </span>
            </div>
          );
        })}
      </div>
      {!loading && incidents.length > 0 && (
        <p className="mt-4 rounded-2xl bg-[var(--deck-well)] px-4 py-3 text-[12.5px] text-gray-600 dark:text-gray-300">
          On {worst.long} the average delay is{" "}
          <span
            className="font-bold"
            style={{ color: BANDS[bandOf(worst.avg)].ink }}
          >
            {duration(worst.avg)}
          </span>
          .
        </p>
      )}
    </Card>
  );
};

/* ------------------------------------------------------------------ */
/*  One person's mornings                                              */
/* ------------------------------------------------------------------ */

/**
 * Every judged morning of one person as a tile, oldest to newest, so a run of
 * late days shows as a run. The streak counts the on-time mornings since the
 * last late one: the figure worth protecting.
 */
export const MorningStreak: React.FC<{
  entries: LateEntry[];
  loading: boolean;
}> = ({ entries, loading }) => {
  const ref = React.useRef<HTMLDivElement>(null);
  const seen = useSeen(ref);
  const reduce = useReducedMotion();
  const days = [...entries]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-40);
  let streak = 0;
  for (let k = days.length - 1; k >= 0 && !(days[k].lateMinutes > 0); k -= 1)
    streak += 1;
  const lateCount = days.filter((d) => d.lateMinutes > 0).length;

  return (
    <Card className="!h-auto !p-[26px]">
      <CardHead
        title="Mornings"
        caption={`The last ${days.length} days with a punch`}
      />
      <div ref={ref} className="mt-5">
        {loading ? (
          <MorningsSkeleton />
        ) : (
          <>
            <div className="flex items-end gap-4">
              <div>
                <p className="text-[40px] font-bold leading-none tracking-tight tabular-nums text-gray-900 dark:text-white">
                  {streak}
                </p>
                <p className="mt-1 text-[12px] font-medium text-gray-500 dark:text-gray-400">
                  on-time {streak === 1 ? "morning" : "mornings"} in a row
                </p>
              </div>
              <p className="mb-1 ml-auto text-right text-[12px] text-gray-500 dark:text-gray-400">
                <span className="font-bold text-gray-900 dark:text-white">
                  {lateCount}
                </span>{" "}
                late of {days.length}
              </p>
            </div>
            <div className="mt-5 grid grid-cols-10 gap-1.5">
              {days.map((d, i) => {
                const late = d.lateMinutes > 0;
                const ink = late
                  ? BANDS[bandOf(d.lateMinutes)].ink
                  : "var(--success)";
                return (
                  <motion.span
                    key={d.date}
                    title={`${dayLabel(d.date, { weekday: "short", month: "short", day: "numeric" })}: ${
                      late
                        ? `+${d.lateDisplay || `${d.lateMinutes}m`}`
                        : "on time"
                    }`}
                    className="aspect-square rounded-md"
                    style={{
                      background: late
                        ? ink
                        : "color-mix(in srgb, var(--success) 22%, transparent)",
                    }}
                    initial={reduce ? false : { opacity: 0, scale: 0.3 }}
                    animate={seen ? { opacity: 1, scale: 1 } : undefined}
                    transition={{
                      delay: reduce ? 0 : 0.1 + i * 0.02,
                      type: "spring",
                      stiffness: 420,
                      damping: 22,
                    }}
                  />
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-gray-500 dark:text-gray-400">
              <span className="flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-sm"
                  style={{
                    background:
                      "color-mix(in srgb, var(--success) 22%, transparent)",
                  }}
                />
                On time
              </span>
              {(["minor", "habit", "serious"] as const).map((b) => (
                <span key={b} className="flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-sm"
                    style={{ background: BANDS[b].ink }}
                  />
                  {BANDS[b].label}
                </span>
              ))}
            </div>
          </>
        )}
      </div>
    </Card>
  );
};
