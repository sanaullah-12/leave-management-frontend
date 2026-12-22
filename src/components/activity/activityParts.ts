import type { LeaveRow } from "../leaves/leaveParts";
import { DAY, dayStart } from "../leaves/studio/studioParts";

/**
 * Shared arithmetic for the My Leave Activity page: the allowance, the year
 * and the request list all read a request through these, so a figure in the
 * hero and the same figure in the list cannot disagree.
 */

/** The three types the yearly allowance is made of. Maternity and paternity
 *  are recorded elsewhere and stay off this page. */
export const CORE = ["annual", "sick", "casual"] as const;
export type CoreType = (typeof CORE)[number];

export interface Bal {
  total: number;
  used: number;
  remaining: number;
}

/** Policy allowance, used when the balance endpoint has nothing for a type. */
const POLICY: Record<CoreType, number> = { annual: 10, sick: 8, casual: 10 };

export const balanceOf = (
  raw: Record<string, Bal> | undefined,
  key: CoreType,
): Bal => raw?.[key] ?? { total: POLICY[key], used: 0, remaining: POLICY[key] };

export const isCore = (l: LeaveRow) =>
  (CORE as readonly string[]).includes(String(l.leaveType).toLowerCase());

export const yearOf = (l: LeaveRow) => new Date(l.startDate).getFullYear();
export const monthOf = (l: LeaveRow) => new Date(l.startDate).getMonth();

export const MONTHS_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export type StatusKey = "" | "pending" | "approved" | "rejected";

/** Whole days from today to a date; negative once it has passed. */
export const daysUntil = (v: string) =>
  Math.round((dayStart(v) - dayStart()) / DAY);

/** True while today falls inside the leave. */
export const isOngoing = (l: LeaveRow) =>
  dayStart(l.startDate) <= dayStart() && dayStart(l.endDate) >= dayStart();

/** Requests still ahead (or running now) that have not been declined,
 *  soonest first. */
export const upcomingOf = (leaves: LeaveRow[]) =>
  leaves
    .filter((l) => l.status !== "rejected" && dayStart(l.endDate) >= dayStart())
    .sort((a, b) => dayStart(a.startDate) - dayStart(b.startDate));

/** Newest first, by the day the leave starts. */
export const byStartDesc = (a: LeaveRow, b: LeaveRow) =>
  dayStart(b.startDate) - dayStart(a.startDate);

export const soft = (ink: string, pct: number) =>
  `color-mix(in srgb, ${ink} ${pct}%, transparent)`;

/** The reviewer's name, whichever shape the API sent it in. */
export const reviewerOf = (l: LeaveRow) =>
  typeof l.reviewedBy === "object" && l.reviewedBy
    ? l.reviewedBy.name || ""
    : "";
