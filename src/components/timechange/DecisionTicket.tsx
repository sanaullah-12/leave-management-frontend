import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowPathIcon,
  CheckCircleIcon,
  CheckIcon,
  ExclamationTriangleIcon,
  UserCircleIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import type { TimeChangeRequest } from "../../hooks/useTimeChanges";
import { Face } from "../dashboard/deck/primitives";
import { DECK_EASE } from "../dashboard/deck/motionKit";
import RewindTrack from "./RewindTrack";
import {
  OVERDUE_DAYS,
  dayText,
  daysSince,
  impactOf,
  span,
  waitedFor,
} from "./tcParts";

/**
 * One pending request, laid out as the decision it is.
 *
 * Who and which day, the timeline of what the machine read against what is
 * asked, what an approval would do to the day, and the reason in their own
 * words. The two buttons are the last thing on the card, under everything
 * that should be read first.
 */

const DecisionTicket: React.FC<{
  request: TimeChangeRequest;
  index: number;
  busy: boolean;
  /** The admin's own request: the server refuses it while another admin exists. */
  own: boolean;
  onApprove: () => void;
  onReject: () => void;
}> = ({ request, index, busy, own, onApprove, onReject }) => {
  const reduce = useReducedMotion();
  const impact = impactOf(request);
  const waited = daysSince(request.createdAt);
  const overdue = waited >= OVERDUE_DAYS;
  const name = request.employee?.name || `ID ${request.employeeCode}`;

  return (
    <motion.article
      layout={!reduce}
      initial={reduce ? false : { opacity: 0, y: 18, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={
        reduce
          ? { opacity: 0 }
          : { opacity: 0, scale: 0.92, y: -10, transition: { duration: 0.3 } }
      }
      transition={{
        duration: 0.5,
        delay: Math.min(index, 8) * 0.06,
        ease: DECK_EASE,
      }}
      className="deck-card relative flex h-full flex-col overflow-hidden !p-0"
    >
      <div className="flex flex-1 flex-col p-5">
        {/* Who, which day, and how long it has waited. */}
        <header className="flex items-center gap-3">
          <Face name={name} src={request.employee?.profilePicture} size={40} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14.5px] font-bold text-gray-900 dark:text-white">
              {name}
            </p>
            <p className="truncate text-[12.5px] text-gray-500 dark:text-gray-400">
              {dayText(request.date, {
                weekday: "short",
                month: "short",
                day: "numeric",
              })}
              {request.employee?.department
                ? ` - ${request.employee.department}`
                : ""}
            </p>
          </div>
          <span
            className="shrink-0 text-[11.5px] font-semibold"
            style={{
              color: overdue ? "var(--tc-warn-ink)" : "rgb(var(--gray-400))",
            }}
          >
            {waitedFor(request.createdAt)}
          </span>
        </header>

        <div className="mt-5">
          <RewindTrack impact={impact} delay={Math.min(index, 8) * 0.06} />
        </div>

        {/* What approving does to the day, in one line. */}
        <div className="mt-3 flex items-center justify-between gap-3">
          <span
            className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold"
            style={{
              color: impact.clears ? "var(--success)" : "var(--tc-warn-ink)",
            }}
            title={
              impact.clears
                ? undefined
                : "The time asked for is after the start time, so the day stays late"
            }
          >
            {impact.clears ? (
              <CheckCircleIcon className="h-4 w-4 shrink-0" />
            ) : (
              <ExclamationTriangleIcon className="h-4 w-4 shrink-0" />
            )}
            {impact.clears
              ? "Clears the late mark"
              : `Still ${span(impact.stillLate)} late if approved`}
          </span>
          <span className="text-[12.5px] font-bold tabular-nums text-gray-900 dark:text-white">
            -{span(impact.saved)}
          </span>
        </div>

        <p
          className="mt-3 line-clamp-2 text-[13px] leading-relaxed text-gray-600 dark:text-gray-300"
          title={request.reason}
        >
          {request.reason}
        </p>

        {own && (
          <p className="mt-2 flex items-center gap-1.5 text-[11.5px] text-gray-400">
            <UserCircleIcon className="h-3.5 w-3.5" />
            Your own request
          </p>
        )}

        <div className="mt-auto grid grid-cols-2 gap-2 pt-5">
          {busy ? (
            <span className="col-span-2 flex h-10 items-center justify-center gap-2 text-[13px] font-semibold text-gray-500">
              <ArrowPathIcon className="h-4 w-4 animate-spin" />
              Saving
            </span>
          ) : (
            <>
              <button
                type="button"
                onClick={onReject}
                className="deck-focus inline-flex h-10 items-center justify-center gap-1.5 rounded-full border text-[13px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40"
                style={{
                  color: "rgb(var(--danger-600))",
                  borderColor: "rgb(var(--danger-500) / 0.35)",
                }}
              >
                <XMarkIcon className="h-4 w-4" />
                Reject
              </button>
              <motion.button
                type="button"
                onClick={onApprove}
                whileTap={reduce ? undefined : { scale: 0.96 }}
                className="deck-focus inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-brand-600 text-[13px] font-semibold text-white shadow-[0_10px_22px_-12px_rgb(var(--brand-700))] transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <CheckIcon className="h-4 w-4" />
                Approve
              </motion.button>
            </>
          )}
        </div>
      </div>
    </motion.article>
  );
};

export default DecisionTicket;
