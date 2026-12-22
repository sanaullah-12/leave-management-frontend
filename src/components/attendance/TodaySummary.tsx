import React, { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { RosterTotals } from "./RosterTables";
import { attendanceRate, daySlices } from "./rosterTone";
import { DUR, EASE } from "../../lib/motion";

/**
 * A day's counts: the rate first, then the day as one proportional bar, then
 * the five counts as a legend under it. No tiles - the bar already groups the
 * numbers, and each count filters the list below when clicked.
 *
 * Every colour is a status token, so the five states keep the meaning they
 * have everywhere else in the product.
 */

interface Props {
  totals: RosterTotals;
  loading?: boolean;
  /** An employee reads their own day, so "Present" becomes "On time". */
  isSelfView?: boolean;
  /**
   * The status a tile is filtering on, and the way to set it. Optional: a
   * caller with no list to filter gets plain tiles.
   */
  activeStatus?: string | null;
  onStatusChange?: (status: string | null) => void;
}

const TodaySummary: React.FC<Props> = ({
  totals,
  loading = false,
  isSelfView = false,
  activeStatus = null,
  onStatusChange,
}) => {
  const reduce = useReducedMotion();
  const slices = useMemo(
    () => daySlices(totals, isSelfView),
    [totals, isSelfView]
  );

  const rate = attendanceRate(totals);
  const counted = slices.reduce((sum, slice) => sum + slice.value, 0);
  const filterable = !!onStatusChange;

  return (
    <div className="pb-5">
      {/* ---- Rate, then the day as one bar ---- */}
      <div className="flex items-end justify-between gap-4">
        <p className="flex items-baseline gap-2">
          <span className="text-[40px] font-bold leading-none tracking-[-0.04em] tabular-nums text-gray-900 dark:text-gray-100">
            {loading || rate === null ? "-" : `${rate}%`}
          </span>
          <span className="text-sm text-gray-500 dark:text-gray-400">
            attendance rate
          </span>
        </p>
        {!loading && counted > 0 && (
          <span className="text-[13px] tabular-nums text-gray-500 dark:text-gray-400">
            {counted} on the roster
          </span>
        )}
      </div>

      {/* Segments in the legend's order, so the bar and the counts under it
          are one reading. */}
      <div
        className="mt-4 flex h-3 items-stretch gap-[3px] overflow-hidden rounded-full"
        style={{ background: "var(--surface-hover)" }}
        role="img"
        aria-label={
          counted
            ? slices
                .filter((slice) => slice.value)
                .map((slice) => `${slice.label} ${slice.value}`)
                .join(", ")
            : "No attendance recorded"
        }
      >
        {counted > 0 &&
          !loading &&
          slices
            .filter((slice) => slice.value > 0)
            .map((slice) => (
              <motion.span
                key={slice.status}
                initial={reduce ? false : { scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: DUR.slow, ease: EASE.out }}
                className="origin-left transition-opacity"
                style={{
                  width: `${(slice.value / counted) * 100}%`,
                  background: slice.ink,
                  opacity: activeStatus && activeStatus !== slice.status ? 0.25 : 1,
                }}
              />
            ))}
      </div>

      {/* ---- The counts, as a legend that filters the list below ---- */}
      <div className="mt-4 flex flex-wrap gap-x-1 gap-y-1">
        {slices.map((slice) => {
          const active = activeStatus === slice.status;
          const share = counted ? Math.round((slice.value / counted) * 100) : 0;
          const body = (
            <>
              <span className="flex items-center gap-1.5 text-[13px] text-gray-500 dark:text-gray-400">
                <span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ background: slice.ink }} />
                {slice.label}
              </span>
              <span className="mt-1 flex items-baseline gap-1.5">
                <span className="text-xl font-bold leading-none tabular-nums text-gray-900 dark:text-gray-100">
                  {loading ? "-" : slice.value}
                </span>
                {!loading && counted > 0 && (
                  <span className="text-xs tabular-nums text-gray-400 dark:text-gray-500">{share}%</span>
                )}
              </span>
            </>
          );
          const cls =
            "relative flex min-w-[7.5rem] flex-col items-start rounded-lg px-3 py-2 text-left";
          if (!filterable) {
            return (
              <div key={slice.status} className={cls}>
                {body}
              </div>
            );
          }
          return (
            <button
              key={slice.status}
              type="button"
              onClick={() => onStatusChange?.(active ? null : slice.status)}
              aria-pressed={active}
              title={active ? "Show everyone" : `Show only ${slice.label.toLowerCase()}`}
              className={`${cls} transition-colors hover:bg-[var(--surface-hover)]`}
              style={active ? { background: "var(--surface-hover)" } : undefined}
            >
              {body}
              {/* The filter in use is underlined in its own colour. */}
              {active && (
                <span
                  aria-hidden
                  className="absolute inset-x-3 bottom-0 h-0.5 rounded-full"
                  style={{ background: slice.ink }}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default TodaySummary;
