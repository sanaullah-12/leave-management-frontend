import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowPathIcon,
  ArrowRightIcon,
  ChatBubbleLeftEllipsisIcon,
  CheckIcon,
  DocumentMagnifyingGlassIcon,
  ExclamationTriangleIcon,
  MagnifyingGlassIcon,
  NoSymbolIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import type {
  TimeChangeRequest,
  TimeChangeStatus,
} from "../../hooks/useTimeChanges";
import {
  Card,
  CardHead,
  EmptyNote,
  Face,
  Shimmer,
} from "../dashboard/deck/primitives";
import { DECK_EASE } from "../dashboard/deck/motionKit";
import {
  STATUS,
  STATUS_ORDER,
  clockText,
  dayText,
  impactOf,
  span,
} from "./tcParts";

/**
 * Requests as a ledger: one line each, the date at the left edge, the change
 * in the middle and the outcome at the right. A line opens to show the
 * reason and the reviewer's note in full.
 */

const PAGE = 12;

const Row: React.FC<{
  request: TimeChangeRequest;
  index: number;
  withNames: boolean;
  busy: boolean;
  onCancel?: () => void;
  onApprove?: () => void;
  onReject?: () => void;
}> = ({ request, index, withNames, busy, onCancel, onApprove, onReject }) => {
  const reduce = useReducedMotion();
  const [open, setOpen] = React.useState(false);
  const meta = STATUS[request.status];
  const impact = impactOf(request);
  const name = request.employee?.name || `ID ${request.employeeCode}`;
  const pending = request.status === "pending";

  return (
    <motion.li
      layout={!reduce}
      initial={reduce ? false : { opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{
        duration: 0.4,
        delay: Math.min(index, 12) * 0.03,
        ease: DECK_EASE,
      }}
      className="overflow-hidden rounded-2xl bg-[var(--deck-well)]"
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="deck-focus group relative grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 py-3 pl-5 pr-4 text-left md:grid-cols-[auto_minmax(150px,1fr)_minmax(170px,1fr)_auto]"
      >
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 w-1.5"
          style={{ background: meta.ink }}
        />
        <span className="w-12 text-center leading-none">
          <span className="block text-[17px] font-bold text-gray-900 dark:text-white">
            {dayText(request.date, { day: "numeric" })}
          </span>
          <span className="mt-0.5 block text-[10px] font-bold uppercase tracking-wide text-gray-400">
            {dayText(request.date, { month: "short" })}
          </span>
        </span>

        <span className="flex min-w-0 items-center gap-3">
          {withNames && (
            <Face
              name={name}
              src={request.employee?.profilePicture}
              size={32}
            />
          )}
          <span className="min-w-0">
            <span className="block truncate text-[13.5px] font-semibold text-gray-900 dark:text-white">
              {withNames ? name : dayText(request.date, { weekday: "long" })}
            </span>
            <span className="block truncate text-[12px] text-gray-500 dark:text-gray-400">
              {withNames
                ? dayText(request.date, {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                  })
                : `Asked ${new Date(request.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}`}
            </span>
          </span>
        </span>

        <span className="col-span-3 row-start-2 flex flex-wrap items-center gap-x-3 gap-y-1 md:col-span-1 md:row-start-auto">
          <span className="flex items-center gap-1.5 text-[13px] tabular-nums">
            <span className="text-gray-400 line-through decoration-gray-300 dark:decoration-gray-600">
              {impact.machine != null
                ? clockText(impact.machine)
                : request.machineCheckInDisplay}
            </span>
            <ArrowRightIcon className="h-3.5 w-3.5 text-gray-400" />
            <span className="font-bold text-gray-900 dark:text-white">
              {impact.requested != null
                ? clockText(impact.requested)
                : request.requestedCheckInDisplay}
            </span>
          </span>
          {!impact.clears &&
            request.status !== "rejected" &&
            request.status !== "cancelled" && (
              <span
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold"
                style={{
                  color: "var(--tc-warn-ink)",
                  background: "rgb(var(--warning-500) / 0.14)",
                }}
                title="The requested time is after the start time, so the day stays late"
              >
                <ExclamationTriangleIcon className="h-3 w-3" />
                still {span(impact.stillLate)} late
              </span>
            )}
        </span>

        <span className="col-start-3 row-start-1 flex items-center gap-2 md:col-start-auto md:row-start-auto">
          <span
            className="inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[11.5px] font-bold"
            style={{ color: meta.ink, background: meta.soft }}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: meta.ink }}
            />
            {meta.label}
          </span>
          <ChatBubbleLeftEllipsisIcon
            className={`h-4 w-4 transition-transform ${open ? "text-brand-600" : "text-gray-300 dark:text-gray-600"}`}
          />
        </span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: DECK_EASE }}
          >
            <div className="grid gap-3 px-5 pb-4 md:grid-cols-2">
              <div className="rounded-xl bg-[var(--deck-card)] px-4 py-3">
                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-gray-400">
                  Reason
                </p>
                <p className="mt-1 text-[13px] leading-relaxed text-gray-700 dark:text-gray-200">
                  {request.reason}
                </p>
              </div>
              <div className="rounded-xl bg-[var(--deck-card)] px-4 py-3">
                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-gray-400">
                  {pending
                    ? "Decision"
                    : request.status === "cancelled"
                      ? "Withdrawn"
                      : `${meta.label} by ${request.reviewedBy?.name || "an admin"}`}
                </p>
                <p className="mt-1 text-[13px] leading-relaxed text-gray-700 dark:text-gray-200">
                  {pending
                    ? "Not decided yet."
                    : request.reviewComments ||
                      (request.status === "cancelled"
                        ? "Withdrawn before a decision."
                        : "No note was left.")}
                </p>
                {request.reviewedAt && (
                  <p className="mt-1 text-[11.5px] text-gray-400">
                    {new Date(request.reviewedAt).toLocaleString(undefined, {
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </p>
                )}
              </div>
              {pending && (onCancel || onApprove) && (
                <div className="flex justify-end gap-2 md:col-span-2">
                  {busy ? (
                    <span className="inline-flex h-9 items-center gap-2 text-[13px] font-semibold text-gray-500">
                      <ArrowPathIcon className="h-4 w-4 animate-spin" /> Saving
                    </span>
                  ) : onCancel ? (
                    <button
                      type="button"
                      onClick={onCancel}
                      className="deck-focus inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--deck-card)] px-4 text-[13px] font-semibold text-gray-600 shadow-sm hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
                    >
                      <NoSymbolIcon className="h-4 w-4" />
                      Withdraw request
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={onReject}
                        className="deck-focus inline-flex h-9 items-center gap-1.5 rounded-full border px-4 text-[13px] font-semibold"
                        style={{
                          color: "rgb(var(--danger-600))",
                          borderColor: "rgb(var(--danger-500) / 0.35)",
                        }}
                      >
                        <XMarkIcon className="h-4 w-4" /> Reject
                      </button>
                      <button
                        type="button"
                        onClick={onApprove}
                        className="deck-focus inline-flex h-9 items-center gap-1.5 rounded-full bg-brand-600 px-4 text-[13px] font-semibold text-white hover:bg-brand-700"
                      >
                        <CheckIcon className="h-4 w-4" /> Approve
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
};

const RequestLedger: React.FC<{
  title: string;
  caption: string;
  requests: TimeChangeRequest[];
  loading: boolean;
  withNames: boolean;
  status: TimeChangeStatus | "all";
  onStatus: (s: TimeChangeStatus | "all") => void;
  counts: Partial<Record<TimeChangeStatus, number>>;
  /** Statuses offered as chips; the rest are left out of this list. */
  statuses?: TimeChangeStatus[];
  busyId: string | null;
  onCancel?: (r: TimeChangeRequest) => void;
  onReview?: (r: TimeChangeRequest, next: "approved" | "rejected") => void;
  /** Said under the list when the server sent only part of it. */
  capped?: string;
  emptyText: string;
}> = ({
  title,
  caption,
  requests,
  loading,
  withNames,
  status,
  onStatus,
  counts,
  statuses = STATUS_ORDER,
  busyId,
  onCancel,
  onReview,
  capped,
  emptyText,
}) => {
  const [query, setQuery] = React.useState("");
  const [shown, setShown] = React.useState(PAGE);
  React.useEffect(() => setShown(PAGE), [status, query]);

  const filtered = requests.filter(
    (r) =>
      !query ||
      `${r.employee?.name || ""} ${r.employeeCode} ${r.reason}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const total = statuses.reduce((n, s) => n + (counts[s] || 0), 0);
  const chips: (TimeChangeStatus | "all")[] = ["all", ...statuses];

  return (
    <Card className="!h-auto !p-[26px]">
      <CardHead title={title} caption={caption} />
      <div className="mt-5 flex flex-wrap items-center gap-2.5">
        <div className="flex flex-wrap gap-1.5">
          {chips.map((c) => {
            const on = status === c;
            const n = c === "all" ? total : counts[c] || 0;
            return (
              <button
                key={c}
                type="button"
                aria-pressed={on}
                onClick={() => onStatus(c)}
                className={`deck-focus relative inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold transition-colors ${
                  on
                    ? "text-white"
                    : "bg-[var(--deck-well)] text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
                }`}
              >
                {on && (
                  <motion.span
                    layoutId={`tc-ledger-chip-${title}`}
                    className={`absolute inset-0 rounded-full ${c === "all" ? "bg-gray-900 dark:bg-white/15" : ""}`}
                    style={
                      c === "all" ? undefined : { background: STATUS[c].ink }
                    }
                    transition={{ type: "spring", stiffness: 480, damping: 36 }}
                  />
                )}
                {c !== "all" && !on && (
                  <span
                    className="relative h-2 w-2 rounded-full"
                    style={{ background: STATUS[c].ink }}
                  />
                )}
                <span className="relative">
                  {c === "all" ? "All" : STATUS[c].label}
                </span>
                <span
                  className={`relative tabular-nums ${on ? "text-white/80" : "text-gray-400"}`}
                >
                  {n}
                </span>
              </button>
            );
          })}
        </div>
        {withNames && (
          <label className="relative ml-auto flex h-9 w-full items-center sm:w-60">
            <MagnifyingGlassIcon className="pointer-events-none absolute left-3 h-4 w-4 text-gray-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find a person or reason"
              className="deck-focus h-full w-full rounded-full border-0 bg-[var(--deck-well)] pl-9 pr-3 text-[13px] text-gray-800 placeholder:text-gray-400 focus:ring-0 dark:text-gray-100"
            />
          </label>
        )}
      </div>

      <div className="mt-5">
        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }, (_, i) => (
              <Shimmer key={i} className="h-[62px] w-full" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyNote
            icon={DocumentMagnifyingGlassIcon}
            title="Nothing here"
            text={emptyText}
          />
        ) : (
          <ul className="space-y-2">
            <AnimatePresence initial={false}>
              {filtered.slice(0, shown).map((r, i) => (
                <Row
                  key={r.id}
                  request={r}
                  index={i}
                  withNames={withNames}
                  busy={busyId === r.id}
                  onCancel={onCancel ? () => onCancel(r) : undefined}
                  onApprove={
                    onReview ? () => onReview(r, "approved") : undefined
                  }
                  onReject={
                    onReview ? () => onReview(r, "rejected") : undefined
                  }
                />
              ))}
            </AnimatePresence>
          </ul>
        )}
        {filtered.length > shown && (
          <div className="mt-4 flex justify-center">
            <button
              type="button"
              onClick={() => setShown((n) => n + PAGE)}
              className="deck-focus h-9 rounded-full bg-[var(--deck-well)] px-4 text-[13px] font-semibold text-gray-700 hover:text-gray-900 dark:text-gray-200 dark:hover:text-white"
            >
              Show {Math.min(PAGE, filtered.length - shown)} more
            </button>
          </div>
        )}
        {capped && !loading && (
          <p className="mt-3 text-center text-[12px] text-gray-400">{capped}</p>
        )}
      </div>
    </Card>
  );
};

export default RequestLedger;
