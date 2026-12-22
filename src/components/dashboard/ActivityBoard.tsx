import React from "react";
import { ArrowUpRightIcon } from "@heroicons/react/24/outline";
import Avatar from "../Avatar";

/**
 * The Activity tab: what happened (a timeline, grouped by when), what is
 * coming (the next day off as a countdown) and who is around (faces grouped by
 * state). Three different questions, so three different shapes.
 */

/* ------------------------------------------------------------------ */
/* Timeline                                                            */
/* ------------------------------------------------------------------ */

const STATUS_INK: Record<string, string> = {
  approved: "var(--success)",
  pending: "var(--warning)",
  rejected: "var(--danger)",
  cancelled: "var(--text-muted)",
};

const DAY = 86_400_000;

const bucketOf = (d: Date) => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const diff = start.getTime() - new Date(d).setHours(0, 0, 0, 0);
  if (diff <= 0) return "Today";
  if (diff <= DAY) return "Yesterday";
  if (diff <= 6 * DAY) return "This week";
  return "Earlier";
};

const ago = (d: Date) => {
  const mins = Math.round((Date.now() - d.getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const h = Math.round(mins / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.round(h / 24);
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

const fmtRange = (a?: string, b?: string) => {
  if (!a) return "";
  const s = new Date(a);
  const opt: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" };
  if (!b || new Date(b).toDateString() === s.toDateString())
    return s.toLocaleDateString(undefined, opt);
  return `${s.toLocaleDateString(undefined, opt)} - ${new Date(b).toLocaleDateString(undefined, opt)}`;
};

export const RecentTimeline: React.FC<{
  items: any[];
  isAdmin: boolean;
  statusLabel: (s?: string) => string;
  onOpen: (leave: any) => void;
  empty: React.ReactNode;
}> = ({ items, isAdmin, statusLabel, onOpen, empty }) => {
  if (!items.length) return <>{empty}</>;

  const groups: { label: string; rows: { leave: any; at: Date }[] }[] = [];
  for (const leave of items) {
    const at = new Date(
      leave.createdAt || leave.appliedDate || leave.startDate || Date.now(),
    );
    const label = bucketOf(at);
    const g = groups.find((x) => x.label === label);
    if (g) g.rows.push({ leave, at });
    else groups.push({ label, rows: [{ leave, at }] });
  }

  return (
    <div className="space-y-6">
      {groups.map((g) => (
        <div key={g.label}>
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-gray-400 dark:text-gray-500">
            {g.label}
          </p>
          <ol className="relative">
            {/* The spine */}
            <span
              aria-hidden
              className="absolute bottom-4 left-[17px] top-4 w-px bg-[var(--border-default)]"
            />
            {g.rows.map(({ leave, at }) => {
              const who =
                typeof leave.employee === "object" && leave.employee?.name
                  ? leave.employee
                  : null;
              const days = leave.totalDays ?? 1;
              const type = String(leave.leaveType || "leave").toLowerCase();
              return (
                <li key={leave._id}>
                  <button
                    type="button"
                    onClick={() => onOpen(leave)}
                    className="group relative flex w-full items-start gap-4 rounded-xl py-2.5 pr-2 text-left transition-colors hover:bg-[var(--pane-well)]"
                  >
                    <span className="relative z-10 shrink-0 rounded-full bg-[var(--pane-solid)]">
                      {isAdmin && who ? (
                        <Avatar
                          src={who.profilePicture}
                          name={who.name}
                          size="sm"
                          className="h-9 w-9 ring-4 ring-[color:var(--surface-base)]"
                        />
                      ) : (
                        <span className="grid h-9 w-9 place-items-center rounded-full bg-[var(--surface-base)]">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{
                              background:
                                STATUS_INK[leave.status] || "var(--text-muted)",
                            }}
                          />
                        </span>
                      )}
                      {isAdmin && who && (
                        <span
                          className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full ring-2 ring-[color:var(--surface-base)]"
                          style={{
                            background:
                              STATUS_INK[leave.status] || "var(--text-muted)",
                          }}
                        />
                      )}
                    </span>
                    <span className="min-w-0 flex-1 pt-0.5">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="text-sm text-gray-600 dark:text-gray-300">
                          {isAdmin && who ? (
                            <span className="font-semibold text-gray-900 dark:text-white">
                              {who.name}
                            </span>
                          ) : (
                            <span className="font-semibold text-gray-900 dark:text-white">
                              You
                            </span>
                          )}{" "}
                          asked for {days} {days === 1 ? "day" : "days"} of{" "}
                          <span className="font-medium capitalize text-gray-900 dark:text-gray-100">
                            {type}
                          </span>{" "}
                          leave
                        </span>
                        <span className="shrink-0 text-xs tabular-nums text-gray-400 dark:text-gray-500">
                          {ago(at)}
                        </span>
                      </span>
                      <span className="mt-1 flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                        <span
                          className="font-semibold"
                          style={{
                            color: STATUS_INK[leave.status] || undefined,
                          }}
                        >
                          {statusLabel(leave.status)}
                        </span>
                        <span aria-hidden>·</span>
                        {fmtRange(leave.startDate, leave.endDate)}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      ))}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Next day off                                                        */
/* ------------------------------------------------------------------ */

export interface HolidayItem {
  date: Date;
  name: string;
}

export const HolidayCountdown: React.FC<{
  holidays: HolidayItem[];
  onOpenCalendar: () => void;
  calendarLabel: string;
}> = ({ holidays, onOpenCalendar, calendarLabel }) => {
  if (!holidays.length) return null;
  const [next, ...rest] = holidays;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Math.round(
    (new Date(next.date).setHours(0, 0, 0, 0) - today.getTime()) / DAY,
  );
  const when = next.date.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <section>
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gray-400 dark:text-gray-500">
        Next day off
      </p>
      <div className="mt-2 flex items-baseline gap-3">
        <span className="font-display text-[44px] font-bold leading-none tracking-[-0.04em] tabular-nums text-gray-900 dark:text-white">
          {days <= 0 ? "Today" : days}
        </span>
        {days > 0 && (
          <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
            {days === 1 ? "day to go" : "days to go"}
          </span>
        )}
      </div>
      <p className="mt-2 text-[15px] font-semibold text-gray-900 dark:text-gray-100">
        {next.name}
      </p>
      <p className="text-[13px] text-gray-500 dark:text-gray-400">{when}</p>

      {rest.length > 0 && (
        <ul className="mt-5 space-y-2 border-t border-[var(--pane-divider)] pt-4">
          {rest.map((h) => (
            <li key={h.name} className="flex items-baseline gap-3 text-sm">
              <span className="w-14 shrink-0 text-xs font-semibold uppercase tabular-nums text-brand-700 dark:text-brand-300">
                {h.date.toLocaleDateString(undefined, {
                  month: "short",
                  day: "2-digit",
                })}
              </span>
              <span className="truncate text-gray-700 dark:text-gray-300">
                {h.name}
              </span>
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        onClick={onOpenCalendar}
        className="mt-4 inline-flex items-center gap-1 text-[13px] font-semibold text-brand-700 transition-colors hover:text-brand-900 dark:text-brand-300 dark:hover:text-white"
      >
        {calendarLabel}
        <ArrowUpRightIcon className="h-3.5 w-3.5" />
      </button>
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* Who is around                                                       */
/* ------------------------------------------------------------------ */

export interface PresenceMember {
  _id?: string;
  name?: string;
  profilePicture?: string;
  availability: { labelKey: string; rank: number; dot: string; text: string };
}

const STACK = 7;

export const TeamPresence: React.FC<{
  members: PresenceMember[];
  label: (key: string) => string;
  onOpen: (id: string) => void;
  empty: string;
}> = ({ members, label, onOpen, empty }) => {
  const groups: {
    key: string;
    dot: string;
    rank: number;
    people: PresenceMember[];
  }[] = [];
  for (const m of members) {
    const key = m.availability.labelKey;
    const g = groups.find((x) => x.key === key);
    if (g) g.people.push(m);
    else
      groups.push({
        key,
        dot: m.availability.dot,
        rank: m.availability.rank,
        people: [m],
      });
  }
  groups.sort((a, b) => a.rank - b.rank);

  return (
    <section>
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gray-400 dark:text-gray-500">
        Who's around
      </p>
      {!members.length ? (
        <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">{empty}</p>
      ) : (
        <ul className="mt-3 divide-y divide-[var(--pane-divider)]">
          {groups.map((g) => (
            <li key={g.key} className="flex items-center gap-4 py-3">
              <div className="w-28 shrink-0">
                <p className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                  <span className={`h-2 w-2 rounded-full ${g.dot}`} />
                  {g.people.length}
                </p>
                <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                  {label(g.key)}
                </p>
              </div>
              <div className="flex min-w-0 flex-1 items-center">
                <div className="flex -space-x-2">
                  {g.people.slice(0, STACK).map((p) => (
                    <button
                      key={p._id || p.name}
                      type="button"
                      title={p.name}
                      onClick={() => p._id && onOpen(p._id)}
                      className="rounded-full bg-[var(--pane-solid)] transition-transform hover:z-10 hover:-translate-y-0.5"
                    >
                      <Avatar
                        src={p.profilePicture}
                        name={p.name || "Unknown"}
                        size="sm"
                        className="h-8 w-8 ring-2 ring-[color:var(--surface-base)]"
                      />
                    </button>
                  ))}
                </div>
                {g.people.length > STACK && (
                  <span className="ml-2 text-xs font-semibold text-gray-500 dark:text-gray-400">
                    +{g.people.length - STACK}
                  </span>
                )}
                {g.people.length <= 2 && (
                  <span className="ml-3 truncate text-xs text-gray-500 dark:text-gray-400">
                    {g.people.map((p) => p.name).join(", ")}
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
