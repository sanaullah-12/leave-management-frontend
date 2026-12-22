import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import type {
  TimeChangeCounts,
  TimeChangeStatus,
} from "../../hooks/useTimeChanges";
import { Shimmer } from "../dashboard/deck/primitives";
import { CountUp, DECK_EASE } from "../dashboard/deck/motionKit";
import { STATUS, STATUS_ORDER } from "./tcParts";

/* ------------------------------------------------------------------ */
/*  The rewinding clock                                                */
/* ------------------------------------------------------------------ */

/**
 * The page's mark: a clock whose minute hand winds back, which is what a time
 * change does. It winds once on arrival and again whenever the reading on
 * the page changes.
 */
const RewindClock: React.FC<{ ink: string; spin: number }> = ({
  ink,
  spin,
}) => {
  const reduce = useReducedMotion();
  return (
    <svg
      viewBox="0 0 120 120"
      className="h-[112px] w-[112px] shrink-0"
      aria-hidden
    >
      <circle cx="60" cy="60" r="56" fill="var(--deck-well)" />
      <circle
        cx="60"
        cy="60"
        r="56"
        fill="none"
        stroke="var(--deck-line)"
        strokeWidth="2"
      />
      {Array.from({ length: 12 }, (_, k) => {
        const a = (k / 12) * Math.PI * 2;
        const r1 = k % 3 === 0 ? 40 : 44;
        return (
          <line
            key={k}
            x1={60 + Math.sin(a) * r1}
            y1={60 - Math.cos(a) * r1}
            x2={60 + Math.sin(a) * 49}
            y2={60 - Math.cos(a) * 49}
            stroke="currentColor"
            className="text-gray-300 dark:text-gray-600"
            strokeWidth={k % 3 === 0 ? 3 : 2}
            strokeLinecap="round"
          />
        );
      })}
      {/* The arc the hand winds back across. */}
      <motion.path
        d="M 60 14 A 46 46 0 0 0 14 60"
        fill="none"
        stroke={ink}
        strokeWidth="5"
        strokeLinecap="round"
        initial={reduce ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: reduce ? 0 : 1.2, delay: 0.3, ease: DECK_EASE }}
        key={`arc-${spin}`}
      />
      <motion.g
        key={`hour-${spin}`}
        initial={reduce ? false : { rotate: 300 }}
        animate={{ rotate: 270 }}
        transition={{ duration: reduce ? 0 : 1.4, delay: 0.3, ease: DECK_EASE }}
        style={{ originX: 0.5, originY: 1 }}
      >
        <line
          x1="60"
          y1="60"
          x2="60"
          y2="34"
          stroke="currentColor"
          className="text-gray-900 dark:text-white"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </motion.g>
      <motion.g
        key={`min-${spin}`}
        initial={reduce ? false : { rotate: 360 }}
        animate={{ rotate: 270 }}
        transition={{ duration: reduce ? 0 : 1.4, delay: 0.3, ease: DECK_EASE }}
        style={{ originX: 0.5, originY: 1 }}
      >
        <line
          x1="60"
          y1="60"
          x2="60"
          y2="18"
          stroke={ink}
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      </motion.g>
      <circle cx="60" cy="60" r="6" fill={ink} />
      <circle cx="60" cy="60" r="2.5" fill="var(--deck-card)" />
    </svg>
  );
};

/* ------------------------------------------------------------------ */
/*  Hero                                                               */
/* ------------------------------------------------------------------ */

const DeskHero: React.FC<{
  overline: string;
  headline: React.ReactNode;
  sentence: React.ReactNode;
  /** The callout under the sentence, in the warning colour when urgent. */
  alert?: { text: string; urgent: boolean } | null;
  counts?: TimeChangeCounts | null;
  loading: boolean;
  active: TimeChangeStatus | "all";
  onStatus: (status: TimeChangeStatus | "all") => void;
}> = ({
  overline,
  headline,
  sentence,
  alert,
  counts,
  loading,
  active,
  onStatus,
}) => {
  const reduce = useReducedMotion();
  const total = counts
    ? STATUS_ORDER.reduce((n, s) => n + (counts[s] || 0), 0)
    : 0;
  const ink = alert?.urgent
    ? "rgb(var(--warning-500))"
    : "rgb(var(--brand-600))";

  return (
    <section
      className="deck-card relative overflow-hidden !p-0"
      aria-label="Time change summary"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(60% 100% at 0% 0%, color-mix(in srgb, ${ink} 12%, transparent), transparent 70%)`,
        }}
      />
      <div className="relative grid gap-8 p-5 sm:p-7 xl:grid-cols-[minmax(0,1fr)_400px] xl:items-center">
        <div className="flex min-w-0 items-start gap-5">
          <div className="hidden sm:block">
            <RewindClock ink={ink} spin={total} />
          </div>
          <div className="min-w-0">
            <p className="deck-overline text-brand-700 dark:text-brand-300">
              {overline}
            </p>
            <h1 className="mt-1.5 text-[30px] font-bold leading-[1.1] tracking-[-0.02em] text-gray-900 sm:text-[36px] dark:text-white">
              {loading ? <Shimmer className="h-10 w-72" /> : headline}
            </h1>
            <p className="mt-2 max-w-xl text-[14.5px] leading-relaxed text-gray-600 dark:text-gray-300">
              {sentence}
            </p>
            {alert && !loading && (
              <motion.p
                initial={reduce ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35, duration: 0.5, ease: DECK_EASE }}
                className="mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[12.5px] font-semibold"
                style={{
                  color: alert.urgent
                    ? "var(--tc-warn-ink)"
                    : "rgb(var(--brand-700))",
                  background: alert.urgent
                    ? "rgb(var(--warning-500) / 0.14)"
                    : "rgb(var(--brand-500) / 0.1)",
                }}
              >
                <span
                  className={`h-2 w-2 rounded-full ${alert.urgent ? "tc-pulse" : ""}`}
                  style={{ background: "currentColor" }}
                />
                {alert.text}
              </motion.p>
            )}
          </div>
        </div>

        {/* Every request by status, as one bar. Each part filters the list. */}
        <div className="rounded-[22px] bg-[var(--deck-well)] p-5">
          <div className="flex items-baseline justify-between">
            <p className="text-[12.5px] font-semibold text-gray-500 dark:text-gray-400">
              All requests
            </p>
            <p className="text-[26px] font-bold leading-none tabular-nums text-gray-900 dark:text-white">
              {loading ? "-" : <CountUp value={total} duration={1.2} />}
            </p>
          </div>
          <div className="mt-4 flex h-3 gap-1 overflow-hidden rounded-full">
            {total === 0 ? (
              <span className="h-full w-full rounded-full bg-[var(--deck-line)]" />
            ) : (
              STATUS_ORDER.map((s, i) => {
                const n = counts?.[s] || 0;
                if (!n) return null;
                return (
                  <motion.span
                    key={s}
                    className="h-full rounded-full"
                    style={{ background: STATUS[s].ink }}
                    initial={reduce ? false : { flexGrow: 0.0001 }}
                    animate={{ flexGrow: n }}
                    transition={{
                      duration: reduce ? 0 : 1,
                      delay: 0.25 + i * 0.08,
                      ease: DECK_EASE,
                    }}
                  />
                );
              })
            )}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-1.5">
            {STATUS_ORDER.map((s) => {
              const on = active === s;
              return (
                <button
                  key={s}
                  type="button"
                  aria-pressed={on}
                  onClick={() => onStatus(on ? "all" : s)}
                  className="deck-focus flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition-colors hover:bg-[var(--deck-card)]"
                  style={
                    on
                      ? {
                          background: "var(--deck-card)",
                          boxShadow: `inset 0 0 0 1.5px ${STATUS[s].ink}`,
                        }
                      : undefined
                  }
                >
                  <span className="flex items-center gap-2 text-[12.5px] font-semibold text-gray-700 dark:text-gray-200">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ background: STATUS[s].ink }}
                    />
                    {STATUS[s].label}
                  </span>
                  <span className="text-[14px] font-bold tabular-nums text-gray-900 dark:text-white">
                    {loading ? "-" : (counts?.[s] ?? 0)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default DeskHero;
