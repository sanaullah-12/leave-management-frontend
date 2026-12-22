import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  CheckBadgeIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  DocumentTextIcon,
  PlusIcon,
  SunIcon,
} from "@heroicons/react/24/outline";
import type { LeaveRow } from "../leaves/leaveParts";
import { Face } from "../dashboard/deck/primitives";
import { CountUp, DECK_EASE } from "../dashboard/deck/motionKit";
import { typeInk, typeLabel } from "../leaves/studio/studioParts";
import {
  CORE,
  balanceOf,
  soft,
  type Bal,
  type CoreType,
} from "./activityParts";

/**
 * The page's opening panel: who this is, the year being read, four figures
 * about it, and the allowance drawn as three nested rings that fill as the
 * page opens. Hovering a ring's legend line lifts that ring and quiets the
 * other two.
 */

interface Props {
  name: string;
  picture?: string | null;
  subtitle: string;
  year: number;
  direction: number;
  onYear: (step: number) => void;
  canNext: boolean;
  leaves: LeaveRow[];
  balance?: Record<string, Bal>;
  onApply: () => void;
}

const RINGS: { key: CoreType; r: number }[] = [
  { key: "annual", r: 88 },
  { key: "sick", r: 71 },
  { key: "casual", r: 54 },
];

const Rings: React.FC<{ balance?: Record<string, Bal> }> = ({ balance }) => {
  const reduce = useReducedMotion();
  const [focus, setFocus] = React.useState<CoreType | null>(null);
  const left = CORE.reduce((s, k) => s + balanceOf(balance, k).remaining, 0);

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:gap-7">
      <div className="relative h-[200px] w-[200px] shrink-0">
        <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90">
          {RINGS.map(({ key, r }, i) => {
            const b = balanceOf(balance, key);
            const frac = b.total > 0 ? Math.min(1, b.remaining / b.total) : 0;
            const ink = typeInk(key);
            const dim = focus && focus !== key;
            return (
              <g
                key={key}
                style={{
                  opacity: dim ? 0.25 : 1,
                  transition: "opacity .3s",
                }}
              >
                <circle
                  cx="100"
                  cy="100"
                  r={r}
                  fill="none"
                  strokeWidth="11"
                  style={{ stroke: soft(ink, 16) }}
                />
                <motion.circle
                  cx="100"
                  cy="100"
                  r={r}
                  fill="none"
                  strokeWidth={focus === key ? 13 : 11}
                  strokeLinecap="round"
                  style={{ stroke: ink }}
                  initial={reduce ? false : { pathLength: 0 }}
                  animate={{ pathLength: Math.max(frac, 0.001) }}
                  transition={{
                    delay: 0.35 + i * 0.18,
                    duration: 1.4,
                    ease: DECK_EASE,
                  }}
                />
              </g>
            );
          })}
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <CountUp
              value={left}
              className="block font-display text-[34px] font-extrabold leading-none tabular-nums text-gray-900 dark:text-white"
            />
            <span className="mt-1 block text-[11.5px] font-semibold text-gray-500 dark:text-gray-400">
              days left
            </span>
          </div>
        </div>
      </div>

      <ul className="grid w-full grid-cols-3 gap-2 sm:w-auto sm:grid-cols-1">
        {CORE.map((key, i) => {
          const b = balanceOf(balance, key);
          const ink = typeInk(key);
          return (
            <motion.li
              key={key}
              initial={reduce ? false : { opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 + i * 0.12, ease: DECK_EASE }}
              onMouseEnter={() => setFocus(key)}
              onMouseLeave={() => setFocus(null)}
              className="cursor-default rounded-2xl bg-white/60 px-3 py-2 ring-1 ring-inset ring-[var(--deck-edge)] backdrop-blur transition-transform hover:-translate-y-0.5 dark:bg-white/[0.04]"
            >
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ background: ink }}
                />
                <span className="truncate text-[12px] font-semibold text-gray-600 dark:text-gray-300">
                  {typeLabel(key)}
                </span>
              </div>
              <p className="mt-0.5 text-[15px] font-bold tabular-nums text-gray-900 dark:text-white">
                {b.remaining}
                <span className="text-[12px] font-medium text-gray-400">
                  {" "}
                  / {b.total}
                </span>
              </p>
            </motion.li>
          );
        })}
      </ul>
    </div>
  );
};

const Stat: React.FC<{
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  ink: string;
  label: string;
  value: number | string;
  note?: string;
  delay: number;
}> = ({ icon: Icon, ink, label, value, note, delay }) => {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 12, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay, duration: 0.5, ease: DECK_EASE }}
      className="min-w-0 rounded-[20px] bg-white/70 p-3.5 ring-1 ring-inset ring-[var(--deck-edge)] backdrop-blur transition-transform duration-300 hover:-translate-y-0.5 dark:bg-white/[0.04]"
    >
      <span
        className="grid h-7 w-7 place-items-center rounded-full"
        style={{ background: soft(ink, 14), color: ink }}
      >
        <Icon className="h-3.5 w-3.5" />
      </span>
      <p className="mt-2.5 font-display text-[22px] font-extrabold leading-none tabular-nums text-gray-900 dark:text-white">
        <CountUp value={value} delay={delay + 0.2} duration={1.2} />
      </p>
      <p className="mt-1 truncate text-[12px] font-semibold text-gray-500 dark:text-gray-400">
        {label}
        {note && (
          <span className="font-medium text-gray-400 dark:text-gray-500">
            {" "}
            {note}
          </span>
        )}
      </p>
    </motion.div>
  );
};

const ActivityHero: React.FC<Props> = ({
  name,
  picture,
  subtitle,
  year,
  direction,
  onYear,
  canNext,
  leaves,
  balance,
  onApply,
}) => {
  const reduce = useReducedMotion();
  const first = name.split(/\s+/)[0] || name;
  const approved = leaves.filter((l) => l.status === "approved");
  const pending = leaves.filter((l) => l.status === "pending").length;
  const taken = approved.reduce((s, l) => s + (l.totalDays || 0), 0);
  const decided = leaves.filter((l) => l.status !== "pending").length;
  const rate = decided ? Math.round((approved.length / decided) * 100) : 0;

  const line = leaves.length
    ? `${taken} ${taken === 1 ? "day" : "days"} taken across ${leaves.length} ${leaves.length === 1 ? "request" : "requests"}${pending ? `, ${pending} still waiting on a decision` : ""}.`
    : `No requests in ${year} yet. When you apply, every step shows up here.`;

  const btn =
    "grid h-10 w-10 place-items-center rounded-full bg-white/70 text-gray-600 ring-1 ring-inset ring-[var(--deck-edge)] backdrop-blur transition-all hover:-translate-y-0.5 hover:text-gray-900 disabled:pointer-events-none disabled:opacity-40 dark:bg-white/5 dark:text-gray-300 dark:hover:text-white";

  return (
    <section className="relative isolate overflow-hidden rounded-[32px] border border-[var(--deck-edge)] bg-[var(--deck-card)] p-5 shadow-[var(--deck-shadow)] sm:p-8">
      <span aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        {[
          {
            c: "rgb(var(--brand-400) / 0.24)",
            x: "-12%",
            y: "-40%",
            s: 440,
            d: 0,
          },
          {
            c: "rgb(var(--warning-300) / 0.16)",
            x: "62%",
            y: "-35%",
            s: 380,
            d: 4,
          },
          {
            c: "rgb(var(--danger-300) / 0.12)",
            x: "35%",
            y: "65%",
            s: 320,
            d: 8,
          },
        ].map((b, i) => (
          <motion.span
            key={i}
            className="absolute rounded-full blur-3xl"
            style={{
              left: b.x,
              top: b.y,
              width: b.s,
              height: b.s,
              background: b.c,
            }}
            animate={
              reduce
                ? undefined
                : {
                    x: [0, 26, -16, 0],
                    y: [0, 16, -12, 0],
                    scale: [1, 1.07, 0.96, 1],
                  }
            }
            transition={{
              duration: 18,
              repeat: Infinity,
              delay: b.d,
              ease: "easeInOut",
            }}
          />
        ))}
      </span>

      <div className="flex flex-col gap-8 xl:flex-row xl:items-center xl:justify-between">
        <div className="min-w-0 xl:max-w-[560px]">
          <motion.p
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex h-8 max-w-full items-center gap-2 rounded-full bg-white/70 pl-1 pr-3 text-[12px] font-semibold text-gray-600 ring-1 ring-inset ring-[var(--deck-edge)] backdrop-blur dark:bg-white/5 dark:text-gray-300"
          >
            <Face name={name} src={picture || undefined} size={24} />
            <span className="truncate">{subtitle}</span>
          </motion.p>

          <motion.h1
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08, duration: 0.6, ease: DECK_EASE }}
            className="mt-4 font-display text-[30px] font-extrabold leading-[1.1] tracking-tight text-gray-900 dark:text-white sm:text-[42px]"
          >
            {first}, here is your
            <br />
            <span className="inline-flex items-baseline gap-3">
              <span className="bg-gradient-to-r from-brand-600 to-brand-400 bg-clip-text text-transparent">
                time off in
              </span>
              <span className="relative inline-block h-[1.15em] min-w-[2.6em] overflow-hidden align-bottom">
                <AnimatePresence
                  initial={false}
                  custom={direction}
                  mode="popLayout"
                >
                  <motion.span
                    key={year}
                    custom={direction}
                    initial={{
                      y: direction > 0 ? "100%" : "-100%",
                      opacity: 0,
                    }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: direction > 0 ? "-100%" : "100%", opacity: 0 }}
                    transition={{ duration: 0.45, ease: DECK_EASE }}
                    className="absolute left-0 top-0 tabular-nums"
                  >
                    {year}
                  </motion.span>
                </AnimatePresence>
              </span>
            </span>
          </motion.h1>

          <motion.p
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="mt-3 text-[14.5px] leading-relaxed text-gray-600 dark:text-gray-300"
          >
            {line}
          </motion.p>

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <motion.button
              type="button"
              onClick={onApply}
              whileHover={reduce ? undefined : { y: -2 }}
              whileTap={{ scale: 0.97 }}
              className="deck-focus inline-flex h-10 items-center gap-2 rounded-full bg-brand-600 px-4 text-[13.5px] font-semibold text-white shadow-[0_10px_24px_-10px_rgb(var(--brand-600)/0.8)] transition-colors hover:bg-brand-700"
            >
              <PlusIcon className="h-4 w-4" />
              Apply for leave
            </motion.button>
            <div className="ml-auto flex items-center gap-1.5 sm:ml-2">
              <button
                type="button"
                className={btn}
                aria-label="Previous year"
                onClick={() => onYear(-1)}
              >
                <ChevronLeftIcon className="h-4 w-4" />
              </button>
              <button
                type="button"
                className={btn}
                aria-label="Next year"
                disabled={!canNext}
                onClick={() => onYear(1)}
              >
                <ChevronRightIcon className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <Stat
              icon={DocumentTextIcon}
              ink="rgb(var(--brand-600))"
              label="Requests"
              value={leaves.length}
              delay={0.25}
            />
            <Stat
              icon={SunIcon}
              ink={typeInk("annual")}
              label="Days taken"
              value={taken}
              delay={0.32}
            />
            <Stat
              icon={ClockIcon}
              ink="rgb(var(--warning-500))"
              label="Pending"
              value={pending}
              delay={0.39}
            />
            <Stat
              icon={CheckBadgeIcon}
              ink="rgb(var(--success-500))"
              label="Approved"
              value={`${rate}%`}
              delay={0.46}
            />
          </div>
        </div>

        <Rings balance={balance} />
      </div>
    </section>
  );
};

export default ActivityHero;
