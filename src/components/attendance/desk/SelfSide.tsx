import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CalendarDaysIcon, ScaleIcon } from "@heroicons/react/24/outline";
import {
  Card,
  CardHead,
  EmptyNote,
  HeadLink,
} from "../../dashboard/deck/primitives";
import { DECK_EASE, useSeen } from "../../dashboard/deck/motionKit";
import type { DayRow } from "../DayTable";
import { toneOf } from "../rosterTone";
import { minutesOf } from "./deskParts";

/**
 * The employee's side column: the last two weeks as a row of columns, each as
 * tall as how early that day began, and the rule their record is measured by.
 */

/* ------------------------------------------------------------------ */
/* Last 14 days                                                        */
/* ------------------------------------------------------------------ */

export const RecentDays: React.FC<{
  rows: DayRow[];
  loading?: boolean;
  onSelect: (row: DayRow) => void;
  onViewAll?: () => void;
}> = ({ rows, loading, onSelect, onViewAll }) => {
  const reduce = useReducedMotion();
  const ref = React.useRef<HTMLDivElement>(null);
  const seen = useSeen(ref);
  const [hover, setHover] = React.useState<string | null>(null);
  const days = rows.slice(0, 14).reverse();

  const worked = days.filter(
    (d) => d.status === "On time" || d.status === "Late",
  );
  const onTime = days.filter((d) => d.status === "On time").length;
  const streak = (() => {
    let n = 0;
    for (const d of rows) {
      if (d.status === "On time") n += 1;
      else if (d.status === "Weekend" || d.status === "On leave") continue;
      else break;
    }
    return n;
  })();

  /* Height: a punch at 7:00 is a full column, at 11:00 a short one. */
  const heightOf = (d: DayRow) => {
    if (d.status === "Weekend") return 10;
    if (d.status === "Absent") return 18;
    if (d.status === "On leave" || d.status === "Work from home") return 55;
    const m = minutesOf(d.arrival);
    if (m === null) return 60;
    return Math.max(28, Math.min(100, 100 - ((m - 420) / 240) * 70));
  };

  const active = days.find((d) => d.date === hover);

  return (
    <Card className="!h-auto" label="Last two weeks">
      <CardHead
        title="Last 14 days"
        caption={
          worked.length
            ? `${onTime} of ${worked.length} days in the office were on time`
            : "Your recent days, at a glance"
        }
        action={
          onViewAll ? <HeadLink onClick={onViewAll}>All</HeadLink> : undefined
        }
      />

      {loading && !days.length ? (
        <div className="mt-5 flex h-[120px] items-end gap-1.5">
          {Array.from({ length: 14 }, (_, i) => (
            <span
              key={i}
              aria-hidden
              className="deck-shimmer block flex-1 rounded-full bg-[var(--deck-bone)]"
              style={{ height: `${40 + ((i * 37) % 50)}%` }}
            />
          ))}
        </div>
      ) : !days.length ? (
        <div className="mt-5">
          <EmptyNote
            icon={CalendarDaysIcon}
            title="Nothing loaded yet"
            text="Fetch your attendance in the range report below and your days fill in here."
          />
        </div>
      ) : (
        <div ref={ref} className="mt-5">
          <div className="flex h-[120px] items-end gap-1.5">
            {days.map((d, i) => {
              const tone = toneOf(d.status);
              return (
                <button
                  key={d.date}
                  type="button"
                  onClick={() => onSelect(d)}
                  onMouseEnter={() => setHover(d.date)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(d.date)}
                  onBlur={() => setHover(null)}
                  aria-label={`${d.weekday} ${d.dateDisplay}: ${d.status}${d.arrival ? ` at ${d.arrival}` : ""}`}
                  className="deck-focus flex h-full flex-1 items-end rounded-full"
                >
                  <motion.span
                    className="block w-full origin-bottom rounded-full"
                    style={{
                      height: `${heightOf(d)}%`,
                      background:
                        d.status === "Weekend"
                          ? "var(--deck-well)"
                          : `linear-gradient(to top, ${tone.ink}, color-mix(in srgb, ${tone.ink} 55%, white))`,
                      opacity: hover && hover !== d.date ? 0.4 : 1,
                      transition: "opacity .25s",
                    }}
                    initial={reduce ? false : { scaleY: 0 }}
                    animate={seen ? { scaleY: 1 } : undefined}
                    transition={{
                      delay: 0.1 + i * 0.04,
                      duration: 0.6,
                      ease: DECK_EASE,
                    }}
                  />
                </button>
              );
            })}
          </div>
          <div className="mt-2 flex gap-1.5">
            {days.map((d) => (
              <span
                key={d.date}
                className={`flex-1 text-center text-[10px] font-semibold ${
                  hover === d.date
                    ? "text-gray-900 dark:text-white"
                    : "text-gray-400"
                }`}
              >
                {d.weekday.charAt(0)}
              </span>
            ))}
          </div>

          <div className="mt-4 h-[52px]">
            <AnimatePresence mode="wait" initial={false}>
              {active ? (
                <motion.div
                  key={active.date}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className="flex items-center justify-between rounded-2xl bg-[var(--deck-well)] px-3.5 py-2.5"
                >
                  <span>
                    <span className="block text-[12.5px] font-bold text-gray-900 dark:text-white">
                      {active.weekday}, {active.dateDisplay}
                    </span>
                    <span className="block text-[11.5px] text-gray-500 dark:text-gray-400">
                      {active.arrival ? `In at ${active.arrival}` : "No punch"}
                      {active.lateDisplay
                        ? ` - ${active.lateDisplay} late`
                        : ""}
                    </span>
                  </span>
                  <span
                    className="rounded-full px-2.5 py-1 text-[11px] font-bold"
                    style={{
                      background: toneOf(active.status).soft,
                      color: toneOf(active.status).ink,
                    }}
                  >
                    {active.status}
                  </span>
                </motion.div>
              ) : (
                <motion.div
                  key="streak"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className="flex items-center gap-3 rounded-2xl bg-brand-50/70 px-3.5 py-2.5 dark:bg-brand-400/10"
                >
                  <span className="font-display text-[22px] font-extrabold tabular-nums text-brand-700 dark:text-brand-200">
                    {streak}
                  </span>
                  <span className="text-[12px] font-medium leading-snug text-brand-800/80 dark:text-brand-100/80">
                    {streak === 1 ? "day" : "days"} on time in a row.
                    <br />
                    Hover a column for the day.
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}
    </Card>
  );
};

/* ------------------------------------------------------------------ */
/* The rule                                                            */
/* ------------------------------------------------------------------ */

export const RuleCard: React.FC<{
  value: "flexible" | "strict" | null;
  options: { key: "flexible" | "strict" | null; label: string; note: string }[];
  onChange: (next: "flexible" | "strict" | null) => void;
}> = ({ value, options, onChange }) => (
  <Card className="!h-auto" label="Arrival rule">
    <CardHead
      title="Measure me against"
      caption="Try another cutoff. Your official record does not change."
    />
    <div className="mt-4 space-y-1.5">
      {options.map((o) => {
        const on = value === o.key;
        return (
          <button
            key={o.label}
            type="button"
            onClick={() => onChange(o.key)}
            aria-pressed={on}
            className="deck-focus relative flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left"
          >
            {on && (
              <motion.span
                layoutId="att-rule-pill"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
                className="absolute inset-0 rounded-2xl bg-brand-50 ring-1 ring-inset ring-brand-200 dark:bg-brand-400/10 dark:ring-brand-400/25"
              />
            )}
            <span
              className={`relative grid h-8 w-8 shrink-0 place-items-center rounded-full transition-colors ${
                on
                  ? "bg-brand-600 text-white"
                  : "bg-[var(--deck-well)] text-gray-500 dark:text-gray-400"
              }`}
            >
              <ScaleIcon className="h-4 w-4" />
            </span>
            <span className="relative min-w-0">
              <span className="block text-[13px] font-bold text-gray-900 dark:text-white">
                {o.label}
              </span>
              <span className="block truncate text-[11.5px] text-gray-500 dark:text-gray-400">
                {o.note}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  </Card>
);
