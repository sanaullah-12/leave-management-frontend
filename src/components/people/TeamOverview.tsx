import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Card, CardHead, Shimmer, TONES } from "../dashboard/deck/primitives";
import { CountUp, DECK_EASE, useSeen } from "../dashboard/deck/motionKit";
import type { AccountState } from "./peopleParts";

/**
 * The two cards above the directory: who the team is (headcount by account
 * state and by department) and where it is today (from the roster). Each
 * figure filters the directory below, so the numbers are also the way in.
 */

export type TodayKey = "office" | "late" | "remote" | "leave" | "out";

export const TODAY_PARTS: {
  key: TodayKey;
  label: string;
  fill: string;
  dot: string;
}[] = [
  { key: "office", label: "In office", fill: TONES.onTime.fill, dot: TONES.onTime.dot },
  { key: "late", label: "Late", fill: TONES.late.fill, dot: TONES.late.dot },
  { key: "remote", label: "From home", fill: TONES.remote.fill, dot: TONES.remote.dot },
  { key: "leave", label: "On leave", fill: TONES.leave.fill, dot: TONES.leave.dot },
  { key: "out", label: "Not in yet", fill: TONES.none.fill, dot: TONES.none.dot },
];

interface Props {
  loading: boolean;
  total: number;
  accounts: Record<AccountState, number>;
  departments: { name: string; count: number }[];
  today: Record<TodayKey, number> | null;
  todayLoading: boolean;
  todayAt?: string | null;
  account: AccountState | "all";
  onAccount: (a: AccountState | "all") => void;
  todayFilter: TodayKey | null;
  onToday: (k: TodayKey | null) => void;
  department: string | null;
  onDepartment: (d: string | null) => void;
}

const FIGURES: { key: AccountState; label: string; note: string }[] = [
  { key: "active", label: "Active", note: "Signed in and working" },
  { key: "invited", label: "Invited", note: "Have not joined yet" },
  { key: "inactive", label: "Inactive", note: "Access switched off" },
];

const TeamOverview: React.FC<Props> = ({
  loading,
  total,
  accounts,
  departments,
  today,
  todayLoading,
  todayAt,
  account,
  onAccount,
  todayFilter,
  onToday,
  department,
  onDepartment,
}) => {
  const reduce = useReducedMotion();
  const barRef = React.useRef<HTMLDivElement>(null);
  const seen = useSeen(barRef);
  const topDepts = departments.slice(0, 5);
  const deptMax = Math.max(1, ...topDepts.map((d) => d.count));
  const todayTotal = today
    ? TODAY_PARTS.reduce((a, p) => a + today[p.key], 0)
    : 0;
  const present = today ? today.office + today.late + today.remote : 0;

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
      {/* Team */}
      <Card className="xl:col-span-7" label="Your team">
        <CardHead
          title="Your team"
          caption="Every account in the company. Pick a figure or a department to filter the directory."
        />
        <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-end">
          <button
            type="button"
            onClick={() => {
              onAccount("all");
              onDepartment(null);
            }}
            className="deck-focus -m-2 rounded-2xl p-2 text-left transition-colors hover:bg-gray-500/5"
          >
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-gray-500 dark:text-gray-400">
              Employees
            </p>
            {loading ? (
              <Shimmer className="mt-2 h-14 w-24" />
            ) : (
              <CountUp
                value={total}
                className="mt-1 block font-display text-[56px] font-bold leading-none tracking-[-0.05em] text-gray-900 tabular-nums dark:text-white"
              />
            )}
          </button>

          <div className="grid flex-1 grid-cols-3 gap-2.5">
            {FIGURES.map((f) => {
              const on = account === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  aria-pressed={on}
                  onClick={() => onAccount(on ? "all" : f.key)}
                  className={`deck-focus rounded-2xl px-3.5 py-3 text-left transition-colors ${
                    on
                      ? "bg-brand-600 text-white"
                      : "bg-[var(--deck-well)] hover:bg-gray-500/10"
                  }`}
                >
                  <span
                    className={`block text-[12px] font-semibold ${on ? "text-white/85" : "text-gray-500 dark:text-gray-400"}`}
                  >
                    {f.label}
                  </span>
                  {loading ? (
                    <Shimmer className="mt-1.5 h-7 w-10" />
                  ) : (
                    <CountUp
                      value={accounts[f.key]}
                      className={`mt-0.5 block font-display text-[26px] font-bold leading-tight tabular-nums ${on ? "text-white" : "text-gray-900 dark:text-white"}`}
                    />
                  )}
                  <span
                    className={`mt-0.5 hidden text-[11.5px] leading-snug sm:block ${on ? "text-white/75" : "text-gray-400 dark:text-gray-500"}`}
                  >
                    {f.note}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {topDepts.length > 0 && (
          <div className="mt-6">
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-gray-500 dark:text-gray-400">
              Departments
            </p>
            <div className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
              {topDepts.map((d, i) => {
                const on = department === d.name;
                return (
                  <button
                    key={d.name}
                    type="button"
                    aria-pressed={on}
                    onClick={() => onDepartment(on ? null : d.name)}
                    className={`deck-focus group -mx-2 flex items-center gap-3 rounded-xl px-2 py-1.5 text-left transition-colors ${
                      on ? "bg-brand-50 dark:bg-brand-400/10" : "hover:bg-gray-500/5"
                    }`}
                  >
                    <span
                      className={`w-28 shrink-0 truncate text-[13px] font-semibold ${on ? "text-brand-700 dark:text-brand-200" : "text-gray-700 dark:text-gray-200"}`}
                    >
                      {d.name}
                    </span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--deck-well)]">
                      <motion.span
                        className="block h-full rounded-full bg-brand-500"
                        initial={reduce ? false : { width: 0 }}
                        animate={{ width: `${(d.count / deptMax) * 100}%` }}
                        transition={{ duration: 0.9, delay: 0.3 + i * 0.08, ease: DECK_EASE }}
                      />
                    </span>
                    <span className="w-6 shrink-0 text-right text-[13px] font-semibold tabular-nums text-gray-600 dark:text-gray-300">
                      {d.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </Card>

      {/* Today */}
      <Card className="xl:col-span-5" label="Today">
        <CardHead
          title="Today"
          caption={
            todayAt
              ? `From the attendance machine, read at ${new Date(todayAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}.`
              : "From the attendance machine."
          }
        />
        <div ref={barRef}>
          {todayLoading || !today ? (
            <>
              <Shimmer className="mt-6 h-14 w-28" />
              <Shimmer className="mt-5 h-3 w-full" />
            </>
          ) : (
            <>
              <p className="mt-6 flex items-baseline gap-2">
                <CountUp
                  value={present}
                  className="font-display text-[44px] font-bold leading-none tracking-[-0.04em] text-gray-900 tabular-nums dark:text-white"
                />
                <span className="text-[14px] font-medium text-gray-500 dark:text-gray-400">
                  of {todayTotal} working today
                </span>
              </p>

              <div
                className="mt-5 flex h-3 w-full gap-[3px] overflow-hidden rounded-full bg-[var(--deck-well)]"
                role="img"
                aria-label={TODAY_PARTS.map((p) => `${p.label} ${today[p.key]}`).join(", ")}
              >
                {TODAY_PARTS.filter((p) => today[p.key] > 0).map((p, i) => (
                  <motion.span
                    key={p.key}
                    className="h-full first:rounded-l-full last:rounded-r-full"
                    style={{ background: p.fill, flexGrow: today[p.key], flexBasis: 0 }}
                    initial={reduce ? false : { scaleX: 0, originX: 0 }}
                    animate={seen ? { scaleX: 1 } : undefined}
                    transition={{ duration: 0.7, delay: 0.25 + i * 0.12, ease: DECK_EASE }}
                  />
                ))}
              </div>

              <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {TODAY_PARTS.map((p) => {
                  const on = todayFilter === p.key;
                  return (
                    <button
                      key={p.key}
                      type="button"
                      aria-pressed={on}
                      onClick={() => onToday(on ? null : p.key)}
                      className={`deck-focus flex items-center gap-2 rounded-xl px-3 py-2 text-left transition-colors ${
                        on
                          ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900"
                          : "bg-[var(--deck-well)] text-gray-700 hover:bg-gray-500/10 dark:text-gray-200"
                      }`}
                    >
                      <span className={`h-2 w-2 shrink-0 rounded-full ${p.dot}`} />
                      <span className="min-w-0 flex-1 truncate text-[12.5px] font-semibold">
                        {p.label}
                      </span>
                      <span className="text-[13px] font-bold tabular-nums">
                        {today[p.key]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </Card>
    </div>
  );
};

export default TeamOverview;
