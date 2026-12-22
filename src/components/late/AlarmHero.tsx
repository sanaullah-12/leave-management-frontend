import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeftIcon,
  BellAlertIcon,
  CheckBadgeIcon,
} from "@heroicons/react/24/outline";
import DatePicker from "../ui/DatePicker";
import { Face, Shimmer } from "../dashboard/deck/primitives";
import { CountUp, DECK_EASE, useSeen } from "../dashboard/deck/motionKit";
import { LEVELS, LEVEL_AT, levelOf, type Level } from "./lateParts";

/* ------------------------------------------------------------------ */
/*  Beacon                                                             */
/* ------------------------------------------------------------------ */

const Beacon: React.FC<{ level: Level }> = ({ level }) => {
  const Icon = level === "clear" ? CheckBadgeIcon : BellAlertIcon;
  return (
    <span className="relative grid h-14 w-14 shrink-0 place-items-center">
      <motion.span
        className="relative grid h-14 w-14 place-items-center rounded-full text-white"
        style={{
          background: "var(--lw-ink)",
          boxShadow:
            "0 10px 26px -8px color-mix(in srgb, var(--lw-ink) 70%, transparent)",
        }}
        animate={
          level === "critical" ? { rotate: [0, -12, 12, -8, 8, 0] } : undefined
        }
        transition={{ duration: 0.9, repeat: Infinity, repeatDelay: 2.4 }}
      >
        <Icon className="h-7 w-7" />
      </motion.span>
    </span>
  );
};

/* ------------------------------------------------------------------ */
/*  Threat meter                                                       */
/* ------------------------------------------------------------------ */

/** Late share at which the meter reads full. */
const METER_FULL = 0.4;
const TICKS = 33;

const tickInk = (f: number) => {
  const rate = f * METER_FULL;
  return LEVELS[levelOf(rate)].ink;
};

const ThreatMeter: React.FC<{ rate: number; loading: boolean }> = ({
  rate,
  loading,
}) => {
  const ref = React.useRef<SVGSVGElement>(null);
  const seen = useSeen(ref as React.RefObject<Element>);
  const reduce = useReducedMotion();
  const fill = Math.min(1, rate / METER_FULL);
  const lit = loading ? -1 : Math.round(fill * (TICKS - 1));
  const cx = 160;
  const cy = 156;

  const pos = (f: number, r: number) => {
    const a = Math.PI + f * Math.PI;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  };

  const marks = (Object.keys(LEVEL_AT) as Level[]).filter((l) => l !== "clear");

  return (
    <div className="relative mx-auto w-full max-w-[340px] px-6 sm:px-0">
      <svg
        ref={ref}
        viewBox="0 0 320 176"
        className="w-full overflow-visible"
        role="img"
        aria-label={`${Math.round(rate * 100)} percent of mornings were late`}
      >
        {Array.from({ length: TICKS }, (_, k) => {
          const f = k / (TICKS - 1);
          const [x1, y1] = pos(f, 104);
          const [x2, y2] = pos(f, k % 4 === 0 ? 140 : 132);
          const on = k <= lit;
          return (
            <motion.line
              key={k}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              strokeWidth={k % 4 === 0 ? 7 : 6}
              strokeLinecap="round"
              initial={false}
              animate={{
                stroke: on && seen ? tickInk(f) : "var(--deck-line)",
                opacity: on && seen ? 1 : 0.9,
              }}
              transition={{
                duration: reduce ? 0 : 0.25,
                delay: reduce ? 0 : 0.35 + k * 0.035,
              }}
            />
          );
        })}
        {/* Where each level begins, named on the rim. */}
        {marks.map((l) => {
          const f = LEVEL_AT[l] / METER_FULL;
          const [x, y] = pos(f, 156);
          return (
            <text
              key={l}
              x={x}
              y={y}
              textAnchor={f < 0.4 ? "end" : f > 0.6 ? "start" : "middle"}
              className="fill-gray-400 text-[10.5px] font-semibold uppercase tracking-[0.08em] dark:fill-gray-500"
            >
              {LEVELS[l].label}
            </text>
          );
        })}
        {/* The meter's tip: a needle that swings to the reading. */}
        {!loading && (
          <motion.g
            initial={{ rotate: -90 }}
            animate={{ rotate: seen ? -90 + fill * 180 : -90 }}
            transition={{
              duration: reduce ? 0 : 1.6,
              delay: reduce ? 0 : 0.35,
              ease: DECK_EASE,
            }}
            style={{ originX: 0.5, originY: 1 }}
          >
            <line
              x1={cx}
              y1={cy}
              x2={cx}
              y2={cy - 92}
              stroke="var(--lw-ink)"
              strokeWidth={3.5}
              strokeLinecap="round"
            />
            <circle
              cx={cx}
              cy={cy - 92}
              r={5}
              fill="var(--lw-ink)"
              className="lw-blink"
            />
          </motion.g>
        )}
        <circle cx={cx} cy={cy} r={11} fill="var(--lw-ink)" />
        <circle cx={cx} cy={cy} r={4.5} fill="var(--deck-card)" />
      </svg>
      <div className="-mt-1 text-center">
        {loading ? (
          <Shimmer className="mx-auto h-9 w-20" />
        ) : (
          <p className="text-[34px] font-bold leading-none tracking-tight text-gray-900 tabular-nums dark:text-white">
            <CountUp value={Math.round(rate * 100)} duration={1.6} />%
          </p>
        )}
        <p className="mt-1 text-[11.5px] font-medium text-gray-500 dark:text-gray-400">
          of mornings late
        </p>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/*  Hero                                                               */
/* ------------------------------------------------------------------ */

export interface Figure {
  label: string;
  value: string | number;
  note?: string;
  ink?: string;
}

interface RangeProps {
  presets: { label: string; days: number }[];
  activeDays: number | null;
  onPreset: (days: number) => void;
  startDate: string;
  endDate: string;
  onStart: (v: string) => void;
  onEnd: (v: string) => void;
}

interface Props {
  rate: number;
  loading: boolean;
  /** The big reading: time lost. */
  lost: string;
  headline: string;
  sentence: string;
  rangeLabel: string;
  figures: Figure[];
  range: RangeProps;
  /** Set when an admin has opened one person. */
  person?: { name: string; department?: string | null } | null;
  onBack?: () => void;
}

const AlarmHero: React.FC<Props> = ({
  rate,
  loading,
  lost,
  headline,
  sentence,
  rangeLabel,
  figures,
  range,
  person,
  onBack,
}) => {
  const level = levelOf(rate);
  const meta = LEVELS[level];
  const reduce = useReducedMotion();

  return (
    <section
      className="deck-card relative overflow-hidden !p-0"
      style={{ ["--lw-ink" as string]: meta.ink }}
      aria-label="Late arrivals summary"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(70% 90% at 0% 0%, color-mix(in srgb, var(--lw-ink) 13%, transparent), transparent 70%)",
        }}
      />

      <div className="relative p-5 sm:p-7">
        {/* ---------------- Top row: status + range ---------------- */}
        <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            {person ? (
              <span className="relative">
                <Face name={person.name} size={56} />
                <span
                  className="absolute -bottom-1 -right-1 grid h-6 w-6 place-items-center rounded-full text-white ring-[3px] ring-[color:var(--deck-card)]"
                  style={{ background: "var(--lw-ink)" }}
                >
                  <BellAlertIcon className="h-3.5 w-3.5" />
                </span>
              </span>
            ) : (
              <Beacon level={level} />
            )}
            <div className="min-w-0">
              {onBack ? (
                <button
                  type="button"
                  onClick={onBack}
                  className="deck-focus deck-overline inline-flex items-center gap-1.5 rounded-full text-gray-500 transition-colors hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
                >
                  <ArrowLeftIcon className="h-3.5 w-3.5" />
                  All employees
                </button>
              ) : (
                <p className="deck-overline text-gray-500 dark:text-gray-400">
                  Late watch
                </p>
              )}
              <div className="mt-1 flex flex-wrap items-center gap-2.5">
                <h1 className="truncate text-[22px] font-bold tracking-tight text-gray-900 dark:text-white">
                  {person ? person.name : headline}
                </h1>
                {!loading && (
                  <motion.span
                    key={level}
                    initial={reduce ? false : { scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 420, damping: 18 }}
                    className="inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-[12px] font-bold uppercase tracking-[0.08em]"
                    style={{
                      color: "var(--lw-ink)",
                      background:
                        "color-mix(in srgb, var(--lw-ink) 14%, transparent)",
                    }}
                  >
                    <span
                      className="lw-blink h-2 w-2 rounded-full"
                      style={{ background: "var(--lw-ink)" }}
                    />
                    {meta.label}
                  </motion.span>
                )}
              </div>
              <p className="mt-1 text-[13px] text-gray-500 dark:text-gray-400">
                {person?.department ? `${person.department} - ` : ""}
                {rangeLabel}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex rounded-full bg-[var(--deck-well)] p-1">
              {range.presets.map((p) => {
                const on = range.activeDays === p.days;
                return (
                  <button
                    key={p.days}
                    type="button"
                    aria-pressed={on}
                    onClick={() => range.onPreset(p.days)}
                    className={`deck-focus relative h-8 rounded-full px-3.5 text-[12.5px] font-semibold transition-colors ${
                      on
                        ? "text-white"
                        : "text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
                    }`}
                  >
                    {on && (
                      <motion.span
                        layoutId="lw-range-pill"
                        className="absolute inset-0 rounded-full bg-gray-900 dark:bg-white/15"
                        transition={{
                          type: "spring",
                          stiffness: 480,
                          damping: 36,
                        }}
                      />
                    )}
                    <span className="relative">{p.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex w-full items-center gap-2 sm:w-auto">
              <DatePicker
                value={range.startDate}
                max={range.endDate}
                placeholder="From"
                className="min-w-0 flex-1 sm:w-[158px] sm:flex-none"
                onChange={range.onStart}
              />
              <span className="text-xs text-gray-400">to</span>
              <DatePicker
                value={range.endDate}
                min={range.startDate}
                placeholder="To"
                className="min-w-0 flex-1 sm:w-[158px] sm:flex-none"
                onChange={range.onEnd}
              />
            </div>
          </div>
        </div>

        {/* ---------------- Reading + meter ---------------- */}
        <div className="mt-7 grid items-center gap-8 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0">
            <p className="deck-overline" style={{ color: "var(--lw-ink)" }}>
              Time lost to late starts
            </p>
            {loading ? (
              <Shimmer className="mt-3 h-16 w-64" />
            ) : (
              <motion.p
                key={lost}
                initial={
                  reduce ? false : { opacity: 0, y: 14, filter: "blur(6px)" }
                }
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: 0.7, ease: DECK_EASE }}
                className="mt-1 text-[56px] font-bold leading-[1.02] tracking-[-0.03em] text-gray-900 tabular-nums sm:text-[68px] dark:text-white"
              >
                {lost}
              </motion.p>
            )}
            <p className="mt-2 max-w-xl text-[14.5px] leading-relaxed text-gray-600 dark:text-gray-300">
              {loading ? "Reading the attendance record." : sentence}
            </p>
            {!loading && (
              <p
                className="mt-1 text-[13px] font-semibold"
                style={{ color: "var(--lw-ink)" }}
              >
                {meta.line}
              </p>
            )}

            <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {figures.map((f, i) => (
                <motion.div
                  key={f.label}
                  initial={reduce ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: 0.15 + i * 0.07,
                    duration: 0.5,
                    ease: DECK_EASE,
                  }}
                  className="rounded-2xl bg-[var(--deck-well)] px-4 py-3"
                >
                  <p className="text-[11.5px] font-semibold text-gray-500 dark:text-gray-400">
                    {f.label}
                  </p>
                  {loading ? (
                    <Shimmer className="mt-2 h-6 w-14" />
                  ) : (
                    <p className="mt-0.5 text-[22px] font-bold tracking-tight text-gray-900 tabular-nums dark:text-white">
                      <CountUp value={f.value} duration={1.4} />
                    </p>
                  )}
                  {f.note && (
                    <p className="truncate text-[11.5px] text-gray-500 dark:text-gray-400">
                      {f.note}
                    </p>
                  )}
                </motion.div>
              ))}
            </div>
          </div>

          <ThreatMeter rate={rate} loading={loading} />
        </div>
      </div>
    </section>
  );
};

export default AlarmHero;
