import type { LeaveRow } from "../leaveParts";

/**
 * Words, colours and date arithmetic shared by the leave studio's pieces,
 * so the board, the pass and the pop-ups describe a request the same way.
 */

export const DAY = 86_400_000;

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

/** One colour per leave type, as a CSS colour for inline styles. */
const TYPE_INK: Record<string, string> = {
  annual: "rgb(var(--brand-600))",
  sick: "rgb(var(--danger-500))",
  casual: "rgb(var(--warning-500))",
  emergency: "rgb(var(--danger-400))",
  maternity: "var(--tone-leave)",
  paternity: "var(--tone-remote)",
  unpaid: "rgb(var(--gray-500))",
};
export const typeInk = (t?: string) =>
  TYPE_INK[String(t || "").toLowerCase()] || TYPE_INK.annual;

export const typeLabel = (t?: string) => {
  const s = String(t || "leave");
  return s.charAt(0).toUpperCase() + s.slice(1);
};

/** The decision states. Declined is what the reader sees for "rejected". */
export const STATUS: Record<string, { label: string; ink: string }> = {
  pending: { label: "Pending", ink: "rgb(var(--warning-500))" },
  approved: { label: "Approved", ink: "rgb(var(--success-500))" },
  rejected: { label: "Declined", ink: "rgb(var(--danger-500))" },
};
export const statusOf = (s?: string) =>
  STATUS[String(s || "pending").toLowerCase()] || {
    label: typeLabel(s),
    ink: "rgb(var(--gray-400))",
  };

export const dayStart = (v?: string | Date) => {
  const d = v ? new Date(v) : new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

export const shortDay = (v?: string) => {
  if (!v) return "-";
  const d = new Date(v);
  return Number.isNaN(d.getTime())
    ? "-"
    : `${MONTHS[d.getMonth()]} ${d.getDate()}`;
};

export const monthShort = (v?: string) => {
  const d = new Date(v || "");
  return Number.isNaN(d.getTime()) ? "-" : MONTHS[d.getMonth()];
};

/** "Jan 10", "Jan 10 - 12", "Jan 30 - Feb 2". */
export const rangeText = (start?: string, end?: string) => {
  if (!start) return "-";
  const s = new Date(start);
  const e = new Date(end || start);
  if (dayStart(s) === dayStart(e)) return shortDay(start);
  if (s.getMonth() === e.getMonth() && s.getFullYear() === e.getFullYear())
    return `${shortDay(start)} - ${e.getDate()}`;
  return `${shortDay(start)} - ${shortDay(end)}`;
};

/** How soon a request starts, and whether that is soon enough to worry. */
export const startsIn = (start: string) => {
  const diff = Math.round((dayStart(start) - dayStart()) / DAY);
  if (diff === 0) return { text: "Starts today", urgent: true };
  if (diff === 1) return { text: "Starts tomorrow", urgent: true };
  if (diff > 1) return { text: `Starts in ${diff} days`, urgent: diff <= 3 };
  if (diff === -1) return { text: "Started yesterday", urgent: true };
  return { text: `Started ${-diff} days ago`, urgent: true };
};

export const ago = (v?: string) => {
  if (!v) return "";
  const days = Math.round((dayStart() - dayStart(v)) / DAY);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  return `on ${shortDay(v)}`;
};

export const personId = (leave: LeaveRow) => {
  const e = leave.employee;
  return typeof e === "object" && e ? e._id || e.name || "" : e || "";
};

export const overlaps = (l: LeaveRow, a: number, b: number) =>
  dayStart(l.startDate) <= b && dayStart(l.endDate) >= a;
