import React from "react";
import { ChevronRightIcon, ShieldCheckIcon } from "@heroicons/react/24/outline";
import {
  Card,
  CardHead,
  EmptyNote,
  Face,
  Shimmer,
} from "../dashboard/deck/primitives";
import { BANDS, bandOf, dayLabel, duration } from "./lateParts";
import type { WatchRow } from "./Watchlist";

/**
 * The people who are late every day: two or more working days in a row, up to
 * their latest punch. The server counts the run, and the same count decides
 * what the daily notification says, so the two always agree.
 */

export interface EverydayRow extends WatchRow {
  lateStreak?: number;
  streakFrom?: string | null;
  streakTo?: string | null;
}

/** One late day is a slip; two in a row is where "every day" starts. */
const MIN_STREAK = 2;
/** A run whose last punch is older than this is history, not a habit. */
const STALE_DAYS = 7;
const FIRST = 6;

const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / 86400000);

const shortDay = (iso: string) =>
  dayLabel(iso, { month: "short", day: "numeric" });

const EverydayLate: React.FC<{
  rows: EverydayRow[];
  loading: boolean;
  /** The last day of the range on screen. */
  endDate: string;
  onOpen: (employeeId: string) => void;
}> = ({ rows, loading, endDate, onOpen }) => {
  const [all, setAll] = React.useState(false);

  const daily = rows
    .filter(
      (r) =>
        (r.lateStreak ?? 0) >= MIN_STREAK &&
        r.streakTo &&
        daysBetween(r.streakTo, endDate) <= STALE_DAYS,
    )
    .sort(
      (a, b) =>
        (b.lateStreak ?? 0) - (a.lateStreak ?? 0) ||
        b.averageLateMinutes - a.averageLateMinutes,
    );
  const visible = all ? daily : daily.slice(0, FIRST);

  return (
    <Card className="!h-auto !p-[26px]">
      <CardHead
        title="Late every day"
        caption="Late on two or more working days in a row"
        action={
          !loading && (
            <span className="text-[12.5px] font-medium text-gray-500 dark:text-gray-400">
              {daily.length} {daily.length === 1 ? "person" : "people"}
            </span>
          )
        }
      />
      <div className="mt-5">
        {loading ? (
          <div className="space-y-2.5">
            {[0, 1, 2].map((i) => (
              <Shimmer key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : daily.length === 0 ? (
          <EmptyNote
            icon={ShieldCheckIcon}
            title="Nobody is late every day"
            text="No one has been late two working days in a row."
          />
        ) : (
          <ul className="space-y-1">
            {visible.map((r) => {
              const name = r.name || `ID ${r.employeeId}`;
              const ink = BANDS[bandOf(r.averageLateMinutes)].ink;
              return (
                <li key={r.employeeId}>
                  <button
                    type="button"
                    onClick={() => onOpen(r.employeeId)}
                    className="deck-focus group flex w-full items-center gap-3 rounded-2xl px-2 py-2.5 text-left transition-colors hover:bg-[var(--deck-well)]"
                  >
                    <Face name={name} size={36} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-semibold text-gray-900 dark:text-white">
                        {name}
                      </span>
                      <span className="block truncate text-[11.5px] text-gray-500 dark:text-gray-400">
                        {shortDay(r.streakFrom!)} to {shortDay(r.streakTo!)},
                        avg {duration(r.averageLateMinutes)}
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span
                        className="block text-[19px] font-bold leading-none tabular-nums"
                        style={{ color: ink }}
                      >
                        {r.lateStreak}
                      </span>
                      <span className="mt-1 block text-[11px] text-gray-500 dark:text-gray-400">
                        days in a row
                      </span>
                    </span>
                    <ChevronRightIcon className="h-4 w-4 shrink-0 text-gray-300 transition-transform group-hover:translate-x-0.5 dark:text-gray-600" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {daily.length > FIRST && (
          <button
            type="button"
            onClick={() => setAll((v) => !v)}
            className="deck-focus mt-3 h-9 w-full rounded-full bg-[var(--deck-well)] text-[13px] font-semibold text-gray-700 hover:text-gray-900 dark:text-gray-200 dark:hover:text-white"
          >
            {all ? `Show the top ${FIRST}` : `Show all ${daily.length}`}
          </button>
        )}
      </div>
    </Card>
  );
};

export default EverydayLate;
