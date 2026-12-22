import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowPathIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/outline";
import DatePicker from "../../ui/DatePicker";
import { Shimmer } from "../../dashboard/deck/primitives";
import { CountUp, DECK_EASE } from "../../dashboard/deck/motionKit";
import { soft } from "./deskParts";

/**
 * The range the lower half of the page reports on: the control bar that
 * picks and loads it, and the figures for it.
 */

/* ------------------------------------------------------------------ */
/* Control bar                                                         */
/* ------------------------------------------------------------------ */

interface BarProps {
  rangeLabel: string;
  startDate: string;
  endDate: string;
  onStart: (iso: string) => void;
  onEnd: (iso: string) => void;
  presets: { label: string; days: number }[];
  activePreset: number | null;
  onPreset: (days: number) => void;
  onFetch: () => void;
  canFetch: boolean;
  loading: boolean;
  progress: { done: number; total: number };
  fetched: boolean;
  stale: boolean;
}

export const RangeBar: React.FC<BarProps> = ({
  rangeLabel,
  startDate,
  endDate,
  onStart,
  onEnd,
  presets,
  activePreset,
  onPreset,
  onFetch,
  canFetch,
  loading,
  progress,
  fetched,
  stale,
}) => {
  const reduce = useReducedMotion();
  const pct = progress.total ? progress.done / progress.total : 0;

  return (
    <div className="deck-card !p-4 sm:!px-5 sm:!py-4">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="min-w-0">
          <p className="deck-overline text-brand-600 dark:text-brand-300">
            Reporting on
          </p>
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={rangeLabel}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: DECK_EASE }}
              className="mt-0.5 font-display text-[18px] font-bold tracking-tight text-gray-900 dark:text-white"
            >
              {rangeLabel}
            </motion.p>
          </AnimatePresence>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-full bg-[var(--deck-well)] p-1 pl-1">
            <div className="w-[148px]">
              <DatePicker
                value={startDate}
                max={endDate}
                onChange={(next) => next && onStart(next)}
                placeholder="Start date"
              />
            </div>
            <span className="text-[12px] font-semibold text-gray-400">to</span>
            <div className="w-[148px]">
              <DatePicker
                value={endDate}
                min={startDate}
                onChange={(next) => next && onEnd(next)}
                placeholder="End date"
              />
            </div>
          </div>

          <div className="flex gap-0.5 rounded-full bg-[var(--deck-well)] p-1">
            {presets.map((p) => {
              const on = activePreset === p.days;
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => onPreset(p.days)}
                  className={`deck-focus relative h-8 rounded-full px-3 text-[12.5px] font-semibold transition-colors ${
                    on
                      ? "text-gray-900 dark:text-white"
                      : "text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
                  }`}
                >
                  {on && (
                    <motion.span
                      layoutId="att-range-pill"
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 34,
                      }}
                      className="absolute inset-0 rounded-full bg-white shadow-sm dark:bg-white/10"
                    />
                  )}
                  <span className="relative">{p.label}</span>
                </button>
              );
            })}
          </div>

          <motion.button
            type="button"
            onClick={onFetch}
            disabled={loading || !canFetch}
            whileHover={reduce || loading ? undefined : { y: -2 }}
            whileTap={{ scale: 0.97 }}
            title={
              canFetch
                ? "Load attendance for this range"
                : "Connect to the device to load the roster first"
            }
            className="deck-focus relative inline-flex h-10 items-center gap-2 overflow-hidden rounded-full bg-brand-600 px-4 text-[13px] font-semibold text-white shadow-[0_10px_24px_-10px_rgb(var(--brand-600)/0.8)] transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading && (
              <motion.span
                aria-hidden
                className="absolute inset-y-0 left-0 bg-white/20"
                initial={{ width: 0 }}
                animate={{ width: `${pct * 100}%` }}
                transition={{ duration: 0.4 }}
              />
            )}
            <ArrowPathIcon
              className={`relative h-4 w-4 ${loading ? "animate-spin" : ""}`}
            />
            <span className="relative tabular-nums">
              {loading
                ? `Fetching ${progress.done} of ${progress.total}`
                : fetched
                  ? "Fetch again"
                  : "Fetch attendance"}
            </span>
          </motion.button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {stale && !loading && (
          <motion.p
            initial={{ opacity: 0, height: 0, marginTop: 0 }}
            animate={{ opacity: 1, height: "auto", marginTop: 12 }}
            exit={{ opacity: 0, height: 0, marginTop: 0 }}
            className="flex items-center gap-2 overflow-hidden rounded-2xl bg-amber-50 px-3 py-2 text-[12.5px] font-medium text-amber-700 dark:bg-amber-400/10 dark:text-amber-300"
          >
            <ExclamationTriangleIcon className="h-4 w-4 shrink-0" />
            The range changed. Fetch again to update the figures below.
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Figures                                                             */
/* ------------------------------------------------------------------ */

export interface RangeStat {
  label: string;
  value: number | null;
  caption?: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  ink: string;
  /** Share of the whole, 0..1, drawn as a bar under the figure. */
  share?: number;
}

export const RangeStats: React.FC<{
  items: RangeStat[];
  loading?: boolean;
}> = ({ items, loading }) => {
  const reduce = useReducedMotion();
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
      {items.map((s, i) => {
        const Icon = s.icon;
        return (
          <motion.div
            key={s.label}
            initial={reduce ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            whileHover={reduce ? undefined : { y: -4 }}
            transition={{ delay: i * 0.07, duration: 0.55, ease: DECK_EASE }}
            className="group relative overflow-hidden rounded-[24px] border border-[var(--deck-edge)] bg-[var(--deck-card)] p-5 shadow-[var(--deck-shadow)]"
          >
            <span
              aria-hidden
              className="pointer-events-none absolute -bottom-10 -right-10 h-32 w-32 rounded-full opacity-60 blur-2xl transition-transform duration-700 group-hover:scale-150"
              style={{ background: soft(s.ink, 18) }}
            />
            <div className="relative flex items-center justify-between">
              <span className="text-[12.5px] font-semibold text-gray-500 dark:text-gray-400">
                {s.label}
              </span>
              <motion.span
                className="grid h-9 w-9 place-items-center rounded-2xl"
                style={{ background: soft(s.ink, 14), color: s.ink }}
                whileHover={{ rotate: 12, scale: 1.08 }}
              >
                <Icon className="h-[18px] w-[18px]" />
              </motion.span>
            </div>
            <p className="relative mt-3 font-display text-[32px] font-extrabold leading-none tracking-tight tabular-nums text-gray-900 dark:text-white">
              {loading ? (
                <Shimmer className="h-8 w-16" />
              ) : s.value === null ? (
                <span className="text-gray-300 dark:text-gray-600">-</span>
              ) : (
                <CountUp
                  value={s.value}
                  duration={1.3}
                  delay={0.15 + i * 0.07}
                />
              )}
            </p>
            <div className="relative mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--deck-well)]">
              <motion.span
                className="block h-full rounded-full"
                style={{ background: s.ink }}
                initial={reduce ? false : { width: 0 }}
                animate={{ width: `${Math.round((s.share ?? 0) * 100)}%` }}
                transition={{
                  delay: 0.3 + i * 0.07,
                  duration: 1,
                  ease: DECK_EASE,
                }}
              />
            </div>
            {s.caption && (
              <p className="relative mt-2.5 truncate text-[11.5px] text-gray-500 dark:text-gray-400">
                {s.caption}
              </p>
            )}
          </motion.div>
        );
      })}
    </div>
  );
};
