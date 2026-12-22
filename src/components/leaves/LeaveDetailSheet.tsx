import React from "react";
import AutoLeaveExplain from "./AutoLeaveExplain";
import { useQuery } from "@tanstack/react-query";
import { motion, useReducedMotion } from "framer-motion";
import { CheckIcon, DocumentTextIcon } from "@heroicons/react/24/outline";
import Modal from "../ui/Modal";
import Avatar from "../Avatar";
import { leavesAPI } from "../../services/api";
import LateHoursSummary from "../attendance/LateHoursSummary";
import { useLateHours } from "../../hooks/useLateHours";
import { type LeaveRow } from "./leaveParts";
import { Rail } from "./studio/LeaveBoard";
import {
  DAY,
  ago,
  dayStart,
  rangeText,
  shortDay,
  startsIn,
  statusOf,
  typeInk,
  typeLabel,
} from "./studio/studioParts";

/**
 * The full request on a phone, opened from a ticket in the mobile list.
 *
 * It reads like the desktop pass: a head washed in the decision's colour,
 * the days as one big figure, the run of days on the month, the journey so
 * far, then the reason and what a reviewer weighs before deciding.
 *
 * Sections render only when their data exists: an absent attachment or an
 * unreachable balance hides the block rather than showing an empty frame.
 */

interface Props {
  leave: LeaveRow | null;
  onClose: () => void;
  isAdmin: boolean;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
}

const Label: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="mb-2.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-gray-400 dark:text-gray-500">
    {children}
  </p>
);

const formatSize = (bytes?: number) => {
  if (!bytes) return null;
  return bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.round(bytes / 1024)} KB`;
};

const LeaveDetailSheet: React.FC<Props> = ({
  leave,
  onClose,
  isAdmin,
  onApprove,
  onReject,
}) => {
  const reduce = useReducedMotion();
  const employee =
    leave && typeof leave.employee === "object" ? leave.employee : null;
  const employeeId = employee?._id;

  const { data: balanceData } = useQuery({
    queryKey: ["leaveBalance", employeeId],
    queryFn: () => leavesAPI.getEmployeeLeaveBalance(employeeId as string),
    enabled: Boolean(leave && employeeId),
    staleTime: 60_000,
    retry: false,
  });

  /* Late hours are context for a reviewer, never deducted from leave. */
  const lateRange = React.useMemo(() => {
    const end = new Date();
    const start = new Date();
    start.setMonth(start.getMonth() - 3);
    const iso = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
        d.getDate(),
      ).padStart(2, "0")}`;
    return { startDate: iso(start), endDate: iso(end) };
  }, []);

  const employeeCode = employee?.employeeId;
  const lateHours = useLateHours(employeeCode, {
    startDate: lateRange.startDate,
    endDate: lateRange.endDate,
    enabled: Boolean(leave && employeeCode && isAdmin),
  });

  if (!leave) return null;

  const st = statusOf(leave.status);
  const ink = typeInk(leave.leaveType);
  const pending = leave.status === "pending";
  const reviewer =
    leave.reviewedBy && typeof leave.reviewedBy === "object"
      ? leave.reviewedBy.name
      : undefined;

  // The endpoint answers `balance`; older code read `balances`.
  const body = (balanceData as any)?.data;
  const typeBalance = (body?.balance || body?.balances)?.[leave.leaveType];
  const used = typeBalance?.used;
  const total = typeBalance?.total;
  const hasBalance =
    typeof used === "number" && typeof total === "number" && total > 0;
  const pct = hasBalance ? Math.min(100, Math.round((used / total) * 100)) : 0;

  const back = new Date(dayStart(leave.endDate) + DAY).toISOString();
  const journey = [
    {
      key: "asked",
      label: "Requested",
      when: shortDay(leave.appliedDate || leave.createdAt),
      done: true,
      ink: "rgb(var(--brand-600))",
    },
    {
      key: "decided",
      label: pending
        ? isAdmin
          ? "Waiting on you"
          : "Waiting for review"
        : st.label,
      when: pending
        ? startsIn(leave.startDate).text
        : `${reviewer ? `${reviewer}, ` : ""}${shortDay(leave.reviewedDate)}`,
      done: !pending,
      ink: st.ink,
    },
    ...(leave.status === "rejected"
      ? []
      : [
          {
            key: "start",
            label: "Leave starts",
            when: shortDay(leave.startDate),
            done:
              leave.status === "approved" &&
              dayStart(leave.startDate) <= dayStart(),
            ink,
          },
          {
            key: "back",
            label: "Back at work",
            when: shortDay(back),
            done: leave.status === "approved" && dayStart(back) <= dayStart(),
            ink,
          },
        ]),
  ];

  const rise = (i: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: {
            delay: 0.08 + i * 0.06,
            duration: 0.4,
            ease: [0.22, 1, 0.36, 1] as const,
          },
        };

  const attachments = leave.attachments || [];

  return (
    <Modal open={Boolean(leave)} onClose={onClose} size="md" hideClose>
      <div
        className="px-5 pb-5 pt-5 sm:px-6"
        style={{
          background: `linear-gradient(180deg, color-mix(in srgb, ${st.ink} 12%, transparent), transparent 220px)`,
        }}
      >
        <motion.div {...rise(0)} className="flex items-center gap-3">
          <Avatar
            src={employee?.profilePicture || undefined}
            name={employee?.name || "?"}
            size="md"
            className="h-11 w-11 flex-none ring-4 ring-[color:var(--deck-card)]"
          />
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-display text-[18px] font-bold tracking-[-0.02em] text-gray-900 dark:text-white">
              {employee?.name || "Leave request"}
            </h3>
            <p className="mt-0.5 truncate text-[12px] text-gray-500 dark:text-gray-400">
              {[
                employee?.employeeId,
                `Requested ${ago(leave.appliedDate || leave.createdAt)}`,
              ]
                .filter(Boolean)
                .join(" / ")}
            </p>
          </div>
          <motion.span
            initial={reduce ? false : { scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{
              type: "spring",
              stiffness: 500,
              damping: 20,
              delay: 0.15,
            }}
            className="inline-flex h-7 flex-none items-center rounded-full px-3 text-[11.5px] font-semibold text-white"
            style={{ background: st.ink }}
          >
            {st.label}
          </motion.span>
        </motion.div>

        <motion.div {...rise(1)} className="mt-5">
          <p className="font-display text-[38px] font-bold leading-none tracking-[-0.05em] text-gray-900 dark:text-white">
            {leave.totalDays}
            <span className="ml-2 text-[14px] font-semibold tracking-normal text-gray-500 dark:text-gray-400">
              {leave.totalDays === 1 ? "day" : "days"} of{" "}
              {typeLabel(leave.leaveType).toLowerCase()} leave
            </span>
          </p>
          <p className="mt-2 text-[13.5px] font-medium text-gray-600 dark:text-gray-300">
            {rangeText(leave.startDate, leave.endDate)}
          </p>
        </motion.div>

        <motion.div {...rise(2)} className="mt-4">
          <Rail leave={leave} />
        </motion.div>

        <motion.div {...rise(3)} className="mt-6">
          <Label>Journey</Label>
          <ol>
            {journey.map((j, i) => (
              <li key={j.key} className="relative flex gap-3 pb-3.5 last:pb-0">
                {i < journey.length - 1 && (
                  <span
                    className="absolute left-[7px] top-4 h-[calc(100%-8px)] w-[2px]"
                    style={{
                      background: journey[i + 1].done
                        ? j.ink
                        : "var(--deck-line)",
                    }}
                  />
                )}
                <motion.span
                  className="relative mt-0.5 grid h-4 w-4 flex-none place-items-center rounded-full"
                  style={{
                    background: j.done ? j.ink : "var(--deck-card)",
                    boxShadow: j.done
                      ? "none"
                      : `inset 0 0 0 2px ${j.key === "decided" ? "rgb(var(--warning-500))" : "var(--deck-line)"}`,
                  }}
                  initial={reduce ? false : { scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{
                    delay: 0.35 + i * 0.18,
                    type: "spring",
                    stiffness: 500,
                    damping: 20,
                  }}
                >
                  {j.done && (
                    <CheckIcon
                      className="h-2.5 w-2.5 text-white"
                      strokeWidth={3}
                    />
                  )}
                  {!j.done && j.key === "decided" && (
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-500" />
                  )}
                </motion.span>
                <div className="flex min-w-0 flex-1 items-baseline justify-between gap-3">
                  <span
                    className={`text-[13.5px] font-semibold ${
                      j.done || j.key === "decided"
                        ? "text-gray-900 dark:text-white"
                        : "text-gray-400"
                    }`}
                  >
                    {j.label}
                  </span>
                  <span className="truncate text-[12px] tabular-nums text-gray-500 dark:text-gray-400">
                    {j.when}
                  </span>
                </div>
              </li>
            ))}
          </ol>
        </motion.div>

        <motion.div {...rise(4)} className="mt-6">
          <Label>Reason</Label>
          <p className="whitespace-pre-line rounded-2xl bg-[var(--deck-well)] px-4 py-3 text-[14px] leading-relaxed text-gray-800 dark:text-gray-200">
            {leave.reason?.trim() || "No reason was given."}
          </p>
        </motion.div>

        {attachments.length > 0 && (
          <motion.div {...rise(5)} className="mt-5 space-y-2">
            {attachments.map((file, i) => (
              <div
                key={i}
                className="flex items-center gap-3 rounded-2xl px-3.5 py-3 ring-1 ring-inset ring-[var(--deck-edge)]"
              >
                <DocumentTextIcon className="h-[18px] w-[18px] shrink-0 text-gray-400" />
                <div className="min-w-0">
                  <span className="block truncate text-[13px] font-semibold text-gray-900 dark:text-gray-100">
                    {file.originalName || file.filename || "Attachment"}
                  </span>
                  {formatSize(file.size) && (
                    <small className="mt-0.5 block text-[11px] text-gray-400">
                      {formatSize(file.size)}
                    </small>
                  )}
                </div>
              </div>
            ))}
          </motion.div>
        )}

        {!pending && (
          <motion.div {...rise(5)} className="mt-6">
            <Label>
              {leave.status === "rejected"
                ? "Why it was declined"
                : "Reviewer note"}
            </Label>
            <p
              className="border-l-[3px] pl-3 text-[14px] leading-relaxed text-gray-700 dark:text-gray-300"
              style={{ borderColor: st.ink }}
            >
              {leave.reviewComments?.trim() ||
                (leave.status === "rejected"
                  ? "No reason was given."
                  : "No note was added.")}
            </p>
          </motion.div>
        )}

        {hasBalance && (
          <motion.div {...rise(6)} className="mt-6">
            <Label>{isAdmin ? "Before you decide" : "Your balance"}</Label>
            <div className="rounded-2xl p-3.5 ring-1 ring-inset ring-[var(--deck-edge)]">
              <div className="flex items-baseline justify-between">
                <span className="text-[13px] text-gray-500 dark:text-gray-400">
                  {typeLabel(leave.leaveType)} leave used this year
                </span>
                <b className="font-display text-[16px] font-bold tabular-nums text-gray-900 dark:text-gray-100">
                  {used}/{total}
                </b>
              </div>
              <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-[var(--deck-well)]">
                <motion.span
                  className="block h-full rounded-full"
                  style={{
                    background: pct >= 100 ? "rgb(var(--warning-500))" : ink,
                  }}
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{
                    delay: 0.5,
                    duration: 0.9,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                />
              </div>
              <p className="mt-2 text-[12px] text-gray-500 dark:text-gray-400">
                {pct >= 100
                  ? "The allowance for this type is already spent."
                  : `${total - used} of ${total} days still available.`}
              </p>
            </div>
          </motion.div>
        )}

        {isAdmin &&
          employeeCode &&
          (lateHours.isLoading || lateHours.summary) && (
            <motion.div {...rise(7)} className="mt-6">
              <Label>Late hours, last 3 months</Label>
              <LateHoursSummary
                summary={lateHours.summary}
                loading={lateHours.isLoading}
                compact
                showNote
              />
            </motion.div>
          )}

        <AutoLeaveExplain leave={leave} isAdmin={isAdmin} />

        {pending && !isAdmin && (
          <motion.p
            {...rise(7)}
            className="mt-6 rounded-2xl bg-amber-50 px-4 py-3 text-[13px] text-amber-800 dark:bg-amber-400/10 dark:text-amber-200"
          >
            HR has your request. You will be notified the moment it is decided.
          </motion.p>
        )}
      </div>

      {/* The sheet sits on the bottom edge, so the actions clear the home
          indicator as well as carrying their own padding. */}
      <div
        className="flex gap-2.5 border-t border-[var(--deck-line)] px-5 pt-4 sm:px-6"
        style={{
          paddingBottom: "calc(1rem + env(safe-area-inset-bottom, 0px))",
        }}
      >
        {isAdmin && pending ? (
          <>
            <button
              type="button"
              onClick={() => {
                onReject(leave._id);
                onClose();
              }}
              className="h-12 flex-1 rounded-full text-[14px] font-semibold text-rose-600 ring-1 ring-inset ring-rose-200 active:bg-rose-50 dark:text-rose-400 dark:ring-rose-500/30"
            >
              Decline
            </button>
            <button
              type="button"
              onClick={() => {
                onApprove(leave._id);
                onClose();
              }}
              className="relative h-12 flex-[1.6] overflow-hidden rounded-full bg-emerald-600 text-[14px] font-semibold text-white shadow-[0_16px_30px_-16px_rgb(5_150_105)] active:scale-[0.98]"
            >
              <span className="inline-flex items-center gap-2">
                <CheckIcon className="h-4 w-4" strokeWidth={2.5} />
                Approve {leave.totalDays}{" "}
                {leave.totalDays === 1 ? "day" : "days"}
              </span>
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="h-12 w-full rounded-full text-[14px] font-semibold text-gray-700 ring-1 ring-inset ring-[var(--deck-edge)] active:bg-[var(--deck-well)] dark:text-gray-200"
          >
            Close
          </button>
        )}
      </div>
    </Modal>
  );
};

export default LeaveDetailSheet;
