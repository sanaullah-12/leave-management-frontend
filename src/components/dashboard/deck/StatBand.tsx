import React from "react";
import { ArrowRightIcon } from "@heroicons/react/24/outline";
import { Shimmer } from "./primitives";
import { CountUp, useSeen } from "./motionKit";

/**
 * The leave requests panel: one card, read top to bottom.
 *
 *  1. The title, a line of context, and the panel's one action.
 *  2. A split bar of where the decided and waiting requests stand, built
 *     from the stats keyed "pending", "approved" and "declined". It is left
 *     out when there are none, so an empty account shows no empty bar.
 *  3. The figures in a row of equal cells parted by hairlines. A figure that
 *     needs somebody (attention) carries a "Needs you" mark, and only that one.
 */

export interface BandStat {
  key: string;
  label: string;
  value: number | string;
  suffix?: string;
  caption: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  /** The colour of the figure's icon and its mark in the split bar. */
  badge: string;
  attention?: boolean;
  onClick?: () => void;
}

interface Props {
  title: string;
  text: React.ReactNode;
  stats: BandStat[];
  loading?: boolean;
  action: { title: string; text: string; onClick: () => void };
}

const SPLIT_KEYS = ["approved", "pending", "declined"] as const;

const StatBand: React.FC<Props> = ({ title, text, stats, loading, action }) => {
  const split = SPLIT_KEYS.map((k) => stats.find((s) => s.key === k))
    .filter((s): s is BandStat => !!s)
    .map((s) => ({ ...s, n: Number(s.value) || 0 }));
  const splitTotal = split.reduce((a, s) => a + s.n, 0);
  const barRef = React.useRef<HTMLElement>(null);
  const barSeen = useSeen(barRef);
  const pct = (n: number) =>
    splitTotal ? Math.round((n / splitTotal) * 100) : 0;

  return (
    <section ref={barRef} className="deck-card" aria-label={title}>
      {/* 1. Head */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="deck-title text-gray-900 dark:text-white">{title}</h2>
          <p className="mt-1 max-w-[60ch] text-[13px] leading-snug text-gray-500 dark:text-gray-400">
            {text}
          </p>
        </div>
        <button
          type="button"
          onClick={action.onClick}
          className="deck-focus group inline-flex h-10 shrink-0 items-center gap-3 self-start rounded-full bg-brand-600 pl-4 pr-1.5 text-[13px] font-semibold text-white transition-colors hover:bg-brand-700 sm:h-9"
        >
          <span>{action.title}</span>
          <span className="hidden text-white/75 sm:inline">{action.text}</span>
          <span className="grid h-7 w-7 place-items-center rounded-full bg-white/20 transition-transform group-hover:translate-x-0.5 sm:h-6 sm:w-6">
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </span>
        </button>
      </header>

      {/* 2. Split bar */}
      {!loading && splitTotal > 0 && (
        <div className="mt-5">
          <div
            className="flex h-2.5 w-full gap-[3px] overflow-hidden rounded-full"
            role="img"
            aria-label={split
              .map((s) => `${s.label} ${s.n} (${pct(s.n)}%)`)
              .join(", ")}
          >
            {split
              .filter((s) => s.n > 0)
              .map((s, i) => (
                <span
                  key={s.key}
                  className="h-full first:rounded-l-full last:rounded-r-full"
                  style={{
                    // Each part grows from the left in turn.
                    width: barSeen ? `${(s.n / splitTotal) * 100}%` : 0,
                    background: s.badge,
                    transition: `width 1s cubic-bezier(0.22,1,0.36,1) ${600 + i * 250}ms`,
                  }}
                />
              ))}
          </div>
          <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-[12px] text-gray-500 dark:text-gray-400">
            {split.map((s) => (
              <span key={s.key} className="inline-flex items-center gap-1.5">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ background: s.badge }}
                />
                {s.label}
                <span className="font-semibold tabular-nums text-gray-800 dark:text-gray-200">
                  {pct(s.n)}%
                </span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* 3. Figures */}
      <div className="mt-5 grid grid-cols-2 overflow-hidden rounded-2xl border border-[var(--deck-line)] lg:grid-cols-4">
        {stats.map((s, i) => {
          const Icon = s.icon;
          const Tag = s.onClick ? "button" : "div";
          const lines = [
            i % 2 === 1 ? "border-l" : "",
            i >= 2 ? "border-t lg:border-t-0" : "",
            i > 0 ? "lg:border-l" : "",
          ].join(" ");
          return (
            <Tag
              key={s.key}
              {...(s.onClick
                ? { type: "button" as const, onClick: s.onClick }
                : {})}
              className={`deck-focus group relative flex flex-col border-[var(--deck-line)] p-4 text-left transition-colors sm:p-5 ${lines} ${
                s.onClick ? "hover:bg-[var(--deck-well)]" : ""
              }`}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="inline-flex min-w-0 items-center gap-2 text-[12.5px] font-medium text-gray-600 dark:text-gray-300">
                  <span
                    className="grid h-7 w-7 shrink-0 place-items-center rounded-lg"
                    style={{
                      background: `color-mix(in srgb, ${s.badge} 14%, transparent)`,
                      color: s.badge,
                    }}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="truncate">{s.label}</span>
                </span>
                {!s.attention && s.onClick && (
                  <ArrowRightIcon className="h-3.5 w-3.5 shrink-0 text-gray-300 opacity-0 transition-opacity group-hover:opacity-100 dark:text-gray-600" />
                )}
              </span>
              {loading ? (
                <Shimmer className="mt-3 h-8 w-16" />
              ) : (
                <span className="mt-3 flex items-baseline gap-1">
                  <span className="deck-figure text-[30px] text-gray-900 dark:text-white">
                    <CountUp value={s.value} />
                  </span>
                  {s.suffix && (
                    <span className="text-[13px] font-semibold text-gray-400 dark:text-gray-500">
                      {s.suffix}
                    </span>
                  )}
                  {s.attention && (
                    <span className="ml-auto inline-flex h-5 shrink-0 self-center items-center gap-1 rounded-full bg-amber-50 px-2 text-[10.5px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-200 dark:bg-amber-400/15 dark:text-amber-300 dark:ring-amber-300/20">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-500" />
                      Needs you
                    </span>
                  )}
                </span>
              )}
              <span className="mt-1 text-[12px] text-gray-500 dark:text-gray-400">
                {s.caption}
              </span>
            </Tag>
          );
        })}
      </div>
    </section>
  );
};

export default StatBand;
