import React from "react";
import { formatDistanceToNowStrict } from "date-fns";
import { InboxIcon } from "@heroicons/react/24/outline";
import { useFormatters } from "../../../i18n/useFormatters";
import {
  Card,
  CardHead,
  EmptyNote,
  Face,
  HeadLink,
  Shimmer,
} from "./primitives";

/**
 * The latest leave requests, one row each: a calendar leaf for the first day
 * off, who asked (or, for an employee, what kind of leave), the span and the
 * reason, and where the request stands.
 *
 * A row of filter chips narrows the list by decision; the counts are over the
 * rows shown here, not the whole company, so the chips never promise rows the
 * card does not hold.
 *
 * The decision colours are the leave statuses', not attendance's: approved is
 * green, waiting is amber, declined is rose.
 */

type DecisionKey = "approved" | "pending" | "rejected";

const DECISION: Record<
  DecisionKey,
  { label: string; pill: string; dot: string }
> = {
  pending: {
    label: "Pending",
    pill: "bg-amber-50 text-amber-700 ring-amber-200/70 dark:bg-amber-400/15 dark:text-amber-300 dark:ring-amber-300/20",
    dot: "bg-amber-500",
  },
  approved: {
    label: "Approved",
    pill: "bg-emerald-50 text-emerald-700 ring-emerald-200/70 dark:bg-emerald-400/15 dark:text-emerald-300 dark:ring-emerald-300/20",
    dot: "bg-emerald-500",
  },
  rejected: {
    label: "Declined",
    pill: "bg-rose-50 text-rose-700 ring-rose-200/70 dark:bg-rose-400/15 dark:text-rose-300 dark:ring-rose-300/20",
    dot: "bg-rose-500",
  },
};
const OTHER = {
  pill: "bg-gray-100 text-gray-600 ring-gray-200 dark:bg-white/5 dark:text-gray-300 dark:ring-white/10",
  dot: "bg-gray-400",
};

/** One colour per leave type: the leaf's header band and the type chip. */
const TYPE: Record<string, { band: string; chip: string }> = {
  annual: {
    band: "bg-brand-600",
    chip: "bg-brand-50 text-brand-700 dark:bg-brand-400/15 dark:text-brand-200",
  },
  sick: {
    band: "bg-rose-500",
    chip: "bg-rose-50 text-rose-700 dark:bg-rose-400/15 dark:text-rose-300",
  },
  casual: {
    band: "bg-amber-500",
    chip: "bg-amber-50 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300",
  },
  unpaid: {
    band: "bg-gray-500",
    chip: "bg-gray-100 text-gray-600 dark:bg-white/5 dark:text-gray-300",
  },
  maternity: {
    band: "bg-[var(--tone-leave)]",
    chip: "bg-[var(--tone-leave-soft)] text-[var(--tone-leave-text)]",
  },
  paternity: {
    band: "bg-[var(--tone-remote)]",
    chip: "bg-[var(--tone-remote-soft)] text-[var(--tone-remote-text)]",
  },
};
const typeOf = (t: string) => TYPE[t] || TYPE.annual;

const cap = (s: string) => s.replace(/^\w/, (c) => c.toUpperCase());

type Filter = "all" | DecisionKey;
const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Declined" },
];

interface Props {
  title: string;
  caption: string;
  items: any[];
  loading: boolean;
  isAdmin: boolean;
  onOpen: () => void;
  viewAllLabel: string;
}

const RecentRequests: React.FC<Props> = ({
  title,
  caption,
  items,
  loading,
  isAdmin,
  onOpen,
  viewAllLabel,
}) => {
  const fmt = useFormatters();
  const [filter, setFilter] = React.useState<Filter>("all");

  const counts = React.useMemo(() => {
    const c: Record<Filter, number> = {
      all: items.length,
      pending: 0,
      approved: 0,
      rejected: 0,
    };
    for (const l of items) {
      if (l?.status in DECISION) c[l.status as DecisionKey] += 1;
    }
    return c;
  }, [items]);

  const shown =
    filter === "all" ? items : items.filter((l) => l?.status === filter);

  const short = (v: any) =>
    v ? fmt.date(v, { month: "short", day: "numeric" }) : "-";
  const span = (l: any) => {
    const a = short(l.startDate);
    const b = l.endDate ? short(l.endDate) : a;
    return a === b ? a : `${a} - ${b}`;
  };
  const ago = (l: any) => {
    const raised = l.createdAt || l.appliedDate || l.startDate;
    try {
      return raised
        ? formatDistanceToNowStrict(new Date(raised), { addSuffix: true })
        : "";
    } catch {
      return "";
    }
  };

  return (
    <Card className="flex flex-col">
      <CardHead
        title={title}
        caption={caption}
        action={<HeadLink onClick={onOpen}>{viewAllLabel}</HeadLink>}
      />

      {!loading && items.length > 0 && (
        <div
          role="tablist"
          aria-label="Filter requests"
          className="-mx-1 mt-4 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none]"
        >
          {FILTERS.map((f) => {
            const active = filter === f.key;
            const n = counts[f.key];
            return (
              <button
                key={f.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(f.key)}
                className={`deck-focus inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12.5px] font-semibold transition-colors ${
                  active
                    ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900"
                    : "bg-[var(--deck-well)] text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
                }`}
              >
                {f.key !== "all" && (
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${DECISION[f.key as DecisionKey].dot}`}
                  />
                )}
                {f.label}
                <span
                  className={`tabular-nums ${active ? "opacity-70" : "text-gray-400 dark:text-gray-500"}`}
                >
                  {n}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-3 flex-1">
        {loading ? (
          <div className="space-y-3 pt-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <Shimmer className="h-12 w-11" />
                <Shimmer className="h-4 flex-1" />
                <Shimmer className="h-6 w-20 !rounded-full" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyNote
            icon={InboxIcon}
            title="No requests yet"
            text="Requests will appear here as they come in."
          />
        ) : shown.length === 0 ? (
          <p className="rounded-2xl bg-[var(--deck-well)] px-4 py-6 text-center text-[13px] text-gray-500 dark:text-gray-400">
            Nothing {FILTERS.find((f) => f.key === filter)?.label.toLowerCase()}{" "}
            among these requests.
          </p>
        ) : (
          <ul className="space-y-2">
            {shown.map((leave) => {
              const who =
                typeof leave.employee === "object" ? leave.employee : null;
              const type = String(leave.leaveType || "leave").toLowerCase();
              const tone = typeOf(type);
              const known = DECISION[leave.status as DecisionKey];
              const decision = known || {
                ...OTHER,
                label: cap(String(leave.status || "-")),
              };
              const days = leave.totalDays ?? 1;
              const start = leave.startDate ? new Date(leave.startDate) : null;
              const reason = String(leave.reason || "").trim();
              const name = who?.name || "Unknown";

              return (
                <li key={leave._id}>
                  <button
                    type="button"
                    onClick={onOpen}
                    aria-label={`${isAdmin ? `${name}, ` : ""}${cap(type)} leave, ${span(leave)}, ${days} ${days === 1 ? "day" : "days"}, ${decision.label}`}
                    className="deck-focus group relative flex w-full items-center gap-3.5 rounded-2xl border border-[var(--deck-line)] bg-[var(--deck-card)] px-3.5 py-3 text-left transition-all hover:-translate-y-px hover:border-brand-200 hover:shadow-[0_6px_18px_-10px_rgba(15,23,42,0.25)] dark:hover:border-brand-400/30 sm:gap-4"
                  >
                    {/* A calendar leaf for the first day off. */}
                    <span
                      aria-hidden
                      className="flex w-11 shrink-0 flex-col overflow-hidden rounded-xl bg-[var(--deck-well)] text-center"
                    >
                      <span
                        className={`py-[3px] text-[9.5px] font-bold uppercase tracking-[0.12em] text-white ${tone.band}`}
                      >
                        {start ? fmt.date(start, { month: "short" }) : "-"}
                      </span>
                      <span className="py-1 font-display text-[18px] font-bold leading-tight tabular-nums text-gray-900 dark:text-white">
                        {start ? start.getDate() : "-"}
                      </span>
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="flex min-w-0 items-center gap-2">
                        {isAdmin && (
                          <Face
                            name={name}
                            src={who?.profilePicture}
                            size={22}
                          />
                        )}
                        <span className="truncate text-[14px] font-semibold text-gray-900 dark:text-gray-100">
                          {isAdmin ? name : `${cap(type)} leave`}
                        </span>
                        {isAdmin && (
                          <span
                            className={`hidden shrink-0 rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold sm:inline ${tone.chip}`}
                          >
                            {cap(type)}
                          </span>
                        )}
                      </span>
                      <span className="mt-1 flex min-w-0 items-center gap-1.5 text-[12.5px] text-gray-500 dark:text-gray-400">
                        <span className="shrink-0 tabular-nums text-gray-700 dark:text-gray-300">
                          {span(leave)}
                        </span>
                        <span
                          aria-hidden
                          className="text-gray-300 dark:text-gray-600"
                        >
                          /
                        </span>
                        <span className="shrink-0 tabular-nums">
                          {days} {days === 1 ? "day" : "days"}
                        </span>
                        {reason && (
                          <>
                            <span
                              aria-hidden
                              className="hidden text-gray-300 dark:text-gray-600 sm:inline"
                            >
                              /
                            </span>
                            <span className="hidden truncate sm:inline">
                              {reason}
                            </span>
                          </>
                        )}
                      </span>
                    </span>

                    <span className="flex shrink-0 flex-col items-end gap-1">
                      <span
                        className={`inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[11.5px] font-semibold ring-1 ring-inset ${decision.pill}`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${decision.dot}`}
                        />
                        {decision.label}
                      </span>
                      <span className="whitespace-nowrap text-[11px] text-gray-400 dark:text-gray-500">
                        {ago(leave)}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Card>
  );
};

export default RecentRequests;
