import React from "react";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from "framer-motion";
import {
  ChatBubbleBottomCenterTextIcon,
  CheckIcon,
  ChevronDownIcon,
  ClockIcon,
  PaperClipIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import type { LeaveRow } from "../leaves/leaveParts";
import { Card, Shimmer } from "../dashboard/deck/primitives";
import { DECK_EASE } from "../dashboard/deck/motionKit";
import {
  ago,
  dayStart,
  rangeText,
  shortDay,
  startsIn,
  statusOf,
  typeInk,
  typeLabel,
} from "../leaves/studio/studioParts";
import {
  MONTHS_LONG,
  byStartDesc,
  isOngoing,
  monthOf,
  reviewerOf,
  soft,
  type StatusKey,
} from "./activityParts";

/**
 * Every request of the year as a journey down a line: grouped by month, each
 * stop marked by its outcome. A stop opens in place to show the reason, the
 * manager's note and the three steps the request went through.
 */

interface Props {
  leaves: LeaveRow[];
  loading: boolean;
  year: number;
  month: number | null;
  openId: string | null;
  onOpen: (id: string | null) => void;
  onApply: () => void;
}

const TABS: { key: StatusKey; label: string }[] = [
  { key: "", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Declined" },
];

const StatusIcon: React.FC<{ status: string; className?: string }> = ({
  status,
  className = "h-3.5 w-3.5",
}) =>
  status === "approved" ? (
    <CheckIcon className={className} strokeWidth={2.4} />
  ) : status === "rejected" ? (
    <XMarkIcon className={className} strokeWidth={2.4} />
  ) : (
    <ClockIcon className={className} strokeWidth={2.2} />
  );

/** Submitted, reviewed, decided - with the pending step breathing. */
const Steps: React.FC<{ leave: LeaveRow }> = ({ leave }) => {
  const reduce = useReducedMotion();
  const st = statusOf(leave.status);
  const pending = leave.status === "pending";
  const steps = [
    {
      label: "Submitted",
      note: shortDay(leave.appliedDate || leave.createdAt),
      done: true,
    },
    {
      label: "In review",
      note: pending ? "With your manager" : reviewerOf(leave) || "Manager",
      done: !pending,
      live: pending,
    },
    {
      label: pending ? "Decision" : st.label,
      note: pending
        ? "Waiting"
        : shortDay(leave.reviewedDate) !== "-"
          ? shortDay(leave.reviewedDate)
          : "Done",
      done: !pending,
    },
  ];
  const last = pending ? "rgb(var(--gray-300))" : st.ink;

  return (
    <ol className="relative grid grid-cols-3">
      <span className="absolute left-[16.6%] right-[16.6%] top-[13px] h-[3px] rounded-full bg-gray-200 dark:bg-white/10" />
      <motion.span
        className="absolute left-[16.6%] top-[13px] h-[3px] rounded-full"
        style={{ background: pending ? "rgb(var(--warning-500))" : st.ink }}
        initial={reduce ? false : { width: 0 }}
        animate={{ width: pending ? "33.3%" : "66.6%" }}
        transition={{ delay: 0.15, duration: 0.8, ease: DECK_EASE }}
      />
      {steps.map((s, i) => {
        const ink =
          i === 2
            ? last
            : i === 1 && pending
              ? "rgb(var(--warning-500))"
              : st.ink;
        return (
          <li
            key={s.label}
            className="relative flex flex-col items-center text-center"
          >
            <motion.span
              initial={reduce ? false : { scale: 0 }}
              animate={{ scale: 1 }}
              transition={{
                delay: 0.2 + i * 0.18,
                type: "spring",
                stiffness: 420,
                damping: 20,
              }}
              className="relative grid h-7 w-7 place-items-center rounded-full text-white"
              style={{
                background: s.done || s.live ? ink : "var(--deck-card)",
                boxShadow:
                  s.done || s.live
                    ? undefined
                    : "inset 0 0 0 2px rgb(var(--gray-300))",
              }}
            >
              {s.live && !reduce && (
                <motion.span
                  className="absolute inset-0 rounded-full"
                  style={{ background: ink }}
                  animate={{ scale: [1, 1.7], opacity: [0.5, 0] }}
                  transition={{
                    duration: 1.6,
                    repeat: Infinity,
                    ease: "easeOut",
                  }}
                />
              )}
              {i === 2 && !pending ? (
                <StatusIcon status={leave.status} />
              ) : s.live ? (
                <ClockIcon className="relative h-3.5 w-3.5" strokeWidth={2.2} />
              ) : s.done ? (
                <CheckIcon className="h-3.5 w-3.5" strokeWidth={2.4} />
              ) : null}
            </motion.span>
            <span className="mt-2 text-[12px] font-semibold text-gray-800 dark:text-gray-100">
              {s.label}
            </span>
            <span className="truncate text-[11px] text-gray-500 dark:text-gray-400">
              {s.note}
            </span>
          </li>
        );
      })}
    </ol>
  );
};

const Stop: React.FC<{
  leave: LeaveRow;
  open: boolean;
  onToggle: () => void;
  index: number;
}> = ({ leave, open, onToggle, index }) => {
  const reduce = useReducedMotion();
  const ink = typeInk(leave.leaveType);
  const st = statusOf(leave.status);
  const d = new Date(leave.startDate);
  const future = dayStart(leave.startDate) > dayStart();
  const now = isOngoing(leave);
  const files = leave.attachments?.length || 0;
  const when = now
    ? "On leave now"
    : future && leave.status !== "rejected"
      ? startsIn(leave.startDate).text
      : `Applied ${ago(leave.appliedDate || leave.createdAt)}`;

  return (
    <motion.li
      layout={reduce ? false : "position"}
      initial={reduce ? false : { opacity: 0, x: -14 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 14, transition: { duration: 0.2 } }}
      transition={{
        delay: Math.min(index, 8) * 0.05,
        duration: 0.45,
        ease: DECK_EASE,
      }}
      className="relative pl-9 sm:pl-11"
    >
      <span
        className="absolute left-[3px] top-5 z-[1] grid h-[22px] w-[22px] place-items-center rounded-full text-white ring-4 ring-[var(--deck-card)] sm:left-[7px]"
        style={{ background: st.ink }}
      >
        <StatusIcon status={leave.status} className="h-3 w-3" />
      </span>

      <div
        className={`overflow-hidden rounded-[22px] border transition-all duration-300 ${
          open
            ? "border-transparent bg-[var(--deck-well)] shadow-[0_18px_40px_-24px_rgb(0_0_0/0.35)]"
            : "border-[var(--deck-line)] bg-[var(--deck-card)] hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-22px_rgb(0_0_0/0.35)]"
        }`}
        style={
          open ? { boxShadow: `inset 0 0 0 1.5px ${soft(ink, 40)}` } : undefined
        }
      >
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="deck-focus flex w-full items-center gap-3 p-3 text-left sm:gap-4 sm:p-3.5"
        >
          <span
            className="flex h-[56px] w-[52px] shrink-0 flex-col items-center justify-center rounded-2xl"
            style={{ background: soft(ink, 13), color: ink }}
          >
            <span className="text-[10.5px] font-bold uppercase tracking-wide">
              {MONTHS_LONG[d.getMonth()].slice(0, 3)}
            </span>
            <span className="font-display text-[21px] font-extrabold leading-none tabular-nums">
              {d.getDate()}
            </span>
          </span>

          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-display text-[15px] font-bold text-gray-900 dark:text-white">
                {typeLabel(leave.leaveType)} leave
              </span>
              <span
                className="inline-flex h-[22px] items-center rounded-full px-2 text-[11px] font-semibold"
                style={{ background: soft(st.ink, 14), color: st.ink }}
              >
                {st.label}
              </span>
            </span>
            <span className="mt-0.5 block truncate text-[12.5px] text-gray-500 dark:text-gray-400">
              {rangeText(leave.startDate, leave.endDate)} - {leave.totalDays}{" "}
              {leave.totalDays === 1 ? "day" : "days"}
              <span className="hidden sm:inline"> - {when}</span>
            </span>
          </span>

          <span className="hidden shrink-0 items-center gap-2 text-gray-400 sm:flex">
            {files > 0 && <PaperClipIcon className="h-4 w-4" />}
            {leave.reviewComments && (
              <ChatBubbleBottomCenterTextIcon className="h-4 w-4" />
            )}
          </span>
          <motion.span
            animate={{ rotate: open ? 180 : 0 }}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-gray-400"
          >
            <ChevronDownIcon className="h-4 w-4" />
          </motion.span>
        </button>

        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              key="body"
              initial={reduce ? false : { height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.4, ease: DECK_EASE }}
            >
              <div className="space-y-4 px-3 pb-4 sm:px-4">
                <div className="h-px bg-[var(--deck-line)]" />
                <Steps leave={leave} />

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl bg-[var(--deck-card)] p-3.5 ring-1 ring-inset ring-[var(--deck-line)]">
                    <p className="text-[11.5px] font-semibold text-gray-500 dark:text-gray-400">
                      Your reason
                    </p>
                    <p className="mt-1 text-[13.5px] leading-relaxed text-gray-800 dark:text-gray-100">
                      {leave.reason || "No reason given."}
                    </p>
                  </div>
                  <div
                    className="rounded-2xl p-3.5"
                    style={{
                      background: leave.reviewComments
                        ? soft(st.ink, 9)
                        : "var(--deck-card)",
                      boxShadow: `inset 0 0 0 1px ${leave.reviewComments ? soft(st.ink, 30) : "var(--deck-line)"}`,
                    }}
                  >
                    <p className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-gray-500 dark:text-gray-400">
                      <ChatBubbleBottomCenterTextIcon className="h-3.5 w-3.5" />
                      {reviewerOf(leave)
                        ? `Note from ${reviewerOf(leave)}`
                        : "Manager's note"}
                    </p>
                    <p className="mt-1 text-[13.5px] leading-relaxed text-gray-800 dark:text-gray-100">
                      {leave.reviewComments ||
                        (leave.status === "pending"
                          ? "No note yet. You'll hear back once it's reviewed."
                          : "No note was left.")}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-gray-500 dark:text-gray-400">
                  <span>
                    Applied {shortDay(leave.appliedDate || leave.createdAt)}
                  </span>
                  {!when.startsWith("Applied") && (
                    <span className="sm:hidden">{when}</span>
                  )}
                  {files > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <PaperClipIcon className="h-3.5 w-3.5" />
                      {files} {files === 1 ? "attachment" : "attachments"}
                    </span>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.li>
  );
};

const ActivityFeed: React.FC<Props> = ({
  leaves,
  loading,
  year,
  month,
  openId,
  onOpen,
  onApply,
}) => {
  const reduce = useReducedMotion();
  const [status, setStatus] = React.useState<StatusKey>("");

  const inMonth =
    month === null ? leaves : leaves.filter((l) => monthOf(l) === month);
  const counts: Record<string, number> = {
    "": inMonth.length,
    pending: inMonth.filter((l) => l.status === "pending").length,
    approved: inMonth.filter((l) => l.status === "approved").length,
    rejected: inMonth.filter((l) => l.status === "rejected").length,
  };
  const shown = (status ? inMonth.filter((l) => l.status === status) : inMonth)
    .slice()
    .sort(byStartDesc);

  const groups: { m: number; rows: LeaveRow[] }[] = [];
  shown.forEach((l) => {
    const m = monthOf(l);
    const g = groups[groups.length - 1];
    if (g && g.m === m) g.rows.push(l);
    else groups.push({ m, rows: [l] });
  });

  return (
    <Card className="!h-auto">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-[17px] font-bold text-gray-900 dark:text-white">
            Request journey
          </h2>
          <p className="mt-0.5 text-[13px] text-gray-500 dark:text-gray-400">
            {month === null ? year : `${MONTHS_LONG[month]} ${year}`} - tap a
            request to see every step.
          </p>
        </div>
        <LayoutGroup id="activity-tabs">
          <div
            role="tablist"
            aria-label="Filter by status"
            className="-mx-1 flex gap-1 overflow-x-auto rounded-full bg-[var(--deck-well)] p-1 sm:mx-0"
          >
            {TABS.map((t) => {
              const active = status === t.key;
              return (
                <button
                  key={t.key || "all"}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setStatus(t.key)}
                  className={`deck-focus relative inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[12.5px] sm:px-3 font-semibold transition-colors ${
                    active
                      ? "text-gray-900 dark:text-white"
                      : "text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-100"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="activity-tab-pill"
                      className="absolute inset-0 rounded-full bg-[var(--deck-card)] shadow-[0_4px_14px_-6px_rgb(0_0_0/0.3)] ring-1 ring-inset ring-[var(--deck-edge)]"
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 34,
                      }}
                    />
                  )}
                  <span className="relative">{t.label}</span>
                  <span
                    className={`relative min-w-[18px] rounded-full px-1 text-center text-[11px] tabular-nums ${
                      active ? "" : "hidden sm:inline-block"
                    } ${
                      active
                        ? "bg-brand-500/15 text-brand-700 dark:text-brand-300"
                        : "bg-gray-500/10"
                    }`}
                  >
                    {counts[t.key]}
                  </span>
                </button>
              );
            })}
          </div>
        </LayoutGroup>
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <Shimmer key={i} className="h-[84px] w-full rounded-[22px]" />
            ))}
          </div>
        ) : groups.length === 0 ? (
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center rounded-[24px] border border-dashed border-[var(--deck-line)] px-6 py-12 text-center"
          >
            <motion.span
              animate={reduce ? undefined : { y: [0, -6, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
              className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-500/10 text-brand-600 dark:text-brand-400"
            >
              <ClockIcon className="h-6 w-6" />
            </motion.span>
            <p className="mt-4 font-display text-[16px] font-bold text-gray-900 dark:text-white">
              {status
                ? `No ${statusOf(status).label.toLowerCase()} requests here`
                : "No requests here yet"}
            </p>
            <p className="mt-1 max-w-sm text-[13px] text-gray-500 dark:text-gray-400">
              {status || month !== null
                ? "Try another filter, or clear the month above."
                : "When you apply for leave, each request appears here with every step it goes through."}
            </p>
            {!status && month === null && (
              <button
                type="button"
                onClick={onApply}
                className="deck-focus mt-5 inline-flex h-9 items-center rounded-full bg-brand-600 px-4 text-[13px] font-semibold text-white transition-transform hover:-translate-y-0.5"
              >
                Apply for leave
              </button>
            )}
          </motion.div>
        ) : (
          <div className="relative">
            <span
              aria-hidden
              className="absolute bottom-4 left-[13px] top-2 w-[2px] rounded-full sm:left-[17px]"
              style={{
                background:
                  "linear-gradient(to bottom, rgb(var(--brand-500) / 0.5), var(--deck-line) 70%, transparent)",
              }}
            />
            <AnimatePresence mode="popLayout" initial={false}>
              {groups.map((g, gi) => (
                <motion.div
                  key={`${status}-${g.m}`}
                  layout={reduce ? false : "position"}
                  initial={reduce ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className={gi ? "mt-6" : ""}
                >
                  <div className="relative mb-3 flex items-center gap-3 pl-9 sm:pl-11">
                    <span className="absolute left-[9px] top-1/2 h-[10px] w-[10px] -translate-y-1/2 rounded-full bg-[var(--deck-card)] ring-2 ring-brand-500/60 sm:left-[13px]" />
                    <span className="text-[12.5px] font-bold uppercase tracking-[0.08em] text-gray-500 dark:text-gray-400">
                      {MONTHS_LONG[g.m]}
                    </span>
                    <span className="h-px flex-1 bg-[var(--deck-line)]" />
                    <span className="text-[11.5px] font-medium text-gray-400">
                      {(() => {
                        const n = g.rows.reduce(
                          (a, l) => a + (l.totalDays || 0),
                          0,
                        );
                        return `${n} ${n === 1 ? "day" : "days"}`;
                      })()}
                    </span>
                  </div>
                  <ul className="space-y-2.5">
                    {g.rows.map((l, i) => (
                      <Stop
                        key={l._id}
                        leave={l}
                        index={i}
                        open={openId === l._id}
                        onToggle={() => onOpen(openId === l._id ? null : l._id)}
                      />
                    ))}
                  </ul>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </Card>
  );
};

export default ActivityFeed;
