import type { WfhRowStatus } from "../../hooks/useWfhSession";
import type { WfhRequest } from "../../hooks/useWorkFromHome";

/**
 * Shared reading of the work from home page.
 *
 * One colour per state of a day and one per state of a request, used the same
 * way by every card, so "working" is the same green on the live floor as on
 * the employee's own console.
 */

export const DAY_TONE: Record<
  WfhRowStatus,
  { label: string; ink: string; soft: string }
> = {
  working: {
    label: "Working",
    ink: "rgb(var(--brand-600))",
    soft: "rgb(var(--brand-500) / 0.12)",
  },
  paused: {
    label: "Paused",
    ink: "rgb(var(--warning-500))",
    soft: "rgb(var(--warning-500) / 0.14)",
  },
  completed: {
    label: "Done for the day",
    ink: "var(--tone-remote)",
    soft: "var(--tone-remote-soft)",
  },
  not_started: {
    label: "Not started",
    ink: "rgb(var(--gray-400))",
    soft: "var(--deck-well)",
  },
};

export const REQUEST_TONE: Record<
  string,
  { label: string; ink: string; soft: string }
> = {
  pending: {
    label: "Pending",
    ink: "rgb(var(--warning-600))",
    soft: "rgb(var(--warning-500) / 0.13)",
  },
  approved: {
    label: "Approved",
    ink: "rgb(var(--brand-700))",
    soft: "rgb(var(--brand-500) / 0.12)",
  },
  rejected: {
    label: "Rejected",
    ink: "rgb(var(--danger-600))",
    soft: "rgb(var(--danger-500) / 0.12)",
  },
  cancelled: {
    label: "Withdrawn",
    ink: "rgb(var(--gray-500))",
    soft: "var(--deck-well)",
  },
};

/** Minutes after midnight from "HH:MM". */
export const hhmmMinutes = (value?: string | null) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(value || ""));
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};

/** Minutes after local midnight for an instant. */
export const instantMinutes = (value: string | number | Date) => {
  const d = new Date(value);
  return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
};

/** "9a", "12p" - an hour label for a compact axis. */
export const hourTick = (minutes: number) => {
  const h = Math.floor(minutes / 60) % 24;
  return `${h % 12 || 12}${h >= 12 ? "p" : "a"}`;
};

export const isoDay = (value: string) => String(value).slice(0, 10);

export const localIso = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;

export const employeeOf = (request: WfhRequest) =>
  typeof request.employee === "object" && request.employee
    ? request.employee
    : null;

export const dateOf = (value: string) => {
  // Request dates arrive as midnight instants; the calendar day is what counts.
  const d = new Date(value);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
};

export const shortDay = (value: string) =>
  dateOf(value).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

export const rangeLabel = (from: string, to: string) =>
  isoDay(from) === isoDay(to)
    ? shortDay(from)
    : `${shortDay(from)} - ${shortDay(to)}`;

export const plural = (n: number, one: string, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`;
