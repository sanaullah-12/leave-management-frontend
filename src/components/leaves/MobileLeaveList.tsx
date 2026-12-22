import React, { useMemo } from "react";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from "framer-motion";
import { ChevronRightIcon, InboxIcon } from "@heroicons/react/24/outline";
import Avatar from "../Avatar";
import { employeeOf, type LeaveRow } from "./leaveParts";
import {
  ago,
  dayStart,
  monthShort,
  shortDay,
  startsIn,
  statusOf,
  typeInk,
  typeLabel,
} from "./studio/studioParts";

/**
 * The phone layout for Leave Requests, in the same ticket language as the
 * desktop board: a stub with the first day off in the type's colour, then
 * who, what and where it stands. Waiting requests come first, soonest start
 * on top, with a pulsing mark; a tap opens the full request in the sheet.
 *
 * The status filter is a sliding segmented control that scrolls sideways
 * rather than wrapping, so every option stays a comfortable tap target.
 */

interface Props {
  /** Rows to render - already filtered by `selectedStatus`. */
  leaves: LeaveRow[];
  /** Every request, unfiltered. The counts come from this. */
  allLeaves: LeaveRow[];
  selectedStatus: string;
  onSelectStatus: (status: string) => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  onOpen: (leave: LeaveRow) => void;
  isAdmin?: boolean;
}

const EMPTY_COPY: Record<string, [string, string]> = {
  pending: [
    "You are all caught up",
    "New requests appear here the moment someone files one.",
  ],
  approved: [
    "Nothing approved yet",
    "Approved leave shows up here and on the team calendar.",
  ],
  rejected: [
    "Nothing declined",
    "Declined requests land here, with the reason that was sent back.",
  ],
  "": ["No leave requests", "Nothing has been filed yet."],
};

const FILTERS = [
  { key: "", label: "All", dot: "" },
  { key: "pending", label: "Waiting", dot: "bg-amber-500" },
  { key: "approved", label: "Approved", dot: "bg-emerald-500" },
  { key: "rejected", label: "Declined", dot: "bg-rose-500" },
];

const MobileLeaveList: React.FC<Props> = ({
  leaves,
  allLeaves,
  selectedStatus,
  onSelectStatus,
  onOpen,
  isAdmin = true,
}) => {
  const reduce = useReducedMotion();
  const counts = useMemo(() => {
    const by: Record<string, number> = { "": allLeaves.length };
    for (const l of allLeaves) by[l.status] = (by[l.status] || 0) + 1;
    return by;
  }, [allLeaves]);

  const ordered = useMemo(() => {
    const waiting = leaves
      .filter((l) => l.status === "pending")
      .sort((a, b) => dayStart(a.startDate) - dayStart(b.startDate));
    const rest = leaves
      .filter((l) => l.status !== "pending")
      .sort((a, b) => dayStart(b.startDate) - dayStart(a.startDate));
    return { waiting, rest };
  }, [leaves]);

  const [emptyTitle, emptyBody] = EMPTY_COPY[selectedStatus] || EMPTY_COPY[""];

  const ticket = (leave: LeaveRow, i: number) => {
    const emp = employeeOf(leave);
    const ink = typeInk(leave.leaveType);
    const pending = leave.status === "pending";
    const st = statusOf(leave.status);
    const due = pending ? startsIn(leave.startDate) : null;
    const s = new Date(leave.startDate);
    const multi = dayStart(leave.startDate) !== dayStart(leave.endDate);
    const days = leave.totalDays ?? 1;
    return (
      <motion.button
        key={leave._id}
        layout={!reduce}
        type="button"
        onClick={() => onOpen(leave)}
        initial={reduce ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        exit={reduce ? undefined : { opacity: 0, scale: 0.97 }}
        transition={{
          delay: Math.min(i, 8) * 0.04,
          duration: 0.4,
          ease: [0.22, 1, 0.36, 1],
        }}
        whileTap={reduce ? undefined : { scale: 0.985 }}
        className="relative flex w-full overflow-hidden rounded-[20px] border border-[var(--deck-edge)] bg-[var(--deck-card)] text-left shadow-[0_10px_24px_-20px_rgba(15,23,42,0.45)]"
      >
        <span
          className="relative flex w-[68px] flex-none flex-col items-center justify-center py-3"
          style={{ background: `color-mix(in srgb, ${ink} 10%, transparent)` }}
        >
          <span
            className="text-[10px] font-bold uppercase tracking-[0.14em]"
            style={{ color: ink }}
          >
            {monthShort(leave.startDate)}
          </span>
          <span className="font-display text-[24px] font-bold leading-none tracking-[-0.04em] text-gray-900 dark:text-white">
            {Number.isNaN(s.getTime()) ? "-" : s.getDate()}
          </span>
          {multi && (
            <span className="mt-0.5 text-[10px] font-semibold text-gray-500 dark:text-gray-400">
              to {shortDay(leave.endDate).split(" ")[1]}
            </span>
          )}
          {pending && (
            <span className="absolute left-2 top-2 flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-500" />
            </span>
          )}
        </span>
        <span
          aria-hidden
          className="my-2.5 border-l-2 border-dashed border-[var(--deck-line)]"
        />
        <span className="flex min-w-0 flex-1 items-center gap-2 py-3 pl-3.5 pr-3">
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2">
              {isAdmin && (
                <Avatar
                  src={emp.profilePicture || undefined}
                  name={emp.name || "?"}
                  size="xs"
                  className="h-6 w-6 flex-none"
                />
              )}
              <span className="truncate text-[14.5px] font-semibold text-gray-900 dark:text-white">
                {isAdmin
                  ? emp.name || "Unknown"
                  : `${typeLabel(leave.leaveType)} leave`}
              </span>
            </span>
            <span className="mt-1 flex items-center gap-1.5 text-[12px] text-gray-500 dark:text-gray-400">
              {isAdmin && (
                <span className="font-semibold" style={{ color: ink }}>
                  {typeLabel(leave.leaveType)}
                </span>
              )}
              {isAdmin && <span aria-hidden>/</span>}
              <span className="tabular-nums">
                {days} {days === 1 ? "day" : "days"}
              </span>
              <span aria-hidden>/</span>
              <span className="truncate">
                {ago(leave.appliedDate || leave.createdAt)}
              </span>
            </span>
            <span className="mt-2 inline-flex">
              {due ? (
                <span
                  className={`inline-flex h-[22px] items-center rounded-full px-2 text-[11px] font-semibold ${
                    due.urgent
                      ? "bg-amber-50 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300"
                      : "bg-[var(--deck-well)] text-gray-600 dark:text-gray-300"
                  }`}
                >
                  {due.text}
                </span>
              ) : (
                <span
                  className="inline-flex h-[22px] items-center gap-1.5 rounded-full px-2 text-[11px] font-semibold"
                  style={{
                    color: st.ink,
                    background: `color-mix(in srgb, ${st.ink} 13%, transparent)`,
                  }}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ background: st.ink }}
                  />
                  {st.label}
                </span>
              )}
            </span>
          </span>
          <ChevronRightIcon className="h-4 w-4 flex-none text-gray-300 dark:text-gray-600" />
        </span>
      </motion.button>
    );
  };

  const section = (
    label: string,
    rows: LeaveRow[],
    offset: number,
    live?: boolean,
  ) =>
    rows.length > 0 && (
      <section key={label}>
        <p className="mb-2.5 flex items-center gap-2 px-1 text-[11.5px] font-bold uppercase tracking-[0.14em] text-gray-500 dark:text-gray-400">
          {live && (
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-500" />
            </span>
          )}
          {label}
          <span className="rounded-full bg-[var(--deck-well)] px-2 py-0.5 text-[10.5px] tabular-nums">
            {rows.length}
          </span>
        </p>
        <div className="flex flex-col gap-3">
          <AnimatePresence initial={false}>
            {rows.map((l, i) => ticket(l, offset + i))}
          </AnimatePresence>
        </div>
      </section>
    );

  return (
    <div className="xl:hidden">
      <h2 className="sr-only">Leave requests</h2>

      <div className="sticky top-[calc(var(--app-bar-h)+var(--safe-top)+6px)] z-20 -mx-1 mb-4 rounded-full border border-[var(--deck-edge)] bg-[color-mix(in_srgb,var(--deck-card)_85%,transparent)] p-1 shadow-[0_12px_30px_-24px_rgba(15,23,42,0.5)] backdrop-blur-xl">
        <LayoutGroup id="m-status">
          <div
            role="tablist"
            aria-label="Filter by status"
            className="flex overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {FILTERS.map((f) => {
              const on = selectedStatus === f.key;
              return (
                <button
                  key={f.key || "all"}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => onSelectStatus(f.key)}
                  className={`relative flex h-9 flex-1 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12.5px] font-semibold transition-colors ${
                    on
                      ? "text-white dark:text-gray-900"
                      : "text-gray-500 dark:text-gray-400"
                  }`}
                >
                  {on && (
                    <motion.span
                      layoutId="m-status-pill"
                      className="absolute inset-0 rounded-full bg-gray-900 dark:bg-white"
                      transition={{
                        type: "spring",
                        stiffness: 500,
                        damping: 38,
                      }}
                    />
                  )}
                  <span className="relative inline-flex items-center gap-1.5">
                    {f.dot && !on && (
                      <span className={`h-1.5 w-1.5 rounded-full ${f.dot}`} />
                    )}
                    {f.label}
                    <span className="tabular-nums opacity-60">
                      {counts[f.key] ?? 0}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </LayoutGroup>
      </div>

      {leaves.length === 0 ? (
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-[24px] border border-dashed border-[var(--deck-edge)] px-6 py-12 text-center"
        >
          <motion.div
            animate={reduce ? undefined : { y: [0, -5, 0] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-[18px] bg-brand-50 text-brand-600 dark:bg-brand-400/10 dark:text-brand-300"
          >
            <InboxIcon className="h-6 w-6" />
          </motion.div>
          <h4 className="font-display text-[16px] font-bold text-gray-900 dark:text-white">
            {emptyTitle}
          </h4>
          <p className="mx-auto mt-2 max-w-[16rem] text-[13px] leading-relaxed text-gray-500 dark:text-gray-400">
            {emptyBody}
          </p>
        </motion.div>
      ) : (
        <div className="space-y-6">
          {section(
            isAdmin ? "Waiting on you" : "Waiting for review",
            ordered.waiting,
            0,
            true,
          )}
          {section("Decided", ordered.rest, ordered.waiting.length)}
        </div>
      )}
    </div>
  );
};

export default MobileLeaveList;
