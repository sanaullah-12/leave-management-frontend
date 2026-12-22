import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  CheckIcon,
  XMarkIcon,
  MagnifyingGlassIcon,
  ArrowTopRightOnSquareIcon,
  PaperClipIcon,
  InboxIcon,
} from "@heroicons/react/24/outline";
import Avatar from "../Avatar";
import InlineLoader from "../InlineLoader";
import { MorphTabs } from "../ui/MorphTabs";
import { BENTO } from "../dashboard/OpenLayout";
import { MonthRail, employeeOf, toneFor, type LeaveRow } from "./leaveParts";
import { formatRequestRange } from "../../lib/requestList";

/**
 * The desktop leave desk: an inbox, not a table.
 *
 * A table gives every request the same weight, so the five that need a
 * decision sit among fifty that are settled. Here the list is split by what
 * the reader has to do: "Waiting on you" first, ordered by how soon the leave
 * starts, then everything else by month. Selecting a row opens it in a pane
 * beside the list, with the two things a reviewer otherwise goes looking for:
 * who else is away on those dates, and how much leave this person has taken.
 */

const DAY = 86_400_000;
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const STATUS: Record<string, { ink: string; label: string }> = {
  pending: { ink: "var(--warning)", label: "Pending" },
  approved: { ink: "var(--success)", label: "Approved" },
  rejected: { ink: "var(--danger)", label: "Rejected" },
};
const statusOf = (s?: string) =>
  STATUS[(s || "pending").toLowerCase()] || {
    ink: "var(--text-muted)",
    label: s || "Unknown",
  };

const dayStart = (v?: string | Date) => {
  const d = v ? new Date(v) : new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

/** "Starts in 3 days", "Started yesterday" - how urgent a pending request is. */
const startsIn = (start: string) => {
  const diff = Math.round((dayStart(start) - dayStart()) / DAY);
  if (diff === 0) return { text: "Starts today", urgent: true };
  if (diff === 1) return { text: "Starts tomorrow", urgent: true };
  if (diff > 1) return { text: `Starts in ${diff} days`, urgent: diff <= 3 };
  if (diff === -1) return { text: "Started yesterday", urgent: true };
  return { text: `Started ${-diff} days ago`, urgent: true };
};

const ago = (v?: string) => {
  if (!v) return "";
  const days = Math.round((dayStart() - dayStart(v)) / DAY);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  const d = new Date(v);
  return `on ${MONTHS[d.getMonth()]} ${d.getDate()}`;
};

const idOf = (leave: LeaveRow) => {
  const e = leave.employee;
  return typeof e === "object" && e ? e._id || e.name || "" : e || "";
};

/* ------------------------------------------------------------------ */
/* Date stub                                                           */
/* ------------------------------------------------------------------ */

/** A tear-off calendar leaf: month on top in the type's colour, day below. */
const DateStub: React.FC<{ leave: LeaveRow }> = ({ leave }) => {
  const s = new Date(leave.startDate);
  const e = new Date(leave.endDate);
  const valid = !Number.isNaN(s.getTime());
  const multi =
    valid && !Number.isNaN(e.getTime()) && dayStart(e) !== dayStart(s);
  const tone = toneFor(leave.leaveType);
  return (
    <span className="flex w-[52px] flex-none flex-col overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--surface-base)] text-center">
      <span
        className={`py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-white ${tone.tick}`}
      >
        {valid ? MONTHS[s.getMonth()] : "-"}
      </span>
      <span className="py-1 text-[18px] font-bold leading-tight tabular-nums tracking-[-0.03em] text-gray-900 dark:text-white">
        {valid ? s.getDate() : "-"}
        {multi && (
          <span className="block text-[10px] font-semibold leading-none tracking-normal text-gray-400 dark:text-gray-500">
            {e.getMonth() === s.getMonth()
              ? `to ${e.getDate()}`
              : `to ${MONTHS[e.getMonth()]} ${e.getDate()}`}
          </span>
        )}
      </span>
    </span>
  );
};

/* ------------------------------------------------------------------ */
/* Row                                                                 */
/* ------------------------------------------------------------------ */

const Row: React.FC<{
  leave: LeaveRow;
  isAdmin: boolean;
  selected: boolean;
  busy: boolean;
  onSelect: () => void;
  onApprove: () => void;
  onReject: () => void;
  rowRef: (el: HTMLDivElement | null) => void;
}> = ({
  leave,
  isAdmin,
  selected,
  busy,
  onSelect,
  onApprove,
  onReject,
  rowRef,
}) => {
  const who = employeeOf(leave);
  const st = statusOf(leave.status);
  const pending = leave.status === "pending";
  const due = pending ? startsIn(leave.startDate) : null;
  const tone = toneFor(leave.leaveType);
  const days = leave.totalDays ?? 1;

  return (
    <div
      ref={rowRef}
      role="option"
      aria-selected={selected}
      tabIndex={selected ? 0 : -1}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      className={`group relative flex cursor-pointer items-center gap-4 px-5 py-3.5 outline-none transition-colors focus-visible:bg-[var(--surface-hover)] ${
        selected
          ? "bg-brand-50/70 dark:bg-white/[0.04]"
          : "hover:bg-[var(--surface-hover)]"
      }`}
    >
      {selected && (
        <motion.span
          layoutId="leave-desk-selected"
          className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-brand-600 dark:bg-brand-300"
          transition={{ type: "spring", stiffness: 500, damping: 40 }}
        />
      )}
      <DateStub leave={leave} />

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2.5">
          {isAdmin && (
            <Avatar
              src={who.profilePicture || undefined}
              name={who.name || "Unknown"}
              size="xs"
              className="h-6 w-6 flex-none"
            />
          )}
          <span className="truncate text-[15px] font-semibold text-gray-900 dark:text-gray-100">
            {isAdmin ? who.name || "Unknown" : `${leave.leaveType} leave`}
          </span>
          {isAdmin && (
            <span
              className={`flex-none rounded-md px-1.5 py-0.5 text-[11px] font-semibold capitalize ${tone.tag}`}
            >
              {leave.leaveType}
            </span>
          )}
        </div>
        <p className="mt-1 flex items-center gap-1.5 truncate text-[13px] text-gray-500 dark:text-gray-400">
          <span className="font-medium tabular-nums text-gray-700 dark:text-gray-300">
            {days} {days === 1 ? "day" : "days"}
          </span>
          <span aria-hidden>·</span>
          <span className="truncate">
            {leave.reason?.trim() || "No reason given"}
          </span>
        </p>
      </div>

      <div className="flex flex-none items-center gap-3">
        {due ? (
          <span
            className={`text-[12px] font-semibold ${
              due.urgent
                ? "text-[var(--warning-text)]"
                : "text-gray-500 dark:text-gray-400"
            }`}
          >
            {due.text}
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-[12px] font-semibold text-gray-600 dark:text-gray-300">
            <span
              className="h-2 w-2 rounded-full"
              style={{ background: st.ink }}
            />
            {st.label}
          </span>
        )}

        {/* Quick decide: only where a decision is possible, only on hover or
            selection, so a settled list stays quiet. */}
        {isAdmin && pending && (
          <span
            className={`flex items-center gap-1 transition-opacity ${
              selected
                ? "opacity-100"
                : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"
            }`}
          >
            <button
              type="button"
              disabled={busy}
              onClick={(e) => {
                e.stopPropagation();
                onReject();
              }}
              title="Reject"
              aria-label={`Reject ${who.name}'s request`}
              className="grid h-8 w-8 place-items-center rounded-full text-gray-500 ring-1 ring-inset ring-[var(--border-default)] transition-colors hover:bg-red-50 hover:text-red-600 hover:ring-red-200 disabled:opacity-50 dark:hover:bg-red-500/10 dark:hover:text-red-400"
            >
              <XMarkIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={(e) => {
                e.stopPropagation();
                onApprove();
              }}
              title="Approve"
              aria-label={`Approve ${who.name}'s request`}
              className="grid h-8 w-8 place-items-center rounded-full bg-emerald-600 text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
            >
              <CheckIcon className="h-4 w-4" />
            </button>
          </span>
        )}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Detail pane                                                         */
/* ------------------------------------------------------------------ */

const PaneLabel: React.FC<{
  children: React.ReactNode;
  aside?: React.ReactNode;
}> = ({ children, aside }) => (
  <div className="mb-2.5 flex items-baseline justify-between gap-3">
    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gray-400 dark:text-gray-500">
      {children}
    </p>
    {aside}
  </div>
);

const Detail: React.FC<{
  leave: LeaveRow;
  all: LeaveRow[];
  isAdmin: boolean;
  busy: boolean;
  onApprove: () => void;
  onReject: () => void;
  onOpenEmployee: (id: string) => void;
}> = ({ leave, all, isAdmin, busy, onApprove, onReject, onOpenEmployee }) => {
  const who = employeeOf(leave);
  const st = statusOf(leave.status);
  const pending = leave.status === "pending";
  const me = idOf(leave);

  // Anyone else off, or asking to be, on any of the same days.
  const overlap = useMemo(() => {
    if (!isAdmin) return [];
    const a = dayStart(leave.startDate);
    const b = dayStart(leave.endDate);
    return all.filter(
      (l) =>
        l._id !== leave._id &&
        idOf(l) !== me &&
        l.status !== "rejected" &&
        dayStart(l.startDate) <= b &&
        dayStart(l.endDate) >= a,
    );
  }, [all, leave, isAdmin, me]);

  // This person's year so far, by type, approved only.
  const year = useMemo(() => {
    const y = new Date().getFullYear();
    const mine = all.filter(
      (l) =>
        idOf(l) === me &&
        l.status === "approved" &&
        new Date(l.startDate).getFullYear() === y,
    );
    const byType: Record<string, number> = {};
    for (const l of mine)
      byType[l.leaveType] = (byType[l.leaveType] || 0) + (l.totalDays || 0);
    const total = Object.values(byType).reduce((s, n) => s + n, 0);
    return {
      total,
      count: mine.length,
      parts: Object.entries(byType).sort((p, q) => q[1] - p[1]),
    };
  }, [all, me]);

  const reviewer =
    typeof leave.reviewedBy === "object" && leave.reviewedBy
      ? leave.reviewedBy.name
      : undefined;

  return (
    <div className="flex h-full flex-col">
      {/* Who */}
      <div className="flex items-start gap-3.5">
        <Avatar
          src={who.profilePicture || undefined}
          name={who.name || "Unknown"}
          size="lg"
          className="flex-none"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="truncate text-[19px] font-bold tracking-[-0.03em] text-gray-900 dark:text-white">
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
                  title="Open profile"
                  aria-label="Open profile"
                  className="rounded-md p-1 text-gray-400 transition-colors hover:bg-[var(--surface-hover)] hover:text-gray-700 dark:hover:text-gray-200"
                >
                  <ArrowTopRightOnSquareIcon className="h-4 w-4" />
                </button>
              )}
          </div>
          <p className="mt-0.5 text-[13px] text-gray-500 dark:text-gray-400">
            {[
              who.employeeId,
              `Requested ${ago(leave.appliedDate || leave.createdAt)}`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <span
          className="flex flex-none items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold"
          style={{
            color: st.ink,
            background: `color-mix(in srgb, ${st.ink} 12%, transparent)`,
          }}
        >
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ background: st.ink }}
          />
          {st.label}
        </span>
      </div>

      {/* What */}
      <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
        <p className="text-[22px] font-bold leading-tight tracking-[-0.04em] text-gray-900 dark:text-white">
          {leave.totalDays} {leave.totalDays === 1 ? "day" : "days"}{" "}
          <span className="text-gray-400 dark:text-gray-500">
            of {leave.leaveType.toLowerCase()} leave
          </span>
        </p>
        <p className="mt-1 text-[13px] text-gray-500 dark:text-gray-400">
          {formatRequestRange(leave.startDate, leave.endDate)}
          {pending && (
            <>
              {" "}
              ·{" "}
              <span className="font-semibold text-[var(--warning-text)]">
                {startsIn(leave.startDate).text.toLowerCase()}
              </span>
            </>
          )}
        </p>
        <MonthRail leave={leave} />
      </div>

      {/* Why */}
      <div className="mt-5">
        <PaneLabel>Reason</PaneLabel>
        <p className="whitespace-pre-line rounded-xl bg-[var(--surface-base)] px-4 py-3 text-[14px] leading-relaxed text-gray-800 dark:text-gray-200">
          {leave.reason?.trim() || "No reason was given."}
        </p>
        {!!leave.attachments?.length && (
          <ul className="mt-2 flex flex-wrap gap-2">
            {leave.attachments.map((f, i) => (
              <li
                key={i}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-default)] px-2.5 py-1 text-[12px] text-gray-600 dark:text-gray-300"
              >
                <PaperClipIcon className="h-3.5 w-3.5" />
                {f.originalName || f.filename || "Attachment"}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Context a reviewer needs */}
      {isAdmin && (
        <div className="mt-5 grid grid-cols-2 gap-5 border-t border-[var(--border-subtle)] pt-4">
          <div>
            <PaneLabel>Also away</PaneLabel>
            {overlap.length ? (
              <>
                <div className="flex -space-x-2">
                  {overlap.slice(0, 5).map((l) => {
                    const o = employeeOf(l);
                    return (
                      <span
                        key={l._id}
                        title={`${o.name} · ${formatRequestRange(l.startDate, l.endDate)}${l.status === "pending" ? " (pending)" : ""}`}
                        className={l.status === "pending" ? "opacity-60" : ""}
                      >
                        <Avatar
                          src={o.profilePicture || undefined}
                          name={o.name || "Unknown"}
                          size="sm"
                          className="h-8 w-8 ring-2 ring-[color:var(--surface-raised)]"
                        />
                      </span>
                    );
                  })}
                </div>
                <p className="mt-2 text-[12px] leading-snug text-gray-500 dark:text-gray-400">
                  <span className="font-semibold text-gray-900 dark:text-gray-100">
                    {overlap.length}{" "}
                    {overlap.length === 1 ? "person" : "people"}
                  </span>{" "}
                  off on some of these days
                </p>
              </>
            ) : (
              <p className="text-[13px] text-gray-500 dark:text-gray-400">
                Nobody else is off then.
              </p>
            )}
          </div>
          <div>
            <PaneLabel>{new Date().getFullYear()} so far</PaneLabel>
            <p className="text-[22px] font-bold leading-none tabular-nums tracking-[-0.04em] text-gray-900 dark:text-white">
              {year.total}
              <span className="ml-1 text-[13px] font-medium tracking-normal text-gray-500 dark:text-gray-400">
                {year.total === 1 ? "day" : "days"} taken
              </span>
            </p>
            {year.total > 0 ? (
              <>
                <div className="mt-2.5 flex h-1.5 gap-[2px] overflow-hidden rounded-full">
                  {year.parts.map(([t, n]) => (
                    <span
                      key={t}
                      className={toneFor(t).tick}
                      style={{ flexGrow: n }}
                      title={`${t}: ${n}`}
                    />
                  ))}
                </div>
                <p className="mt-1.5 truncate text-[12px] capitalize text-gray-500 dark:text-gray-400">
                  {year.parts.map(([t, n]) => `${t} ${n}`).join(" · ")}
                </p>
              </>
            ) : (
              <p className="mt-2 text-[12px] text-gray-500 dark:text-gray-400">
                No approved leave yet.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Decision */}
      {!pending && (
        <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
          <PaneLabel
            aside={
              leave.reviewedDate && (
                <span className="text-[12px] text-gray-400 dark:text-gray-500">
                  {reviewer ? `${reviewer}, ` : ""}
                  {ago(leave.reviewedDate)}
                </span>
              )
            }
          >
            {leave.status === "rejected"
              ? "Why it was declined"
              : "Reviewer note"}
          </PaneLabel>
          <p
            className="border-l-2 pl-3 text-[14px] leading-relaxed text-gray-700 dark:text-gray-300"
            style={{ borderColor: st.ink }}
          >
            {leave.reviewComments?.trim() ||
              (leave.status === "rejected"
                ? "No reason was given."
                : "No note was added.")}
          </p>
        </div>
      )}

      {isAdmin && pending && (
        <div className="mt-auto flex gap-2.5 pt-6">
          <button
            type="button"
            onClick={onReject}
            disabled={busy}
            className="flex-1 rounded-full px-4 py-2.5 text-sm font-semibold text-red-600 ring-1 ring-inset ring-red-200 transition-colors hover:bg-red-50 disabled:opacity-60 dark:text-red-400 dark:ring-red-500/30 dark:hover:bg-red-500/10"
          >
            Decline
          </button>
          <button
            type="button"
            onClick={onApprove}
            disabled={busy}
            className="flex-[2] rounded-full bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:opacity-70"
          >
            {busy ? <InlineLoader label="Saving..." /> : "Approve request"}
          </button>
        </div>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* The desk                                                            */
/* ------------------------------------------------------------------ */

type StatusKey = "" | "pending" | "approved" | "rejected";

interface Props {
  leaves: LeaveRow[];
  isAdmin: boolean;
  status: string;
  onStatus: (s: string) => void;
  busyId: string | null;
  onApprove: (leave: LeaveRow, next: string | null) => void;
  onReject: (leave: LeaveRow, next: string | null) => void;
  onOpenEmployee: (id: string) => void;
  /** Lets the page move the selection after a decision. */
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}

const LeaveDesk: React.FC<Props> = ({
  leaves,
  isAdmin,
  status,
  onStatus,
  busyId,
  onApprove,
  onReject,
  onOpenEmployee,
  selectedId,
  onSelect,
}) => {
  const reduce = useReducedMotion();
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");

  const counts = useMemo(() => {
    const c = {
      "": leaves.length,
      pending: 0,
      approved: 0,
      rejected: 0,
    } as Record<string, number>;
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

  // Groups: what needs a decision first, soonest start on top; then by month.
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
      const label = d.toLocaleDateString(undefined, {
        month: "long",
        year: "numeric",
      });
      const g = out.find((x) => x.key === key);
      if (g) g.rows.push(l);
      else out.push({ key, label, rows: [l] });
    }
    return out;
  }, [visible, isAdmin]);

  const order = useMemo(() => groups.flatMap((g) => g.rows), [groups]);
  const selected = order.find((l) => l._id === selectedId) || order[0] || null;

  // Keep the parent's id in step when the selection falls back to the top.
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

  const tabs: { value: StatusKey; label: string; badge?: number }[] = [
    { value: "", label: "All", badge: counts[""] },
    { value: "pending", label: "Pending", badge: counts.pending },
    { value: "approved", label: "Approved", badge: counts.approved },
    { value: "rejected", label: "Rejected", badge: counts.rejected },
  ];

  return (
    <div className="hidden lg:block">
      {/* Filters: status as tabs, the rest on the same line */}
      <div className="flex items-end justify-between gap-6 border-b border-[var(--border-default)]">
        <MorphTabs
          variant="line"
          value={status as StatusKey}
          onChange={(v) => onStatus(v)}
          options={tabs}
          ariaLabel="Filter by status"
          className="!border-b-0"
        />
        <div className="mb-2.5 flex items-center gap-2">
          <label className="relative">
            <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isAdmin ? "Search people or reasons" : "Search reasons"
              }
              className="h-9 w-64 rounded-full border border-[var(--border-default)] bg-[var(--surface-raised)] pl-9 pr-3 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-brand-500 dark:text-gray-100"
            />
          </label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            aria-label="Filter by leave type"
            className="h-9 rounded-full border border-[var(--border-default)] bg-[var(--surface-raised)] pl-3.5 pr-8 text-sm capitalize text-gray-700 outline-none focus:border-brand-500 dark:text-gray-200"
          >
            <option value="">All types</option>
            {types.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-[minmax(0,1fr)_minmax(360px,420px)] items-start gap-4">
        {/* The list */}
        <div className={`${BENTO} !p-0 overflow-hidden`}>
          {order.length ? (
            <div
              role="listbox"
              aria-label="Leave requests"
              onKeyDown={onListKey}
            >
              {groups.map((g) => (
                <section key={g.key}>
                  <div className="flex items-baseline justify-between border-b border-[var(--border-subtle)] bg-[color-mix(in_srgb,var(--surface-base)_60%,transparent)] px-5 py-2.5">
                    <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-gray-500 dark:text-gray-400">
                      {g.key === "waiting" && (
                        <span className="h-1.5 w-1.5 rounded-full bg-[var(--warning)]" />
                      )}
                      {g.label}
                      <span className="tabular-nums text-gray-400 dark:text-gray-500">
                        {g.rows.length}
                      </span>
                    </p>
                    {g.hint && (
                      <span className="text-[11px] text-gray-400 dark:text-gray-500">
                        {g.hint}
                      </span>
                    )}
                  </div>
                  <div className="divide-y divide-[var(--border-subtle)]">
                    {g.rows.map((l) => (
                      <Row
                        key={l._id}
                        leave={l}
                        isAdmin={isAdmin}
                        selected={selected?._id === l._id}
                        busy={busyId === l._id}
                        onSelect={() => onSelect(l._id)}
                        onApprove={() => onApprove(l, nextPendingAfter(l))}
                        onReject={() => onReject(l, nextPendingAfter(l))}
                        rowRef={(el) => (rowRefs.current[l._id] = el)}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center px-8 py-20 text-center">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-[var(--surface-hover)] text-gray-400">
                <InboxIcon className="h-7 w-7" />
              </span>
              <p className="mt-4 text-[15px] font-semibold text-gray-800 dark:text-gray-200">
                {query || type
                  ? "Nothing matches these filters"
                  : status === "pending"
                    ? "All caught up"
                    : "No leave requests yet"}
              </p>
              <p className="mt-1 max-w-sm text-sm text-gray-500 dark:text-gray-400">
                {query || type
                  ? "Try a different search or leave type."
                  : status === "pending"
                    ? "There is nothing waiting for a decision."
                    : isAdmin
                      ? "Requests appear here as soon as someone applies."
                      : "Your requests will appear here once you apply."}
              </p>
            </div>
          )}
        </div>

        {/* The pane */}
        <aside className={`${BENTO} sticky top-24 min-h-[420px]`}>
          <>
            {selected ? (
              <motion.div
                key={selected._id}
                className="h-full"
                initial={reduce ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18 }}
              >
                <Detail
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
              <p className="py-24 text-center text-sm text-gray-400 dark:text-gray-500">
                Select a request to see it here.
              </p>
            )}
          </>
        </aside>
      </div>
      {isAdmin && counts.pending > 0 && (
        <p className="mt-3 text-[12px] text-gray-400 dark:text-gray-500">
          Tip: use ↑ and ↓ to move through the list.
        </p>
      )}
    </div>
  );
};

export default LeaveDesk;
