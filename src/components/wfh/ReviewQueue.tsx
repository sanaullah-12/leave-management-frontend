import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowPathIcon,
  CheckIcon,
  ExclamationTriangleIcon,
  InboxIcon,
  XMarkIcon,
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
import type { WfhRequest } from "../../hooks/useWorkFromHome";
import { dateOf, employeeOf, plural, rangeLabel } from "./wfhParts";

/**
 * Requests waiting for a decision, each a card with everything needed to
 * decide it: who, which days, the hours, why, and what they plan to do.
 * Backdated ones are marked, because approving one rewrites days already
 * recorded as absent. A decided card leaves the queue with a small exit.
 */

const DateBlock: React.FC<{ request: WfhRequest }> = ({ request }) => {
  const d = dateOf(request.startDate);
  return (
    <span className="grid h-[58px] w-[54px] shrink-0 place-items-center rounded-2xl bg-[var(--deck-card)] text-center">
      <span>
        <span className="block text-[10.5px] font-bold uppercase tracking-[0.08em] text-brand-600 dark:text-brand-300">
          {d.toLocaleDateString(undefined, { month: "short" })}
        </span>
        <span className="block text-[22px] font-bold leading-none text-gray-900 dark:text-white">
          {d.getDate()}
        </span>
      </span>
    </span>
  );
};

const ReviewQueue: React.FC<{
  requests: WfhRequest[];
  loading: boolean;
  busyId: string | null;
  onReview: (request: WfhRequest, next: "approved" | "rejected") => void;
  onOpen: (request: WfhRequest) => void;
}> = ({ requests, loading, busyId, onReview, onOpen }) => {
  const reduce = useReducedMotion();
  const pending = requests
    .filter((r) => r.status === "pending")
    .sort((a, b) => a.startDate.localeCompare(b.startDate));

  return (
    <Card className="!h-auto !p-[26px]" label="Requests to review">
      <CardHead
        title="Waiting for you"
        caption="Requests to approve or decline, soonest day first"
        action={
          pending.length > 0 && (
            <span className="grid h-7 min-w-7 place-items-center rounded-full bg-amber-500 px-2 text-[12.5px] font-bold text-white">
              {pending.length}
            </span>
          )
        }
      />
      <div className="mt-5">
        {loading ? (
          <div className="grid gap-3 lg:grid-cols-2">
            {Array.from({ length: 2 }, (_, i) => (
              <Shimmer key={i} className="h-[190px] w-full" />
            ))}
          </div>
        ) : pending.length === 0 ? (
          <EmptyNote
            icon={InboxIcon}
            title="All caught up"
            text="New work from home requests will land here."
          />
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            <AnimatePresence initial={false}>
              {pending.map((r, i) => {
                const who = employeeOf(r);
                const busy = busyId === r._id;
                return (
                  <motion.article
                    key={r._id}
                    layout={!reduce}
                    initial={reduce ? false : { opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{
                      duration: 0.4,
                      delay: Math.min(i, 8) * 0.05,
                      ease: DECK_EASE,
                    }}
                    className="flex flex-col rounded-[22px] bg-[var(--deck-well)] p-4"
                  >
                    <button
                      type="button"
                      onClick={() => onOpen(r)}
                      className="deck-focus flex items-start gap-3 rounded-2xl text-left"
                    >
                      <DateBlock request={r} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <Face
                            name={who?.name || "?"}
                            src={who?.profilePicture}
                            size={22}
                          />
                          <span className="truncate text-[14px] font-semibold text-gray-900 dark:text-white">
                            {who?.name || "Unknown"}
                          </span>
                        </span>
                        <span className="mt-1 block text-[12.5px] font-medium text-gray-700 dark:text-gray-200">
                          {rangeLabel(r.startDate, r.endDate)}
                          <span className="text-gray-400">
                            {" "}
                            - {plural(r.totalDays, "day")}
                          </span>
                        </span>
                        <span className="block text-[12px] text-gray-500 dark:text-gray-400">
                          {formatPlannedWindow(
                            r.plannedStartTime,
                            r.plannedEndTime,
                          )}
                        </span>
                      </span>
                    </button>

                    <p className="mt-3 line-clamp-2 text-[13px] leading-snug text-gray-700 dark:text-gray-200">
                      {r.reason}
                    </p>
                    {r.plannedTasks && r.plannedTasks.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {r.plannedTasks.slice(0, 3).map((t, k) => (
                          <span
                            key={`${t}-${k}`}
                            className="max-w-full truncate rounded-full bg-[var(--deck-card)] px-2.5 py-1 text-[11.5px] font-medium text-gray-600 dark:text-gray-300"
                          >
                            {t}
                          </span>
                        ))}
                        {r.plannedTasks.length > 3 && (
                          <span className="rounded-full px-1.5 py-1 text-[11.5px] text-gray-400">
                            +{r.plannedTasks.length - 3}
                          </span>
                        )}
                      </div>
                    )}
                    {r.isBackdated && (
                      <p className="mt-2.5 flex items-start gap-1.5 rounded-xl bg-amber-50 px-3 py-2 text-[11.5px] text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
                        <ExclamationTriangleIcon className="mt-px h-3.5 w-3.5 shrink-0" />
                        Backdated. Approving it changes those days from absent
                        to work from home.
                      </p>
                    )}

                    <div className="mt-auto grid grid-cols-2 gap-2 pt-4">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onReview(r, "rejected")}
                        className="deck-focus inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-[var(--deck-card)] text-[13px] font-semibold text-rose-600 transition-colors hover:bg-rose-50 disabled:opacity-50 dark:text-rose-300 dark:hover:bg-rose-500/10"
                      >
                        <XMarkIcon className="h-4 w-4" />
                        Decline
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onReview(r, "approved")}
                        className="deck-focus inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-brand-600 text-[13px] font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-50"
                      >
                        {busy ? (
                          <ArrowPathIcon className="h-4 w-4 animate-spin" />
                        ) : (
                          <CheckIcon className="h-4 w-4" />
                        )}
                        Approve
                      </button>
                    </div>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </Card>
  );
};

export default ReviewQueue;
