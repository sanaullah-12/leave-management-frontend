import React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, useReducedMotion } from "framer-motion";
import {
  BoltIcon,
  BriefcaseIcon,
  HeartIcon,
  Square2StackIcon,
} from "@heroicons/react/24/outline";
import { leavesAPI } from "../../services/api";
import { apiErrorMessage } from "../../utils/apiError";
import { showErrorToast, showSuccessToast } from "../../utils/toastHelpers";
import type { LeaveRow } from "./leaveParts";

/**
 * A leave day the system recorded on its own, and the employee's account of it.
 *
 * The 2 PM rule records a working day with no punch, leave or work-from-home
 * request as leave. The person it charged says what happened here; an admin
 * approves (their reason replaces the recorded one, and the day becomes the
 * leave type they chose, or is removed if they were at work) or declines (the
 * day stays as recorded).
 */

export const OUTCOMES = [
  {
    key: "casual",
    label: "Casual leave",
    result: "casual leave",
    icon: Square2StackIcon,
  },
  { key: "sick", label: "Sick leave", result: "sick leave", icon: HeartIcon },
  {
    key: "emergency",
    label: "Emergency leave",
    result: "emergency leave",
    icon: BoltIcon,
  },
  {
    key: "worked",
    label: "I was at work",
    result: "no leave, the punch was missed",
    icon: BriefcaseIcon,
  },
] as const;

const outcomeOf = (key?: string) => OUTCOMES.find((o) => o.key === key);

const REFRESH = [
  "leaves",
  "recent-leaves",
  "leave-balance",
  "dashboard-stats",
  "employee-leave-requests",
  "calendar-leaves",
];

interface Props {
  leave: LeaveRow;
  isAdmin: boolean;
}

const AutoLeaveExplain: React.FC<Props> = ({ leave, isAdmin }) => {
  const reduce = useReducedMotion();
  const queryClient = useQueryClient();
  const [open, setOpen] = React.useState(false);
  const [outcome, setOutcome] = React.useState<string>("");
  const [note, setNote] = React.useState("");
  const [comment, setComment] = React.useState("");

  React.useEffect(() => {
    setOpen(false);
    setOutcome("");
    setNote("");
    setComment("");
  }, [leave._id]);

  const refresh = () =>
    REFRESH.forEach((k) => queryClient.invalidateQueries({ queryKey: [k] }));

  const send = useMutation({
    mutationFn: () =>
      leavesAPI.explainAutoLeave(leave._id, { outcome, note: note.trim() }),
    onSuccess: () => {
      showSuccessToast("New reason sent to your admin");
      setOpen(false);
      refresh();
    },
    onError: (error) =>
      showErrorToast(apiErrorMessage(error, "Could not send the explanation")),
  });

  const review = useMutation({
    mutationFn: (decision: "approved" | "rejected") =>
      leavesAPI.reviewExplanation(leave._id, {
        decision,
        comment: comment.trim(),
      }),
    onSuccess: (_res, decision) => {
      showSuccessToast(
        decision === "approved" ? "Reason approved" : "Reason declined",
      );
      refresh();
    },
    onError: (error) =>
      showErrorToast(apiErrorMessage(error, "Could not save the decision")),
  });

  if (!leave.isAutoMarked) return null;

  const ex = leave.explanation;
  const chosen = outcomeOf(ex?.outcome);
  const canExplain = !isAdmin && (!ex?.status || ex.status === "rejected");

  return (
    <motion.section
      initial={reduce ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-6 rounded-[22px] bg-[var(--deck-well)] p-4 sm:p-5"
    >
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-gray-500 dark:text-gray-400">
        Recorded automatically
      </p>
      <p className="mt-1.5 text-[13.5px] leading-relaxed text-gray-700 dark:text-gray-300">
        No punch, leave or work-from-home request was found for this day by the
        2:00 PM cutoff, so it was recorded as leave with an automatic reason.
        {!isAdmin &&
          !ex?.status &&
          " Write the real reason and your admin will approve it."}
      </p>

      {ex?.status && chosen && (
        <div className="mt-4 rounded-2xl bg-[var(--deck-card)] px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[13px] font-semibold text-gray-900 dark:text-white">
              {chosen.label}
            </span>
            <span
              className={`inline-flex h-6 items-center rounded-full px-2.5 text-[11.5px] font-semibold ${
                ex.status === "pending"
                  ? "bg-amber-50 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300"
                  : ex.status === "approved"
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300"
                    : "bg-rose-50 text-rose-700 dark:bg-rose-400/15 dark:text-rose-300"
              }`}
            >
              {ex.status === "pending"
                ? isAdmin
                  ? "Waiting on you"
                  : "Waiting for review"
                : ex.status === "approved"
                  ? "Approved"
                  : "Declined"}
            </span>
          </div>
          {ex.note && (
            <p className="mt-1.5 text-[13px] leading-relaxed text-gray-600 dark:text-gray-300">
              {ex.note}
            </p>
          )}
          {ex.status === "pending" && (
            <p className="mt-1.5 text-[12px] text-gray-500 dark:text-gray-400">
              {ex.outcome === "worked"
                ? "If approved, the leave is removed."
                : `If approved, this becomes the reason and the day is recorded as ${chosen.result}.`}
            </p>
          )}
          {ex.status !== "pending" && ex.reviewComment && (
            <p className="mt-1.5 text-[12.5px] text-gray-500 dark:text-gray-400">
              Admin note: {ex.reviewComment}
            </p>
          )}
        </div>
      )}

      {isAdmin && ex?.status === "pending" && (
        <div className="mt-4">
          <input
            value={comment}
            onChange={(e) => setComment(e.target.value.slice(0, 500))}
            placeholder="Note for the employee (optional)"
            aria-label="Note for the employee"
            className="h-11 w-full rounded-2xl bg-[var(--deck-card)] px-4 text-[13.5px] text-gray-900 outline-none ring-1 ring-inset ring-[var(--deck-line)] placeholder:text-gray-400 focus:ring-2 focus:ring-brand-500/50 dark:text-gray-100"
          />
          <div className="mt-3 flex gap-2.5">
            <button
              type="button"
              disabled={review.isPending}
              onClick={() => review.mutate("rejected")}
              className="h-11 flex-1 rounded-full text-[13.5px] font-semibold text-rose-600 ring-1 ring-inset ring-rose-200 transition-colors hover:bg-rose-50 disabled:opacity-60 dark:text-rose-400 dark:ring-rose-500/30 dark:hover:bg-rose-500/10"
            >
              Decline
            </button>
            <button
              type="button"
              disabled={review.isPending}
              onClick={() => review.mutate("approved")}
              className="h-11 flex-[2] rounded-full bg-emerald-600 text-[13.5px] font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
            >
              {review.isPending
                ? "Saving..."
                : `Approve as ${chosen?.result ?? "explained"}`}
            </button>
          </div>
        </div>
      )}

      {canExplain && !open && (
        <button
          type="button"
          onClick={() => {
            setOutcome(outcomeOf(leave.leaveType) ? leave.leaveType : "casual");
            setOpen(true);
          }}
          className="mt-4 h-11 w-full rounded-full bg-brand-600 text-[13.5px] font-semibold text-white transition-colors hover:bg-brand-700"
        >
          {ex?.status === "rejected"
            ? "Write the reason again"
            : "Write the reason"}
        </button>
      )}

      {canExplain && open && (
        <div className="mt-4">
          <p className="text-[12.5px] font-semibold text-gray-700 dark:text-gray-200">
            Your reason
          </p>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value.slice(0, 500))}
            rows={3}
            placeholder="For example: I had a fever and could not come in."
            aria-label="Reason"
            className="mt-2 block w-full resize-none rounded-2xl bg-[var(--deck-card)] px-4 py-3 text-[13.5px] leading-relaxed text-gray-900 outline-none ring-1 ring-inset ring-[var(--deck-line)] placeholder:text-gray-400 focus:ring-2 focus:ring-brand-500/50 dark:text-gray-100"
          />
          <p className="mt-4 text-[12.5px] font-semibold text-gray-700 dark:text-gray-200">
            Record the day as
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {OUTCOMES.map((o) => {
              const on = outcome === o.key;
              const Icon = o.icon;
              return (
                <button
                  key={o.key}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setOutcome(o.key)}
                  className={`flex items-center gap-2 rounded-2xl px-3 py-2.5 text-left text-[13px] font-semibold transition-colors ${
                    on
                      ? "bg-brand-600 text-white"
                      : "bg-[var(--deck-card)] text-gray-700 hover:bg-gray-500/10 dark:text-gray-200"
                  }`}
                >
                  <Icon className="h-4 w-4 flex-none" />
                  {o.label}
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex gap-2.5">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="h-11 flex-1 rounded-full text-[13.5px] font-semibold text-gray-600 ring-1 ring-inset ring-[var(--deck-line)] transition-colors hover:bg-gray-500/10 dark:text-gray-300"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!outcome || note.trim().length < 3 || send.isPending}
              onClick={() => send.mutate()}
              className="h-11 flex-[2] rounded-full bg-brand-600 text-[13.5px] font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-50"
            >
              {send.isPending ? "Sending..." : "Send to admin"}
            </button>
          </div>
        </div>
      )}
    </motion.section>
  );
};

export default AutoLeaveExplain;
