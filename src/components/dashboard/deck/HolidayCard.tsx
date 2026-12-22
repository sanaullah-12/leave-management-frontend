import React from "react";
import { ArrowUpRightIcon } from "@heroicons/react/24/outline";
import { useFormatters } from "../../../i18n/useFormatters";
import { Card } from "./primitives";
import { CountUp } from "./motionKit";

/**
 * The next public holiday as a countdown, and the two after it.
 *
 * Days are counted between calendar dates, not 24-hour periods, so a holiday
 * tomorrow reads "1 day" at any time of day.
 */

export interface HolidayItem {
  date: Date;
  name: string;
}

interface Props {
  holidays: HolidayItem[];
  onOpenCalendar: () => void;
}

const DAY = 24 * 60 * 60 * 1000;
const midnight = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

const HolidayCard: React.FC<Props> = ({ holidays, onOpenCalendar }) => {
  const fmt = useFormatters();
  const next = holidays[0];
  const later = holidays.slice(1, 3);

  const days = next
    ? Math.round((midnight(next.date) - midnight(new Date())) / DAY)
    : 0;

  return (
    <Card tone="accent" className="flex flex-col" label="Next day off">
      {/* Flowing lines in the corner: decoration only. */}
      <svg
        aria-hidden
        viewBox="0 0 300 200"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-2/3 w-full text-brand-600/[0.1] dark:text-white/[0.12]"
      >
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <path
            key={i}
            d={`M-10 ${150 + i * 9} C 60 ${90 + i * 14}, 140 ${210 - i * 6}, 310 ${100 + i * 12}`}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
          />
        ))}
      </svg>

      <div className="flex items-start justify-between gap-3">
        <p className="deck-overline text-gray-600 dark:text-white/70">
          Next day off
        </p>
        <button
          type="button"
          onClick={onOpenCalendar}
          aria-label="Open the company calendar"
          className="deck-focus grid h-9 w-9 place-items-center rounded-full bg-brand-600/[0.06] dark:bg-white/15 text-gray-900 dark:text-white ring-1 ring-inset ring-brand-600/[0.12] dark:ring-white/20 transition-colors hover:bg-brand-600/[0.1] dark:hover:bg-white/25"
        >
          <ArrowUpRightIcon className="h-4 w-4" />
        </button>
      </div>

      {next ? (
        <>
          <p className="mt-4 flex items-baseline gap-2">
            <span className="deck-figure text-[60px] text-gray-900 dark:text-white">
              {days === 0 ? "Today" : <CountUp value={days} />}
            </span>
            {days > 0 && (
              <span className="text-[15px] font-medium text-gray-600 dark:text-white/75">
                {days === 1 ? "day to go" : "days to go"}
              </span>
            )}
          </p>
          <p className="mt-3 font-display text-[17px] font-bold leading-snug tracking-[-0.015em] text-gray-900 dark:text-white">
            {next.name}
          </p>
          <p className="mt-1 text-[13px] text-gray-600 dark:text-white/70">
            {fmt.date(next.date, {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </p>

          {later.length > 0 && (
            <ul className="mt-auto space-y-2 pt-6">
              {later.map((h) => (
                <li
                  key={h.date.toISOString()}
                  className="flex items-center gap-3 rounded-2xl bg-brand-600/[0.06] dark:bg-white/10 px-3 py-2.5 ring-1 ring-inset ring-brand-600/[0.12] dark:ring-white/10 backdrop-blur-sm"
                >
                  <span className="w-11 shrink-0 text-center">
                    <span className="block text-[10px] font-bold uppercase tracking-[0.1em] text-gray-500 dark:text-white/60">
                      {fmt.monthShort(h.date.getMonth())}
                    </span>
                    <span className="block font-display text-[17px] font-bold leading-none text-gray-900 dark:text-white">
                      {String(h.date.getDate()).padStart(2, "0")}
                    </span>
                  </span>
                  <span className="min-w-0 truncate text-[13px] font-semibold text-gray-700 dark:text-white/90">
                    {h.name}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <p className="mt-6 text-[14px] text-gray-600 dark:text-white/80">
          No public holidays coming up.
        </p>
      )}
    </Card>
  );
};

export default HolidayCard;
