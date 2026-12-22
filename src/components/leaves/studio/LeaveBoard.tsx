import React, { useEffect, useMemo, useRef, useState } from "react";
import AutoLeaveExplain from "../AutoLeaveExplain";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from "framer-motion";
import {
  ArrowTopRightOnSquareIcon,
  CheckIcon,
  InboxIcon,
  MagnifyingGlassIcon,
  PaperClipIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import Avatar from "../../Avatar";
import InlineLoader from "../../InlineLoader";
import { employeeOf, type LeaveRow } from "../leaveParts";
import {
  DAY,
  ago,
  dayStart,
  monthShort,
  overlaps,
  personId,
  rangeText,
  shortDay,
  startsIn,
  statusOf,
  typeInk,
  typeLabel,
} from "./studioParts";

/**
 * The desktop leave board: a stack of tickets beside one open pass.
 *
 * Each request is a ticket - a torn stub with its first day, and the request
 * itself. Requests that need a decision sit first, soonest start on top, so
 * the reader works down from what is most urgent; the rest follow by month.
 * When a request is decided its ticket glides out of the waiting group into
 * its month, which is how the reader sees the decision land.
 *
 * The pass beside the list holds everything needed to decide: the run of
 * days on the month, the request's journey so far, the reason, who else is
 * away on those dates and how much this person has taken this year.
 */

type StatusKey = "" | "pending" | "approved" | "rejected";

interface Props {
  leaves: LeaveRow[];
  isAdmin: boolean;
  status: string;
  onStatus: (s: string) => void;
  busyId: string | null;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onApprove: (leave: LeaveRow, next: string | null) => void;
  onReject: (leave: LeaveRow, next: string | null) => void;
  onOpenEmployee: (id: string) => void;
  /** A request to flash, e.g. the one just sent. */
  highlightId?: string | null;
}

/* ------------------------------------------------------------------ */
/* Filter dock                                                         */
/* ------------------------------------------------------------------ */

const Dock: React.FC<{
  status: StatusKey;
  onStatus: (s: StatusKey) => void;
  counts: Record<string, number>;
  types: string[];
  type: string;
  onType: (t: string) => void;
  query: string;
  onQuery: (q: string) => void;
  isAdmin: boolean;
}> = ({
  status,
  onStatus,
  counts,
  types,
  type,
  onType,
  query,
  onQuery,
  isAdmin,
}) => {
  const tabs: { key: StatusKey; label: string; dot?: string }[] = [
    { key: "", label: "All" },
    { key: "pending", label: "Waiting", dot: "bg-amber-500" },
    { key: "approved", label: "Approved", dot: "bg-emerald-500" },
    { key: "rejected", label: "Declined", dot: "bg-rose-500" },
  ];
  return (
    <div className="sticky top-[72px] z-20 -mx-2 rounded-[24px] border border-[var(--deck-edge)] bg-[color-mix(in_srgb,var(--deck-card)_82%,transparent)] p-2 shadow-[0_14px_40px_-28px_rgba(15,23,42,0.5)] backdrop-blur-xl">
      <div className="flex flex-wrap items-center gap-2">
        <LayoutGroup id="leave-status">
          <div
            role="tablist"
            aria-label="Filter by status"
            className="flex rounded-full bg-[var(--deck-well)] p-1"
          >
            {tabs.map((t) => {
              const on = status === t.key;
              return (
                <button
                  key={t.key || "all"}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => onStatus(t.key)}
                  className={`relative inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition-colors ${
                    on
                      ? "text-gray-900 dark:text-white"
                      : "text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
                  }`}
                >
                  {on && (
                    <motion.span
                      layoutId="status-pill"
                      className="absolute inset-0 rounded-full bg-[var(--deck-card)] shadow-[0_4px_14px_-6px_rgba(15,23,42,0.35)] ring-1 ring-inset ring-[var(--deck-edge)]"
                      transition={{
                        type: "spring",
                        stiffness: 500,
                        damping: 38,
                      }}
                    />
                  )}
                  <span className="relative inline-flex items-center gap-1.5">
                    {t.dot && (
                      <span className={`h-1.5 w-1.5 rounded-full ${t.dot}`} />
                    )}
                    {t.label}
                    <motion.span
                      key={counts[t.key]}
                      initial={{ y: -6, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      className="tabular-nums text-gray-400"
                    >
                      {counts[t.key]}
                    </motion.span>
                  </span>
                </button>
              );
            })}
          </div>
        </LayoutGroup>

        <div className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto px-1 [scrollbar-width:none]">
          {types.map((t) => {
            const on = type === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => onType(on ? "" : t)}
                aria-pressed={on}
                className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold transition-all ${
                  on
                    ? "text-white shadow-sm"
                    : "text-gray-600 ring-1 ring-inset ring-[var(--deck-edge)] hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
                }`}
                style={on ? { background: typeInk(t) } : undefined}
              >
                {!on && (
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ background: typeInk(t) }}
                  />
                )}
                {typeLabel(t)}
              </button>
            );
          })}
        </div>

        <label className="relative ml-auto">
          <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            placeholder={
              isAdmin ? "Search people or reasons" : "Search reasons"
            }
            aria-label="Search requests"
            className="h-10 w-60 rounded-full border-0 bg-[var(--deck-well)] pl-9 pr-8 text-[13px] text-gray-900 outline-none ring-0 transition-all placeholder:text-gray-400 focus:w-72 focus:ring-2 focus:ring-brand-500/40 dark:text-gray-100"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
            >
              <XMarkIcon className="h-4 w-4" />
            </button>
          )}
        </label>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Ticket                                                              */
/* ------------------------------------------------------------------ */

type TicketProps = {
  leave: LeaveRow;
  isAdmin: boolean;
  selected: boolean;
  busy: boolean;
  flash: boolean;
  index: number;
  onSelect: () => void;
  onApprove: () => void;
  onReject: () => void;
  rowRef: (el: HTMLDivElement | null) => void;
};

/* Forwards its ref so AnimatePresence can measure it while it leaves. */
const Ticket = React.forwardRef<HTMLDivElement, TicketProps>(function Ticket(
  {
    leave,
    isAdmin,
    selected,
    busy,
    flash,
    index,
    onSelect,
    onApprove,
    onReject,
    rowRef,
  },
  ref,
) {
  const reduce = useReducedMotion();
  const who = employeeOf(leave);
  const st = statusOf(leave.status);
  const pending = leave.status === "pending";
  const due = pending ? startsIn(leave.startDate) : null;
  const ink = typeInk(leave.leaveType);
  const s = new Date(leave.startDate);
  const e = new Date(leave.endDate);
  const multi = dayStart(s) !== dayStart(e);
  const days = leave.totalDays ?? 1;

  return (
    <motion.div
      ref={ref}
      layout={!reduce}
      layoutId={reduce ? undefined : `ticket-${leave._id}`}
      initial={reduce ? false : { opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={
        reduce
          ? undefined
          : { opacity: 0, scale: 0.96, transition: { duration: 0.18 } }
      }
      transition={{
        layout: { type: "spring", stiffness: 380, damping: 36 },
        default: {
          delay: Math.min(index, 10) * 0.035,
          duration: 0.42,
          ease: [0.22, 1, 0.36, 1],
        },
      }}
    >
      <div
        ref={rowRef}
        role="option"
        aria-selected={selected}
        tabIndex={selected ? 0 : -1}
        onClick={onSelect}
        onKeyDown={(ev) => {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            onSelect();
          }
        }}
        className={`group relative flex cursor-pointer rounded-[22px] border bg-[var(--deck-card)] outline-none transition-all duration-300 focus-visible:ring-2 focus-visible:ring-brand-500/50 ${
          selected
            ? "-translate-y-0.5 border-brand-300 shadow-[0_22px_40px_-26px_rgb(var(--brand-700)/0.6)] dark:border-brand-400/40"
            : "border-[var(--deck-edge)] hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-26px_rgba(15,23,42,0.5)]"
        } ${flash ? "ring-2 ring-brand-400/70" : ""}`}
      >
        {/* The stub: the first day off, in the type's colour. */}
        <div
          className="relative flex w-[86px] flex-none flex-col items-center justify-center rounded-l-[21px] py-4"
          style={{ background: `color-mix(in srgb, ${ink} 9%, transparent)` }}
        >
          <span
            className="text-[10.5px] font-bold uppercase tracking-[0.16em]"
            style={{ color: ink }}
          >
            {monthShort(leave.startDate)}
          </span>
          <span className="font-display text-[28px] font-bold leading-none tracking-[-0.04em] text-gray-900 dark:text-white">
            {Number.isNaN(s.getTime()) ? "-" : s.getDate()}
          </span>
          {multi && (
            <span className="mt-1 text-[10.5px] font-semibold text-gray-500 dark:text-gray-400">
              to{" "}
              {s.getMonth() === e.getMonth()
                ? e.getDate()
                : shortDay(leave.endDate)}
            </span>
          )}
          {pending && (
            <span className="absolute left-2.5 top-2.5 flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-500" />
            </span>
          )}
        </div>

        {/* The tear between stub and ticket. */}
        <div aria-hidden className="relative w-0">
          <span className="absolute inset-y-3 left-0 border-l-2 border-dashed border-[var(--deck-line)]" />
        </div>

        <div className="flex min-w-0 flex-1 items-center gap-4 py-3.5 pl-5 pr-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2.5">
              {isAdmin && (
                <Avatar
                  src={who.profilePicture || undefined}
                  name={who.name || "Unknown"}
                  size="xs"
                  className="h-7 w-7 flex-none"
                />
              )}
              <span className="truncate text-[15px] font-semibold tracking-[-0.01em] text-gray-900 dark:text-white">
                {isAdmin
                  ? who.name || "Unknown"
                  : `${typeLabel(leave.leaveType)} leave`}
              </span>
              {isAdmin && (
                <span
                  className="flex-none rounded-md px-1.5 py-0.5 text-[11px] font-semibold"
                  style={{
                    color: ink,
                    background: `color-mix(in srgb, ${ink} 12%, transparent)`,
                  }}
                >
                  {typeLabel(leave.leaveType)}
                </span>
              )}
            </div>
            <p className="mt-1 truncate text-[13px] text-gray-500 dark:text-gray-400">
              {leave.reason?.trim() || "No reason given"}
            </p>
            <p className="mt-1.5 flex items-center gap-2 text-[12px] text-gray-400 dark:text-gray-500">
              <span className="font-semibold tabular-nums text-gray-700 dark:text-gray-300">
                {days} {days === 1 ? "day" : "days"}
              </span>
              <span aria-hidden>/</span>
              <span>Asked {ago(leave.appliedDate || leave.createdAt)}</span>
              {!!leave.attachments?.length && (
                <span className="inline-flex items-center gap-0.5">
                  <PaperClipIcon className="h-3.5 w-3.5" />
                  {leave.attachments.length}
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-none flex-col items-end gap-2">
            {due ? (
              <span
                className={`inline-flex h-6 items-center rounded-full px-2.5 text-[11.5px] font-semibold ${
                  due.urgent
                    ? "bg-amber-50 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300"
                    : "bg-[var(--deck-well)] text-gray-600 dark:text-gray-300"
                }`}
              >
                {due.text}
              </span>
            ) : (
              <motion.span
                key={leave.status}
                initial={reduce ? false : { scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 500, damping: 22 }}
                className="inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-[11.5px] font-semibold"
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
              </motion.span>
            )}
            {leave.isAutoMarked && (
              <span
                className={`inline-flex h-5 items-center rounded-full px-2 text-[10.5px] font-semibold ${
                  leave.explanation?.status === "pending"
                    ? "bg-amber-50 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300"
                    : "bg-[var(--deck-well)] text-gray-500 dark:text-gray-400"
                }`}
              >
                {leave.explanation?.status === "pending"
                  ? isAdmin
                    ? "Explanation to review"
                    : "Explanation sent"
                  : "Automatic"}
              </span>
            )}

            {isAdmin && pending && (
              <span
                className={`flex items-center gap-1.5 transition-all duration-200 ${
                  selected || busy
                    ? "translate-y-0 opacity-100"
                    : "translate-y-1 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:opacity-100"
                }`}
              >
                {busy ? (
                  <InlineLoader label="Saving" />
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        onReject();
                      }}
                      aria-label={`Decline ${who.name}'s request`}
                      title="Decline"
                      className="grid h-8 w-8 place-items-center rounded-full text-gray-500 ring-1 ring-inset ring-[var(--deck-edge)] transition-all hover:scale-110 hover:bg-rose-50 hover:text-rose-600 hover:ring-rose-200 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                    >
                      <XMarkIcon className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        onApprove();
                      }}
                      aria-label={`Approve ${who.name}'s request`}
                      title="Approve"
                      className="grid h-8 w-8 place-items-center rounded-full bg-emerald-600 text-white shadow-[0_8px_16px_-8px_rgb(5_150_105)] transition-all hover:scale-110 hover:bg-emerald-700"
                    >
                      <CheckIcon className="h-4 w-4" />
                    </button>
                  </>
                )}
              </span>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
});

/* ------------------------------------------------------------------ */
/* Pass (detail)                                                       */
/* ------------------------------------------------------------------ */

/** The month with the requested run raised, in the type's colour. */
export const Rail: React.FC<{ leave: LeaveRow }> = ({ leave }) => {
  const reduce = useReducedMotion();
  const s = dayStart(leave.startDate);
  const e = dayStart(leave.endDate);
  const d0 = new Date(s);
  const n = new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate();
  const ink = typeInk(leave.leaveType);
  const today = dayStart();
  return (
    <div>
      <div className="flex h-9 items-end gap-[3px]" aria-hidden>
        {Array.from({ length: n }, (_, i) => {
          const t = new Date(d0.getFullYear(), d0.getMonth(), i + 1).getTime();
          const on = t >= s && t <= e;
          const weekend = [0, 6].includes(new Date(t).getDay());
          return (
            <motion.span
              key={i}
              className="relative flex-1 rounded-[3px]"
              style={{
                background: on
                  ? ink
                  : weekend
                    ? "var(--deck-line)"
                    : "var(--deck-well)",
              }}
              initial={reduce ? false : { height: 6 }}
              animate={{ height: on ? 36 : 14 }}
              transition={{
                delay: 0.15 + i * 0.012,
                type: "spring",
                stiffness: 300,
                damping: 22,
              }}
            >
              {t === today && (
                <span className="absolute -bottom-2 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-brand-500" />
              )}
            </motion.span>
          );
        })}
      </div>
      <div className="mt-3 flex justify-between text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-400">
        <span>
          {d0.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
        </span>
        <span>{n} days</span>
      </div>
    </div>
  );
};

const Label: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-gray-400 dark:text-gray-500">
    {children}
  </p>
);

const Pass: React.FC<{
  leave: LeaveRow;
  all: LeaveRow[];
  isAdmin: boolean;
  busy: boolean;
  onApprove: () => void;
  onReject: () => void;
  onOpenEmployee: (id: string) => void;
}> = ({ leave, all, isAdmin, busy, onApprove, onReject, onOpenEmployee }) => {
  const reduce = useReducedMotion();
  const who = employeeOf(leave);
  const st = statusOf(leave.status);
  const pending = leave.status === "pending";
  const me = personId(leave);
  const ink = typeInk(leave.leaveType);

  const away = useMemo(() => {
    if (!isAdmin) return [];
    const a = dayStart(leave.startDate);
    const b = dayStart(leave.endDate);
    return all.filter(
      (l) =>
        l._id !== leave._id &&
        personId(l) !== me &&
        l.status !== "rejected" &&
        overlaps(l, a, b),
    );
  }, [all, leave, isAdmin, me]);

  const year = useMemo(() => {
    const y = new Date().getFullYear();
    const mine = all.filter(
      (l) =>
        personId(l) === me &&
        l.status === "approved" &&
        new Date(l.startDate).getFullYear() === y,
    );
    const byType: Record<string, number> = {};
    for (const l of mine)
      byType[l.leaveType] = (byType[l.leaveType] || 0) + (l.totalDays || 0);
    const total = Object.values(byType).reduce((s, n) => s + n, 0);
    return { total, parts: Object.entries(byType).sort((p, q) => q[1] - p[1]) };
  }, [all, me]);

  const reviewer =
    typeof leave.reviewedBy === "object" && leave.reviewedBy
      ? leave.reviewedBy.name
      : undefined;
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
        ? "Waiting for a decision"
        : leave.status === "approved"
          ? "Approved"
          : st.label,
      when: pending
        ? startsIn(leave.startDate).text
        : `${reviewer ? `${reviewer}, ` : ""}${shortDay(leave.reviewedDate)}`,
      done: !pending,
      ink: st.ink,
    },
    {
      key: "start",
      label: "Leave starts",
      when: shortDay(leave.startDate),
      done:
        leave.status === "approved" && dayStart(leave.startDate) <= dayStart(),
      ink,
    },
    {
      key: "back",
      label: "Back at work",
      when: shortDay(back),
      done: leave.status === "approved" && dayStart(back) <= dayStart(),
      ink,
    },
  ];
  const showJourney =
    leave.status !== "rejected" ? journey : journey.slice(0, 2);

  const fade = (i: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 10 },
          animate: { opacity: 1, y: 0 },
          transition: {
            delay: 0.05 + i * 0.06,
            duration: 0.4,
            ease: [0.22, 1, 0.36, 1] as const,
          },
        };

  return (
    <div className="flex h-full flex-col">
      {/* Head, washed in the decision's colour */}
      <div
        className="-mx-6 -mt-6 rounded-t-[27px] px-6 pb-5 pt-6"
        style={{
          background: `linear-gradient(180deg, color-mix(in srgb, ${st.ink} 11%, transparent), transparent)`,
        }}
      >
        <motion.div {...fade(0)} className="flex items-start gap-3.5">
          <Avatar
            src={who.profilePicture || undefined}
            name={who.name || "Unknown"}
            size="lg"
            className="flex-none ring-4 ring-[color:var(--deck-card)]"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h2 className="truncate font-display text-[19px] font-bold tracking-[-0.03em] text-gray-900 dark:text-white">
                {who.name || "Unknown"}
              </h2>
              {isAdmin &&
                typeof leave.employee === "object" &&
                leave.employee?._id && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenEmployee((leave.employee as { _id: string })._id)
                    }
                    aria-label="Open profile"
                    title="Open profile"
                    className="rounded-md p-1 text-gray-400 transition-colors hover:bg-[var(--deck-well)] hover:text-gray-700 dark:hover:text-gray-200"
                  >
                    <ArrowTopRightOnSquareIcon className="h-4 w-4" />
                  </button>
                )}
            </div>
            <p className="mt-0.5 truncate text-[12.5px] text-gray-500 dark:text-gray-400">
              {[
                who.employeeId,
                `Requested ${ago(leave.appliedDate || leave.createdAt)}`,
              ]
                .filter(Boolean)
                .join(" / ")}
            </p>
          </div>
          <motion.span
            key={leave.status}
            initial={reduce ? false : { scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 500, damping: 20 }}
            className="inline-flex h-7 flex-none items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold text-white"
            style={{ background: st.ink }}
          >
            {st.label}
          </motion.span>
        </motion.div>

        <motion.div
          {...fade(1)}
          className="mt-5 flex items-end justify-between gap-3"
        >
          <div>
            <p className="font-display text-[40px] font-bold leading-none tracking-[-0.05em] text-gray-900 dark:text-white">
              {leave.totalDays}
              <span className="ml-2 text-[15px] font-semibold tracking-normal text-gray-500 dark:text-gray-400">
                {leave.totalDays === 1 ? "day" : "days"} of{" "}
                {typeLabel(leave.leaveType).toLowerCase()} leave
              </span>
            </p>
            <p className="mt-2 text-[13.5px] font-medium text-gray-600 dark:text-gray-300">
              {rangeText(leave.startDate, leave.endDate)}
            </p>
          </div>
        </motion.div>
      </div>

      <motion.div {...fade(2)} className="mt-2">
        <Rail key={leave._id} leave={leave} />
      </motion.div>

      {/* The request's journey */}
      <motion.div {...fade(3)} className="mt-6">
        <Label>Journey</Label>
        <ol className="relative">
          {showJourney.map((j, i) => (
            <li key={j.key} className="relative flex gap-3 pb-3.5 last:pb-0">
              {i < showJourney.length - 1 && (
                <span className="absolute left-[7px] top-4 h-[calc(100%-8px)] w-[2px] bg-[var(--deck-line)]">
                  <motion.span
                    className="absolute inset-x-0 top-0 rounded-full"
                    style={{ background: j.ink }}
                    initial={{ height: 0 }}
                    animate={{
                      height:
                        showJourney[i + 1].done ||
                        (j.key === "asked" && !pending)
                          ? "100%"
                          : j.done
                            ? "40%"
                            : 0,
                    }}
                    transition={{ delay: 0.4 + i * 0.25, duration: 0.5 }}
                  />
                </span>
              )}
              <motion.span
                className="relative mt-0.5 grid h-4 w-4 flex-none place-items-center rounded-full"
                style={{
                  background: j.done ? j.ink : "var(--deck-card)",
                  boxShadow: j.done
                    ? "none"
                    : `inset 0 0 0 2px ${j.key === "decided" && pending ? "rgb(var(--warning-500))" : "var(--deck-line)"}`,
                }}
                initial={reduce ? false : { scale: 0 }}
                animate={{ scale: 1 }}
                transition={{
                  delay: 0.3 + i * 0.25,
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
                {!j.done && j.key === "decided" && pending && (
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-500" />
                )}
              </motion.span>
              <div className="flex min-w-0 flex-1 items-baseline justify-between gap-3">
                <span
                  className={`text-[13.5px] font-semibold ${j.done || (j.key === "decided" && pending) ? "text-gray-900 dark:text-white" : "text-gray-400"}`}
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

      <motion.div {...fade(4)} className="mt-6">
        <Label>Reason</Label>
        <p className="relative whitespace-pre-line rounded-2xl bg-[var(--deck-well)] px-4 py-3 text-[14px] leading-relaxed text-gray-800 dark:text-gray-200">
          {leave.reason?.trim() || "No reason was given."}
        </p>
        {!!leave.attachments?.length && (
          <ul className="mt-2 flex flex-wrap gap-2">
            {leave.attachments.map((f, i) => (
              <li
                key={i}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[12px] text-gray-600 ring-1 ring-inset ring-[var(--deck-edge)] dark:text-gray-300"
              >
                <PaperClipIcon className="h-3.5 w-3.5" />
                {f.originalName || f.filename || "Attachment"}
              </li>
            ))}
          </ul>
        )}
      </motion.div>

      {isAdmin && (
        <motion.div {...fade(5)} className="mt-6 grid grid-cols-2 gap-3">
          <div className="rounded-2xl p-3.5 ring-1 ring-inset ring-[var(--deck-edge)]">
            <Label>Also away</Label>
            {away.length ? (
              <>
                <div className="flex -space-x-2">
                  {away.slice(0, 5).map((l) => {
                    const o = employeeOf(l);
                    return (
                      <span
                        key={l._id}
                        title={`${o.name}, ${rangeText(l.startDate, l.endDate)}${l.status === "pending" ? " (waiting)" : ""}`}
                        className={l.status === "pending" ? "opacity-60" : ""}
                      >
                        <Avatar
                          src={o.profilePicture || undefined}
                          name={o.name || "?"}
                          size="sm"
                          className="h-8 w-8 ring-2 ring-[color:var(--deck-card)]"
                        />
                      </span>
                    );
                  })}
                </div>
                <p className="mt-2 text-[12px] text-gray-500 dark:text-gray-400">
                  <b className="text-gray-900 dark:text-white">{away.length}</b>{" "}
                  off on some of these days
                </p>
              </>
            ) : (
              <p className="text-[13px] font-medium text-gray-700 dark:text-gray-300">
                Nobody else is off then
              </p>
            )}
          </div>
          <div className="rounded-2xl p-3.5 ring-1 ring-inset ring-[var(--deck-edge)]">
            <Label>{new Date().getFullYear()} so far</Label>
            <p className="font-display text-[22px] font-bold leading-none tracking-[-0.03em] text-gray-900 dark:text-white">
              {year.total}
              <span className="ml-1 text-[12px] font-medium tracking-normal text-gray-500">
                days taken
              </span>
            </p>
            {year.total > 0 && (
              <div className="mt-2.5 flex h-1.5 gap-[2px] overflow-hidden rounded-full">
                {year.parts.map(([t, n], i) => (
                  <motion.span
                    key={t}
                    title={`${typeLabel(t)}: ${n}`}
                    style={{ background: typeInk(t), flexGrow: n }}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ delay: 0.5 + i * 0.1, duration: 0.6 }}
                    className="origin-left"
                  />
                ))}
              </div>
            )}
          </div>
        </motion.div>
      )}

      {!pending && (
        <motion.div {...fade(6)} className="mt-6">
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

      <AutoLeaveExplain leave={leave} isAdmin={isAdmin} />

      {pending && !isAdmin && (
        <motion.p
          {...fade(6)}
          className="mt-6 rounded-2xl bg-amber-50 px-4 py-3 text-[13px] text-amber-800 dark:bg-amber-400/10 dark:text-amber-200"
        >
          HR has your request. You will be notified here the moment it is
          decided.
        </motion.p>
      )}

      {isAdmin && pending && (
        <motion.div {...fade(7)} className="mt-auto flex gap-2.5 pt-7">
          <button
            type="button"
            onClick={onReject}
            disabled={busy}
            className="h-12 flex-1 rounded-full text-[14px] font-semibold text-rose-600 ring-1 ring-inset ring-rose-200 transition-all hover:-translate-y-0.5 hover:bg-rose-50 disabled:opacity-60 dark:text-rose-400 dark:ring-rose-500/30 dark:hover:bg-rose-500/10"
          >
            Decline
          </button>
          <button
            type="button"
            onClick={onApprove}
            disabled={busy}
            className="group relative h-12 flex-[2] overflow-hidden rounded-full bg-emerald-600 text-[14px] font-semibold text-white shadow-[0_18px_34px_-16px_rgb(5_150_105)] transition-all hover:-translate-y-0.5 hover:bg-emerald-700 disabled:translate-y-0 disabled:opacity-70"
          >
            <span
              aria-hidden
              className="absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-white/25 transition-transform duration-700 group-hover:translate-x-[420%]"
            />
            <span className="relative inline-flex items-center gap-2">
              {busy ? (
                <InlineLoader label="Approving..." />
              ) : (
                <>
                  <CheckIcon className="h-4 w-4" strokeWidth={2.5} />
                  Approve {leave.totalDays}{" "}
                  {leave.totalDays === 1 ? "day" : "days"}
                </>
              )}
            </span>
          </button>
        </motion.div>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Board                                                               */
/* ------------------------------------------------------------------ */

const LeaveBoard: React.FC<Props> = ({
  leaves,
  isAdmin,
  status,
  onStatus,
  busyId,
  selectedId,
  onSelect,
  onApprove,
  onReject,
  onOpenEmployee,
  highlightId,
}) => {
  const reduce = useReducedMotion();
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");

  const counts = useMemo(() => {
    const c: Record<string, number> = {
      "": leaves.length,
      pending: 0,
      approved: 0,
      rejected: 0,
    };
    for (const l of leaves) if (l.status in c) c[l.status] += 1;
    return c;
  }, [leaves]);

  const types = useMemo(
    () =>
      Array.from(
        new Set(leaves.map((l) => l.leaveType).filter(Boolean)),
      ).sort(),
    [leaves],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return leaves.filter((l) => {
      if (status && l.status !== status) return false;
      if (type && l.leaveType !== type) return false;
      if (!q) return true;
      const who = employeeOf(l);
      return [who.name, who.employeeId, l.leaveType, l.reason]
        .filter(Boolean)
        .some((s) => String(s).toLowerCase().includes(q));
    });
  }, [leaves, status, type, query]);

  const groups = useMemo(() => {
    const out: {
      key: string;
      label: string;
      hint?: string;
      rows: LeaveRow[];
    }[] = [];
    const waiting = visible
      .filter((l) => l.status === "pending")
      .sort((a, b) => dayStart(a.startDate) - dayStart(b.startDate));
    if (waiting.length)
      out.push({
        key: "waiting",
        label: isAdmin ? "Waiting on you" : "Waiting for review",
        hint: "Soonest first",
        rows: waiting,
      });
    const settled = visible
      .filter((l) => l.status !== "pending")
      .sort((a, b) => dayStart(b.startDate) - dayStart(a.startDate));
    for (const l of settled) {
      const d = new Date(l.startDate);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      const g = out.find((x) => x.key === key);
      if (g) g.rows.push(l);
      else
        out.push({
          key,
          label: d.toLocaleDateString(undefined, {
            month: "long",
            year: "numeric",
          }),
          rows: [l],
        });
    }
    return out;
  }, [visible, isAdmin]);

  const order = useMemo(() => groups.flatMap((g) => g.rows), [groups]);
  const selected = order.find((l) => l._id === selectedId) || order[0] || null;

  useEffect(() => {
    if ((selected?._id ?? null) !== selectedId) onSelect(selected?._id ?? null);
  }, [selected, selectedId, onSelect]);

  const nextPendingAfter = (leave: LeaveRow) => {
    const queue = order.filter((l) => l.status === "pending");
    const i = queue.findIndex((l) => l._id === leave._id);
    const next = queue[i + 1] || queue[i - 1];
    return next && next._id !== leave._id ? next._id : null;
  };

  const rowRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const onListKey = (e: React.KeyboardEvent) => {
    if (!selected || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
    e.preventDefault();
    const i = order.findIndex((l) => l._id === selected._id);
    const next =
      order[
        Math.min(
          order.length - 1,
          Math.max(0, i + (e.key === "ArrowDown" ? 1 : -1)),
        )
      ];
    if (next) {
      onSelect(next._id);
      rowRefs.current[next._id]?.focus();
    }
  };

  // Bring a highlighted ticket (a request just sent) into view.
  useEffect(() => {
    if (!highlightId) return;
    onSelect(highlightId);
    const t = window.setTimeout(
      () =>
        rowRefs.current[highlightId]?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        }),
      400,
    );
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [highlightId]);

  let n = 0;

  return (
    <div className="hidden xl:block">
      <Dock
        status={status as StatusKey}
        onStatus={(s) => onStatus(s)}
        counts={counts}
        types={types}
        type={type}
        onType={setType}
        query={query}
        onQuery={setQuery}
        isAdmin={isAdmin}
      />

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)_minmax(380px,430px)] items-start gap-6">
        {/* The list and the detail panel each scroll on their own, in the
            space below the filter dock, so a long list never pushes the
            selected leave out of view and a long leave is never cut off. */}
        <div
          role="listbox"
          aria-label="Leave requests"
          onKeyDown={onListKey}
          className="sticky top-[148px] -mx-2 max-h-[calc(100dvh-172px)] overflow-y-auto px-2 pb-4 pt-1 [scrollbar-gutter:stable] [scrollbar-width:thin]"
        >
          {order.length ? (
            <LayoutGroup id="tickets">
              <AnimatePresence initial={false} mode="popLayout">
                {groups.map((g) => (
                  <motion.section
                    key={g.key}
                    layout={!reduce}
                    initial={reduce ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="mb-7 last:mb-0"
                  >
                    <div className="mb-3 flex items-center gap-3 px-1">
                      <p className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.14em] text-gray-500 dark:text-gray-400">
                        {g.key === "waiting" && (
                          <span className="relative flex h-2 w-2">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-60" />
                            <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-500" />
                          </span>
                        )}
                        {g.label}
                        <span className="rounded-full bg-[var(--deck-well)] px-2 py-0.5 text-[11px] tabular-nums text-gray-500">
                          {g.rows.length}
                        </span>
                      </p>
                      <span className="h-px flex-1 bg-[var(--deck-line)]" />
                      {g.hint && (
                        <span className="text-[11.5px] text-gray-400">
                          {g.hint}
                        </span>
                      )}
                    </div>
                    <div className="space-y-3">
                      <AnimatePresence initial={false} mode="popLayout">
                        {g.rows.map((l) => (
                          <Ticket
                            key={l._id}
                            index={n++}
                            leave={l}
                            isAdmin={isAdmin}
                            selected={selected?._id === l._id}
                            busy={busyId === l._id}
                            flash={highlightId === l._id}
                            onSelect={() => onSelect(l._id)}
                            onApprove={() => onApprove(l, nextPendingAfter(l))}
                            onReject={() => onReject(l, nextPendingAfter(l))}
                            rowRef={(el) => (rowRefs.current[l._id] = el)}
                          />
                        ))}
                      </AnimatePresence>
                    </div>
                  </motion.section>
                ))}
              </AnimatePresence>
            </LayoutGroup>
          ) : (
            <motion.div
              initial={reduce ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center rounded-[28px] border border-dashed border-[var(--deck-edge)] px-8 py-20 text-center"
            >
              <motion.span
                animate={reduce ? undefined : { y: [0, -6, 0] }}
                transition={{
                  duration: 3,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="grid h-16 w-16 place-items-center rounded-3xl bg-brand-50 text-brand-600 dark:bg-brand-400/10 dark:text-brand-300"
              >
                <InboxIcon className="h-8 w-8" />
              </motion.span>
              <p className="mt-5 font-display text-[18px] font-bold text-gray-900 dark:text-white">
                {query || type
                  ? "Nothing matches these filters"
                  : status === "pending"
                    ? "All caught up"
                    : "No leave requests yet"}
              </p>
              <p className="mt-1.5 max-w-sm text-[13.5px] text-gray-500 dark:text-gray-400">
                {query || type
                  ? "Try a different search or leave type."
                  : status === "pending"
                    ? "There is nothing waiting for a decision."
                    : isAdmin
                      ? "Requests appear here as soon as someone applies."
                      : "Your requests will appear here once you apply."}
              </p>
            </motion.div>
          )}
        </div>

        <aside className="sticky top-[148px] max-h-[calc(100dvh-172px)] min-h-[min(460px,calc(100dvh-172px))] overflow-y-auto overflow-x-hidden rounded-[28px] border border-[var(--deck-edge)] bg-[var(--deck-card)] p-6 shadow-[var(--deck-shadow)]">
          <AnimatePresence mode="wait">
            {selected ? (
              <motion.div
                key={selected._id}
                className="flex h-full min-h-[412px] flex-col"
                initial={reduce ? false : { opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduce ? undefined : { opacity: 0, x: -12 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              >
                <Pass
                  leave={selected}
                  all={leaves}
                  isAdmin={isAdmin}
                  busy={busyId === selected._id}
                  onApprove={() =>
                    onApprove(selected, nextPendingAfter(selected))
                  }
                  onReject={() =>
                    onReject(selected, nextPendingAfter(selected))
                  }
                  onOpenEmployee={onOpenEmployee}
                />
              </motion.div>
            ) : (
              <p className="py-28 text-center text-sm text-gray-400">
                Select a request to see it here.
              </p>
            )}
          </AnimatePresence>
        </aside>
      </div>
      {isAdmin && counts.pending > 0 && (
        <p className="mt-4 text-[12px] text-gray-400">
          Tip: use the up and down arrow keys to move through the list.
        </p>
      )}
    </div>
  );
};

export default LeaveBoard;
