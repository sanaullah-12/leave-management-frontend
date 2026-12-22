import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRightIcon,
  CheckBadgeIcon,
  ClockIcon,
  PencilSquareIcon,
} from "@heroicons/react/24/outline";
import type { LateEntry } from "../../hooks/useLateHours";
import type { TimeChangeRequest } from "../../hooks/useTimeChanges";
import {
  Card,
  CardHead,
  EmptyNote,
  Shimmer,
} from "../dashboard/deck/primitives";
import { DECK_EASE } from "../dashboard/deck/motionKit";
import {
  MAX_AGE_DAYS,
  useLateDayTimeChange,
  withinRequestWindow,
} from "../attendance/TimeChangeAction";
import { clockText, daysLeftFor, dayText, minutesOf, span } from "./tcParts";

/**
 * The employee's late days, ordered by what needs doing.
 *
 * A late day can be asked about for a limited window, so the days that can
 * still be fixed come first, the ones closing soonest at the top, each with a
 * ring counting down what is left of its window. Days already asked about or
 * corrected follow, so the whole loop is on one card.
 */

type Kind = "fix" | "waiting" | "corrected" | "closed";

const KINDS: { key: Kind; label: string }[] = [
  { key: "fix", label: "To fix" },
  { key: "waiting", label: "Waiting" },
  { key: "corrected", label: "Corrected" },
];

const asLateDay = (entry: LateEntry) => ({
  date: entry.date,
  dateDisplay: entry.dateDisplay,
  isLate: entry.isLate,
  arrival: entry.punchIn,
  lateMinutes: entry.lateMinutes,
  cutoffTime: entry.officeCutoff,
  corrected: entry.timeCorrected,
  machineCheckInDisplay: entry.machineCheckInDisplay,
});

/** The days left of a request window, as a ring. */
const WindowRing: React.FC<{ left: number }> = ({ left }) => {
  const reduce = useReducedMotion();
  const share = Math.max(0, Math.min(1, left / MAX_AGE_DAYS));
  const ink =
    left <= 3
      ? "rgb(var(--danger-500))"
      : left <= 7
        ? "rgb(var(--warning-500))"
        : "rgb(var(--brand-500))";
  const r = 19;
  const c = 2 * Math.PI * r;
  return (
    <span
      className="relative grid h-12 w-12 shrink-0 place-items-center"
      title={`${left} days left to ask`}
    >
      <svg viewBox="0 0 48 48" className="absolute inset-0 -rotate-90">
        <circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          stroke="var(--deck-line)"
          strokeWidth="4"
        />
        <motion.circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          stroke={ink}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={reduce ? false : { strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - share) }}
          transition={{ duration: reduce ? 0 : 1, delay: 0.2, ease: DECK_EASE }}
        />
      </svg>
      <span className="text-center leading-none">
        <span
          className="block text-[13px] font-bold tabular-nums"
          style={{ color: ink }}
        >
          {left}d
        </span>
        <span className="block text-[8.5px] font-semibold uppercase tracking-wide text-gray-400">
          left
        </span>
      </span>
    </span>
  );
};

const FixCard: React.FC<{ entry: LateEntry; kind: Kind; index: number }> = ({
  entry,
  kind,
  index,
}) => {
  const reduce = useReducedMotion();
  const { state, request, open, hint } = useLateDayTimeChange(asLateDay(entry));
  const left = daysLeftFor(entry.date);
  const urgent = kind === "fix" && left <= 7;
  const inAt = minutesOf(entry.punchIn);
  const due = minutesOf(entry.officeCutoff);
  const asked = minutesOf(request?.requestedTime);

  return (
    <motion.li
      layout={!reduce}
      initial={reduce ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{
        duration: 0.45,
        delay: Math.min(index, 9) * 0.04,
        ease: DECK_EASE,
      }}
      className={`relative flex flex-col rounded-[22px] bg-[var(--deck-well)] p-4 ${
        kind === "corrected" || kind === "closed" ? "opacity-80" : ""
      }`}
      style={
        urgent
          ? { boxShadow: "inset 0 0 0 1.5px rgb(var(--warning-500) / 0.6)" }
          : undefined
      }
    >
      <div className="flex items-start gap-3">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[var(--deck-card)] text-center leading-none shadow-sm">
          <span>
            <span className="block text-[17px] font-bold text-gray-900 dark:text-white">
              {dayText(entry.date, { day: "numeric" })}
            </span>
            <span className="mt-0.5 block text-[9.5px] font-bold uppercase tracking-wide text-gray-400">
              {dayText(entry.date, { month: "short" })}
            </span>
          </span>
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-bold text-gray-900 dark:text-white">
            {dayText(entry.date, { weekday: "long" })}
          </p>
          <p className="mt-0.5 text-[12px] tabular-nums text-gray-500 dark:text-gray-400">
            {kind === "corrected" && entry.machineCheckInDisplay ? (
              <>
                <span className="line-through">
                  {entry.machineCheckInDisplay}
                </span>{" "}
                <ArrowRightIcon className="inline h-3 w-3" />{" "}
                {entry.punchInDisplay}
              </>
            ) : (
              <>
                in {inAt != null ? clockText(inAt) : entry.punchInDisplay}, due{" "}
                {due != null ? clockText(due) : entry.officeCutoff}
              </>
            )}
          </p>
        </div>
        {kind === "fix" ? (
          <WindowRing left={left} />
        ) : (
          entry.lateMinutes > 0 && (
            <span
              className="rounded-full px-2.5 py-1 font-mono text-[12px] font-bold tabular-nums"
              style={{
                color: "rgb(var(--danger-500))",
                background: "rgb(var(--danger-500) / 0.1)",
              }}
            >
              +{span(entry.lateMinutes)}
            </span>
          )
        )}
      </div>

      {kind === "fix" && (
        <p className="mt-3 flex items-baseline gap-2">
          <span
            className="font-mono text-[22px] font-bold leading-none tabular-nums"
            style={{ color: "rgb(var(--danger-500))" }}
          >
            +{span(entry.lateMinutes)}
          </span>
          <span className="text-[12px] text-gray-500 dark:text-gray-400">
            counted late
          </span>
        </p>
      )}

      {hint && kind === "fix" && (
        <p
          className="mt-2 line-clamp-2 text-[11.5px] font-medium"
          style={{ color: "rgb(var(--danger-600))" }}
        >
          {hint}
        </p>
      )}

      <div className="mt-auto pt-3">
        {state === "requestable" ? (
          <motion.button
            type="button"
            onClick={open}
            whileTap={reduce ? undefined : { scale: 0.97 }}
            className="deck-focus inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full bg-brand-600 text-[13px] font-semibold text-white transition-colors hover:bg-brand-700"
          >
            <PencilSquareIcon className="h-4 w-4" />
            {hint ? "Ask again" : "Request a change"}
          </motion.button>
        ) : state === "pending" ? (
          <p
            className="flex h-9 items-center justify-center gap-1.5 rounded-full text-[12.5px] font-semibold"
            style={{
              color: "var(--tc-warn-ink)",
              background: "rgb(var(--warning-500) / 0.14)",
            }}
          >
            <ClockIcon className="h-4 w-4" />
            Waiting{asked != null ? `, asked for ${clockText(asked)}` : ""}
          </p>
        ) : state === "corrected" ? (
          <p
            className="flex h-9 items-center justify-center gap-1.5 rounded-full text-[12.5px] font-semibold"
            style={{
              color: "var(--success)",
              background: "color-mix(in srgb, var(--success) 12%, transparent)",
            }}
          >
            <CheckBadgeIcon className="h-4 w-4" />
            Corrected
            {asked != null ? ` to ${clockText(asked)}` : ""}
          </p>
        ) : (
          <p className="flex h-9 items-center justify-center rounded-full text-[12px] font-medium text-gray-400">
            Request window closed
          </p>
        )}
      </div>
    </motion.li>
  );
};

const FIRST = 8;

const FixList: React.FC<{
  entries: LateEntry[];
  requests: TimeChangeRequest[];
  loading: boolean;
  linked: boolean;
}> = ({ entries, requests, loading, linked }) => {
  const [kind, setKind] = React.useState<Kind>("fix");
  const [all, setAll] = React.useState(false);

  const kindOf = React.useCallback(
    (e: LateEntry): Kind => {
      const latest = requests.find(
        (r) => r.date === e.date && r.status !== "cancelled",
      );
      if (e.timeCorrected || latest?.status === "approved") return "corrected";
      if (latest?.status === "pending") return "waiting";
      if (e.lateMinutes > 0 && withinRequestWindow(e.date)) return "fix";
      return "closed";
    },
    [requests],
  );

  const sorted = entries
    .map((e) => ({ e, k: kindOf(e) }))
    .sort((a, b) => daysLeftFor(a.e.date) - daysLeftFor(b.e.date));
  const count = (k: Kind) => sorted.filter((x) => x.k === k).length;
  const list = sorted.filter(
    (x) => x.k === kind || (kind === "corrected" && x.k === "closed"),
  );
  const shown = all ? list : list.slice(0, FIRST);

  React.useEffect(() => setAll(false), [kind]);

  return (
    <Card className="!h-auto !p-[26px]">
      <CardHead
        title="Your late days"
        caption={`Every late arrival from the last ${MAX_AGE_DAYS} days. The ring shows how long each one can still be asked about.`}
      />
      <div className="mt-5 flex flex-wrap gap-1.5">
        {KINDS.map((k) => {
          const on = kind === k.key;
          return (
            <button
              key={k.key}
              type="button"
              aria-pressed={on}
              onClick={() => setKind(k.key)}
              className={`deck-focus relative inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-semibold transition-colors ${
                on
                  ? "text-white"
                  : "bg-[var(--deck-well)] text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
              }`}
            >
              {on && (
                <motion.span
                  layoutId="tc-fix-chip"
                  className="absolute inset-0 rounded-full bg-gray-900 dark:bg-white/15"
                  transition={{ type: "spring", stiffness: 480, damping: 36 }}
                />
              )}
              <span className="relative">{k.label}</span>
              <span
                className={`relative tabular-nums ${on ? "text-white/75" : "text-gray-400"}`}
              >
                {loading
                  ? "-"
                  : count(k.key) +
                    (k.key === "corrected" ? count("closed") : 0)}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-5">
        {loading ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <Shimmer key={i} className="h-44 w-full" />
            ))}
          </div>
        ) : list.length === 0 ? (
          <EmptyNote
            icon={CheckBadgeIcon}
            title={
              !linked
                ? "No device ID linked"
                : kind === "fix"
                  ? "Nothing left to fix"
                  : kind === "waiting"
                    ? "Nothing waiting"
                    : "Nothing corrected yet"
            }
            text={
              !linked
                ? "Your account is not linked to a device ID yet, so there are no check-ins to show."
                : kind === "fix"
                  ? `Every late day from the last ${MAX_AGE_DAYS} days has been asked about, or there were none.`
                  : "Requests you raise show up here until they are decided."
            }
          />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <AnimatePresence initial={false}>
              {shown.map((x, i) => (
                <FixCard key={x.e.date} entry={x.e} kind={x.k} index={i} />
              ))}
            </AnimatePresence>
          </ul>
        )}
        {list.length > FIRST && (
          <div className="mt-4 flex justify-center">
            <button
              type="button"
              onClick={() => setAll((v) => !v)}
              className="deck-focus h-9 rounded-full bg-[var(--deck-well)] px-4 text-[13px] font-semibold text-gray-700 hover:text-gray-900 dark:text-gray-200 dark:hover:text-white"
            >
              {all ? "Show fewer" : `Show all ${list.length}`}
            </button>
          </div>
        )}
      </div>
    </Card>
  );
};

export default FixList;
