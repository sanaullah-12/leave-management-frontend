import React, { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowPathIcon,
  ChatBubbleLeftEllipsisIcon,
  ChevronRightIcon,
  ExclamationTriangleIcon,
  HomeIcon,
  MagnifyingGlassIcon,
} from "@heroicons/react/24/outline";
import {
  Card,
  CardHead,
  EmptyNote,
  Face,
  Shimmer,
} from "../dashboard/deck/primitives";
import { DECK_EASE } from "../dashboard/deck/motionKit";
import { formatPlannedWindow } from "../workFromHome/sessionFormat";
import type { WfhRequest, WfhStats } from "../../hooks/useWorkFromHome";
import {
  REQUEST_TONE,
  dateOf,
  employeeOf,
  isoDay,
  localIso,
  plural,
  rangeLabel,
} from "./wfhParts";

/**
 * Every request, as a timeline split at today: the days still to come above,
 * the ones already past below. The status filter carries the counts, so the
 * totals and the list they describe are one control rather than two.
 */

const FILTERS = [
  "all",
  "pending",
  "approved",
  "rejected",
  "cancelled",
] as const;
const PAGE = 10;

const RequestTimeline: React.FC<{
  requests: WfhRequest[];
  stats?: WfhStats;
  loading: boolean;
  status: string;
  onStatus: (status: string) => void;
  showEmployee: boolean;
  busyId: string | null;
  onOpen: (request: WfhRequest) => void;
  onCancel?: (request: WfhRequest) => void;
}> = ({
  requests,
  stats,
  loading,
  status,
  onStatus,
  showEmployee,
  busyId,
  onOpen,
  onCancel,
}) => {
  const reduce = useReducedMotion();
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE);
  const today = localIso();

  const filtered = requests.filter((r) => {
    if (!query.trim()) return true;
    const who = employeeOf(r);
    return `${who?.name || ""} ${who?.employeeId || ""} ${who?.department || ""} ${r.reason}`
      .toLowerCase()
      .includes(query.trim().toLowerCase());
  });
  const upcoming = filtered
    .filter((r) => isoDay(r.endDate) >= today)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  const past = filtered
    .filter((r) => isoDay(r.endDate) < today)
    .sort((a, b) => b.startDate.localeCompare(a.startDate));
  const ordered = [...upcoming, ...past].slice(0, shown);

  const countOf = (f: string) =>
    f === "all"
      ? stats?.total
      : (stats as unknown as Record<string, number> | undefined)?.[f];

  const groups = [
    { title: "Coming up", rows: ordered.filter((r) => upcoming.includes(r)) },
    { title: "Earlier", rows: ordered.filter((r) => past.includes(r)) },
  ].filter((g) => g.rows.length);

  let index = 0;

  return (
    <Card className="!h-auto !p-[26px]" label="Work from home requests">
      <CardHead
        title={showEmployee ? "All requests" : "My home days"}
        caption={
          showEmployee
            ? "Every request across the company"
            : "Everything you have asked for, and where it stands"
        }
      />

      <div className="mt-5 flex flex-wrap items-center gap-2.5">
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => {
            const on = status === f;
            const n = countOf(f);
            return (
              <button
                key={f}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  onStatus(f);
                  setShown(PAGE);
                }}
                className={`deck-focus relative inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold transition-colors ${
                  on
                    ? "text-white dark:text-gray-900"
                    : "bg-[var(--deck-well)] text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
                }`}
              >
                {on && (
                  <motion.span
                    layoutId="wfh-status-chip"
                    className="absolute inset-0 rounded-full bg-gray-900 dark:bg-white"
                    transition={{ type: "spring", stiffness: 480, damping: 36 }}
                  />
                )}
                <span className="relative">
                  {f === "all" ? "All" : REQUEST_TONE[f].label}
                </span>
                {n != null && (
                  <span
                    className={`relative tabular-nums ${
                      on ? "opacity-70" : "text-gray-400"
                    }`}
                  >
                    {n}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {showEmployee && (
          <label className="relative ml-auto flex h-9 w-full items-center sm:w-60">
            <MagnifyingGlassIcon className="pointer-events-none absolute left-3 h-4 w-4 text-gray-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find someone or a reason"
              className="deck-focus h-full w-full rounded-full border-0 bg-[var(--deck-well)] pl-9 pr-3 text-[13px] text-gray-800 placeholder:text-gray-400 focus:ring-0 dark:text-gray-100"
            />
          </label>
        )}
      </div>

      <div className="mt-5">
        {loading ? (
          <div className="space-y-2.5">
            {Array.from({ length: 4 }, (_, i) => (
              <Shimmer key={i} className="h-[76px] w-full" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyNote
            icon={HomeIcon}
            title="Nothing here yet"
            text={
              showEmployee
                ? "When someone requests a work from home day it will appear here."
                : "Plan a home day and its status will show here."
            }
          />
        ) : (
          <div className="space-y-6">
            {groups.map((g) => (
              <section key={g.title}>
                <div className="mb-2.5 flex items-center gap-3">
                  <span className="text-[12.5px] font-bold text-gray-900 dark:text-white">
                    {g.title}
                  </span>
                  <span className="h-px flex-1 bg-[var(--deck-line)]" />
                </div>
                <ul className="space-y-2">
                  <AnimatePresence initial={false}>
                    {g.rows.map((r) => {
                      const tone =
                        REQUEST_TONE[r.status] || REQUEST_TONE.pending;
                      const who = employeeOf(r);
                      const d = dateOf(r.startDate);
                      const i = index++;
                      const busy = busyId === r._id;
                      return (
                        <motion.li
                          key={r._id}
                          layout={!reduce}
                          initial={reduce ? false : { opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          transition={{
                            duration: 0.35,
                            delay: Math.min(i, 10) * 0.03,
                            ease: DECK_EASE,
                          }}
                          className="group flex items-stretch gap-3 rounded-[20px] bg-[var(--deck-well)] p-2.5 pr-3"
                        >
                          <button
                            type="button"
                            onClick={() => onOpen(r)}
                            className="deck-focus flex min-w-0 flex-1 items-center gap-3.5 rounded-2xl text-left"
                          >
                            <span
                              className="grid h-[54px] w-[50px] shrink-0 place-items-center rounded-2xl text-center"
                              style={{ background: tone.soft }}
                            >
                              <span>
                                <span
                                  className="block text-[10px] font-bold uppercase tracking-[0.08em]"
                                  style={{ color: tone.ink }}
                                >
                                  {d.toLocaleDateString(undefined, {
                                    month: "short",
                                  })}
                                </span>
                                <span className="block text-[20px] font-bold leading-none text-gray-900 dark:text-white">
                                  {d.getDate()}
                                </span>
                              </span>
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="flex min-w-0 items-center gap-2">
                                {showEmployee && (
                                  <Face
                                    name={who?.name || "?"}
                                    src={who?.profilePicture}
                                    size={20}
                                  />
                                )}
                                <span className="truncate text-[13.5px] font-semibold text-gray-900 dark:text-white">
                                  {showEmployee
                                    ? who?.name || "Unknown"
                                    : rangeLabel(r.startDate, r.endDate)}
                                </span>
                                {r.isBackdated && (
                                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10.5px] font-bold text-amber-700 dark:text-amber-300">
                                    <ExclamationTriangleIcon className="h-3 w-3" />
                                    Backdated
                                  </span>
                                )}
                              </span>
                              <span className="mt-0.5 block truncate text-[12px] text-gray-500 dark:text-gray-400">
                                {showEmployee
                                  ? `${rangeLabel(r.startDate, r.endDate)} - `
                                  : ""}
                                {plural(r.totalDays, "day")},{" "}
                                {formatPlannedWindow(
                                  r.plannedStartTime,
                                  r.plannedEndTime,
                                )}
                              </span>
                              <span className="mt-0.5 block truncate text-[12.5px] text-gray-700 dark:text-gray-200">
                                {r.reason}
                              </span>
                              {r.status !== "pending" && r.reviewComments && (
                                <span className="mt-1 flex items-center gap-1.5 truncate text-[11.5px] text-gray-500 dark:text-gray-400">
                                  <ChatBubbleLeftEllipsisIcon className="h-3.5 w-3.5 shrink-0" />
                                  <span className="truncate">
                                    {r.reviewComments}
                                  </span>
                                </span>
                              )}
                            </span>
                          </button>
                          <span className="flex shrink-0 flex-col items-end justify-between gap-2 py-1">
                            <span
                              className="inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-[11.5px] font-bold"
                              style={{ background: tone.soft, color: tone.ink }}
                            >
                              <span className="h-1.5 w-1.5 rounded-full bg-current" />
                              {tone.label}
                            </span>
                            {r.status === "pending" && onCancel ? (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => onCancel(r)}
                                className="deck-focus inline-flex h-7 items-center gap-1 rounded-full bg-[var(--deck-card)] px-2.5 text-[12px] font-semibold text-gray-600 hover:text-rose-600 disabled:opacity-50 dark:text-gray-300"
                              >
                                {busy && (
                                  <ArrowPathIcon className="h-3.5 w-3.5 animate-spin" />
                                )}
                                Withdraw
                              </button>
                            ) : (
                              <ChevronRightIcon className="h-4 w-4 text-gray-300 transition-transform group-hover:translate-x-0.5 dark:text-gray-600" />
                            )}
                          </span>
                        </motion.li>
                      );
                    })}
                  </AnimatePresence>
                </ul>
              </section>
            ))}
          </div>
        )}
        {filtered.length > shown && (
          <div className="mt-5 flex justify-center">
            <button
              type="button"
              onClick={() => setShown((n) => n + PAGE)}
              className="deck-focus h-9 rounded-full bg-[var(--deck-well)] px-4 text-[13px] font-semibold text-gray-700 hover:text-gray-900 dark:text-gray-200 dark:hover:text-white"
            >
              Show {Math.min(PAGE, filtered.length - shown)} more
            </button>
          </div>
        )}
      </div>
    </Card>
  );
};

export default RequestTimeline;
