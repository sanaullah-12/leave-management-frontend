import React from "react";
import {
  ArrowRightIcon,
  HeartIcon,
  SparklesIcon,
  SunIcon,
} from "@heroicons/react/24/outline";
import { Card, Shimmer } from "./primitives";
import { CountUp } from "./motionKit";

/**
 * Your balance, for an employee: the days left of the whole allowance, and
 * each quota beside it as a bar of what is left.
 *
 * Remaining is what an employee plans against, so it is the big number and
 * the bars fill with what is left rather than with what is gone.
 */

export interface BalanceLine {
  key: "annual" | "sick" | "casual";
  label: string;
  total: number;
  used: number;
  remaining: number;
}

interface Props {
  lines: BalanceLine[];
  loading: boolean;
  onRequest: () => void;
  onOpen: () => void;
}

const ICONS = { annual: SunIcon, sick: HeartIcon, casual: SparklesIcon };
const BAR = {
  annual:
    "linear-gradient(90deg, rgb(var(--brand-500)), rgb(var(--brand-300)))",
  sick: "linear-gradient(90deg, rgb(var(--danger-400)), rgb(var(--danger-300)))",
  casual:
    "linear-gradient(90deg, rgb(var(--warning-400)), rgb(var(--warning-300)))",
};

const BalanceCard: React.FC<Props> = ({
  lines,
  loading,
  onRequest,
  onOpen,
}) => {
  const total = lines.reduce((a, l) => a + l.total, 0);
  const left = lines.reduce((a, l) => a + Math.max(0, l.remaining), 0);
  const pct = total ? Math.round((left / total) * 100) : 0;

  return (
    <Card tone="ink" className="flex flex-col" label="Your balance">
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
            Your balance
          </p>
          <p className="mt-1 text-[13px] font-medium text-gray-600 dark:text-white/80">
            This leave year
          </p>
        </div>
        <button
          type="button"
          onClick={onOpen}
          aria-label="Open my leave activity"
          className="deck-focus grid h-9 w-9 place-items-center rounded-full bg-brand-600/[0.06] dark:bg-white/10 text-gray-900 dark:text-white ring-1 ring-inset ring-brand-600/[0.12] dark:ring-white/15 transition-colors hover:bg-brand-600/[0.1] dark:hover:bg-white/20"
        >
          <ArrowRightIcon className="h-4 w-4 -rotate-45" />
        </button>
      </div>

      <div className="mt-4">
        {loading ? (
          <>
            <Shimmer className="h-10 w-32 !bg-gray-100 dark:!bg-white/10" />
            <Shimmer className="mt-2 h-4 w-28 !bg-gray-100 dark:!bg-white/10" />
          </>
        ) : (
          <>
            <p className="deck-figure text-[44px] text-gray-900 dark:text-white">
              <CountUp value={left} />
              <span className="text-[22px] text-gray-400 dark:text-white/45">
                {" "}
                / {total}
              </span>
            </p>
            <p className="mt-1.5 text-[13.5px] text-gray-600 dark:text-white/70">
              days of leave left - {pct}% of your allowance
            </p>
          </>
        )}
      </div>

      <ul className="mt-5 space-y-3">
        {lines.map((line) => {
          const Icon = ICONS[line.key];
          const share = line.total
            ? Math.max(0, line.remaining) / line.total
            : 0;
          return (
            <li key={line.key} className="flex items-center gap-3">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-brand-600/[0.06] dark:bg-white/10 text-gray-900 dark:text-white ring-1 ring-inset ring-brand-600/[0.12] dark:ring-white/10">
                <Icon className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2 text-[13px]">
                  <span className="font-semibold text-gray-900 dark:text-white">
                    {line.label}
                  </span>
                  <span className="tabular-nums text-gray-500 dark:text-white/65">
                    <b className="font-display font-bold text-gray-900 dark:text-white">
                      {loading ? "-" : Math.max(0, line.remaining)}
                    </b>{" "}
                    of {line.total} left
                  </span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-brand-600/[0.06] dark:bg-white/10">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${loading ? 0 : share * 100}%`,
                      background: BAR[line.key],
                      transition: "width 0.9s cubic-bezier(0.22,1,0.36,1)",
                    }}
                  />
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="mt-auto pt-5">
        <button
          type="button"
          onClick={onRequest}
          className="deck-focus inline-flex h-10 items-center gap-1.5 rounded-full bg-brand-600 px-4 text-[13px] font-semibold text-white shadow-[0_10px_24px_-12px_rgb(var(--brand-700)/0.6)] dark:bg-white dark:text-brand-900 dark:shadow-[0_10px_24px_-12px_rgb(0_0_0/0.6)] transition-transform hover:-translate-y-0.5 sm:h-9"
        >
          Request leave
          <ArrowRightIcon className="h-3.5 w-3.5" />
        </button>
      </div>
    </Card>
  );
};

export default BalanceCard;
