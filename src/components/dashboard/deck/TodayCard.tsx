import React from "react";
import {
  ArrowRightIcon,
  ClockIcon,
  HomeModernIcon,
  CalendarDaysIcon,
  UserMinusIcon,
} from "@heroicons/react/24/outline";
import type { RosterTotals } from "../../attendance/RosterTables";
import { attendanceRate } from "../../attendance/rosterTone";
import { Card, Shimmer, TONES, type ToneKey } from "./primitives";
import { CountUp } from "./motionKit";

/**
 * Today, for an admin: how many of the people expected are in, and the four
 * groups that are not simply "in on time", each one a way into the roster.
 *
 * Expected is everyone the device was looking for: in on time, late, remote,
 * and absent without leave. Approved leave is not expected, so it is listed
 * but never counted against the rate. The rate is the attendance page's own
 * (attendanceRate), so the two screens always agree.
 */

interface Props {
  totals: RosterTotals;
  cutoffTime?: string;
  loading: boolean;
  dateLabel: string;
  onOpen: () => void;
}

const Ring: React.FC<{ percent: number | null }> = ({ percent }) => {
  const r = 40;
  const c = 2 * Math.PI * r;
  const target = Math.max(0, Math.min(100, percent ?? 0));
  // Start empty and fill on the next frame, so the ring sweeps in on arrival.
  const [p, setP] = React.useState(0);
  React.useEffect(() => {
    const raf = requestAnimationFrame(() => setP(target));
    return () => cancelAnimationFrame(raf);
  }, [target]);
  const id = React.useId().replace(/:/g, "");
  return (
    <div className="relative h-[92px] w-[92px] shrink-0">
      <svg
        viewBox="0 0 100 100"
        className="h-full w-full -rotate-90"
        aria-hidden
      >
        <defs>
          <linearGradient id={id} x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stopColor="rgb(var(--brand-500))" />
            <stop offset="100%" stopColor="rgb(var(--brand-300))" />
          </linearGradient>
        </defs>
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          className="stroke-gray-200 dark:stroke-white/[0.12]"
          strokeWidth="10"
        />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke={`url(#${id})`}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - p / 100)}
          style={{
            transition:
              "stroke-dashoffset 2s cubic-bezier(0.25,0.6,0.3,1) 0.5s",
          }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <p className="deck-figure text-[19px] text-gray-900 dark:text-white">
            {percent === null ? "-" : <CountUp value={`${percent}%`} />}
          </p>
          <p className="text-[10px] font-medium text-gray-500 dark:text-white/60">
            attendance
          </p>
        </div>
      </div>
    </div>
  );
};

const TodayCard: React.FC<Props> = ({
  totals,
  cutoffTime,
  loading,
  dateLabel,
  onOpen,
}) => {
  const inNow = totals.onTime + totals.late + totals.workFromHome;
  const expected = inNow + totals.absent;
  const rate = attendanceRate(totals);
  const reported = expected > 0 || totals.onLeave > 0;

  const rows: {
    tone: ToneKey;
    count: number;
    text: string;
    icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  }[] = [
    {
      tone: "late",
      count: totals.late,
      text: cutoffTime ? `arrived after ${cutoffTime}` : "arrived late",
      icon: ClockIcon,
    },
    {
      tone: "absent",
      count: totals.absent,
      text: "absent without leave",
      icon: UserMinusIcon,
    },
    {
      tone: "remote",
      count: totals.workFromHome,
      text: "working from home",
      icon: HomeModernIcon,
    },
    {
      tone: "leave",
      count: totals.onLeave,
      text: "on approved leave",
      icon: CalendarDaysIcon,
    },
  ];

  return (
    <Card tone="ink" className="flex flex-col" label="Today">
      {/* A faint orbit behind the ring: decoration only. */}
      <svg
        aria-hidden
        viewBox="0 0 200 200"
        className="pointer-events-none absolute -right-16 -top-16 -z-10 h-64 w-64 text-brand-600/[0.1] dark:text-white/[0.06]"
      >
        <circle
          cx="100"
          cy="100"
          r="98"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
        />
        <circle
          cx="100"
          cy="100"
          r="74"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
        />
        <circle
          cx="100"
          cy="100"
          r="50"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
        />
      </svg>

      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="deck-overline text-gray-500 dark:text-white/55">
            Today
          </p>
          <p className="mt-1 text-[13px] font-medium text-gray-600 dark:text-white/80">
            {dateLabel}
          </p>
        </div>
        {cutoffTime && (
          <span className="inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-brand-600/[0.06] dark:bg-white/10 px-3 text-[11.5px] font-semibold text-gray-700 dark:text-white/85 ring-1 ring-inset ring-brand-600/[0.12] dark:ring-white/10">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_0_3px_rgb(var(--success-400)/0.25)]" />
            Cut-off {cutoffTime}
          </span>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-4">
        <div className="min-w-0">
          {loading ? (
            <>
              <Shimmer className="h-10 w-28 !bg-gray-100 dark:!bg-white/10" />
              <Shimmer className="mt-2 h-4 w-24 !bg-gray-100 dark:!bg-white/10" />
            </>
          ) : reported ? (
            <>
              <p className="deck-figure text-[44px] text-gray-900 dark:text-white">
                <CountUp value={inNow} />
                <span className="text-[22px] text-gray-400 dark:text-white/45">
                  {" "}
                  / {expected}
                </span>
              </p>
              <p className="mt-1.5 text-[13.5px] text-gray-600 dark:text-white/70">
                {inNow === 1 ? "person is in" : "people are in"}
              </p>
            </>
          ) : (
            <>
              <p className="deck-figure text-[28px] text-gray-900 dark:text-white">
                No arrivals yet
              </p>
              <p className="mt-1.5 max-w-[24ch] text-[13px] text-gray-500 dark:text-white/65">
                Punches appear here as the device reports them.
              </p>
            </>
          )}
        </div>
        <Ring percent={loading ? null : rate} />
      </div>

      {/* Four tiles in a square keep the card short; the tile names the
          group, and the full sentence is its accessible name. */}
      <ul className="mt-4 grid grid-cols-2 gap-2">
        {rows.map((row) => {
          const Icon = row.icon;
          const count = loading ? "-" : row.count;
          return (
            <li key={row.tone} className="min-w-0">
              <button
                type="button"
                onClick={onOpen}
                title={`${count} ${row.text}`}
                aria-label={`${count} ${row.text}. Open the roster`}
                className="deck-focus flex w-full items-center gap-2 rounded-2xl bg-brand-600/[0.06] dark:bg-white/[0.05] px-2 py-2 text-left ring-1 ring-inset ring-brand-600/[0.12] dark:ring-white/[0.07] transition-colors hover:bg-brand-600/[0.1] dark:hover:bg-white/[0.1]"
              >
                <span
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-white shadow-[0_6px_14px_-6px_rgb(0_0_0/0.6)]"
                  style={{
                    background: TONES[row.tone].fill,
                    opacity: row.count ? 1 : 0.45,
                  }}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <span className="min-w-0">
                  <b className="block font-display text-[16px] font-bold leading-none tabular-nums text-gray-900 dark:text-white">
                    {count}
                  </b>
                  <span
                    className={`mt-1 block truncate text-[11.5px] ${row.count ? "text-gray-600 dark:text-white/70" : "text-gray-400 dark:text-white/45"}`}
                  >
                    {TONES[row.tone].label}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-auto pt-4">
        <button
          type="button"
          onClick={onOpen}
          className="deck-focus inline-flex h-10 items-center gap-1.5 rounded-full bg-brand-600 px-4 text-[13px] font-semibold text-white shadow-[0_10px_24px_-12px_rgb(var(--brand-700)/0.6)] dark:bg-white dark:text-brand-900 dark:shadow-[0_10px_24px_-12px_rgb(0_0_0/0.6)] transition-transform hover:-translate-y-0.5 sm:h-9"
        >
          Open today's roster
          <ArrowRightIcon className="h-3.5 w-3.5" />
        </button>
      </div>
    </Card>
  );
};

export default TodayCard;
