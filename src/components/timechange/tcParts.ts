import type {
  TimeChangeRequest,
  TimeChangeStatus,
} from "../../hooks/useTimeChanges";
import { MAX_AGE_DAYS, clockMinutes } from "../attendance/TimeChangeAction";

/**
 * Shared reading of time change requests for the time change page.
 *
 * The page's one job beyond listing requests is to say what a decision does:
 * an approval moves the day's arrival to the requested time, and that time is
 * only required to be earlier than the machine's. It can still be after the
 * start time, in which case approving shortens the delay but the day stays
 * late. `impactOf` is that check.
 */

export const STATUS: Record<
  TimeChangeStatus,
  { label: string; ink: string; soft: string }
> = {
  pending: {
    label: "Pending",
    ink: "rgb(var(--warning-500))",
    soft: "rgb(var(--warning-500) / 0.13)",
  },
  approved: {
    label: "Approved",
    ink: "var(--success)",
    soft: "color-mix(in srgb, var(--success) 13%, transparent)",
  },
  rejected: {
    label: "Rejected",
    ink: "rgb(var(--danger-500))",
    soft: "rgb(var(--danger-500) / 0.12)",
  },
  cancelled: {
    label: "Withdrawn",
    ink: "rgb(var(--gray-400))",
    soft: "var(--deck-well)",
  },
};

export const STATUS_ORDER: TimeChangeStatus[] = [
  "pending",
  "approved",
  "rejected",
  "cancelled",
];

export const minutesOf = clockMinutes;

/** "9:42" or "9:42 AM" from minutes after midnight. */
export const clockText = (minutes: number, withHalf = false) => {
  const h = Math.floor(minutes / 60);
  const text = `${h % 12 || 12}:${String(minutes % 60).padStart(2, "0")}`;
  return withHalf ? `${text} ${h >= 12 ? "PM" : "AM"}` : text;
};

export const span = (minutes: number) => {
  const m = Math.max(0, Math.round(minutes));
  if (m < 60) return `${m}m`;
  return m % 60
    ? `${Math.floor(m / 60)}h ${m % 60}m`
    : `${Math.floor(m / 60)}h`;
};

export interface Impact {
  machine: number | null;
  requested: number | null;
  due: number | null;
  /** Minutes the request takes off the arrival. */
  saved: number;
  /** Minutes still late after an approval; 0 when it clears the day. */
  stillLate: number;
  clears: boolean;
}

/** What approving a request would do to its day. */
export const impactOf = (request: TimeChangeRequest): Impact => {
  const machine = minutesOf(request.machineCheckInDisplay);
  const requested = minutesOf(request.requestedTime);
  let due = minutesOf(request.judgedAgainst?.cutoffTime);
  if (due == null && machine != null && request.judgedAgainst?.lateMinutes)
    due = machine - request.judgedAgainst.lateMinutes;
  const saved =
    machine != null && requested != null ? Math.max(0, machine - requested) : 0;
  const stillLate =
    requested != null && due != null ? Math.max(0, requested - due) : 0;
  return { machine, requested, due, saved, stillLate, clears: stillLate === 0 };
};

const DAY_MS = 86400000;

const localMidnight = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** Whole days since an instant, by the calendar. */
export const daysSince = (iso: string) =>
  Math.max(
    0,
    Math.round(
      (localMidnight(new Date()) - localMidnight(new Date(iso))) / DAY_MS,
    ),
  );

/** Days left before a late day falls out of the request window. */
export const daysLeftFor = (date: string) =>
  MAX_AGE_DAYS - daysSince(`${date}T00:00:00`);

/** How long a request has waited, in words. */
export const waitedFor = (createdAt: string) => {
  const hours = (Date.now() - new Date(createdAt).getTime()) / 3600000;
  if (hours < 1) return "Just now";
  if (hours < 24) return `${Math.floor(hours)}h waiting`;
  const days = Math.floor(hours / 24);
  return `${days} ${days === 1 ? "day" : "days"} waiting`;
};

/** A pending request becomes overdue after this many days. */
export const OVERDUE_DAYS = 2;

export const dayText = (iso: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, opts);
