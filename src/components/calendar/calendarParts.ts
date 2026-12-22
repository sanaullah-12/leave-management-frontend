import type { LeaveRow } from "../leaves/leaveParts";
import { employeeOf } from "../leaves/leaveParts";
import { dayStart, DAY } from "../leaves/studio/studioParts";

/**
 * Date arithmetic for the leave calendar: the month grid, the bars that run
 * across a week, and who is away on a day. Weeks start on Monday, the first
 * working day.
 */

export type CalendarView = "month" | "timeline" | "agenda";

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

export const isWeekend = (d: Date) => d.getDay() === 0 || d.getDay() === 6;

export const monthStart = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), 1);

export const monthEnd = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth() + 1, 0);

export const addMonths = (d: Date, n: number) =>
  new Date(d.getFullYear(), d.getMonth() + n, 1);

/** Every day of the month, first to last. */
export const daysOfMonth = (cursor: Date) => {
  const last = monthEnd(cursor).getDate();
  return Array.from(
    { length: last },
    (_, i) => new Date(cursor.getFullYear(), cursor.getMonth(), i + 1),
  );
};

/** The month as whole Monday-to-Sunday weeks, spilling into its neighbours. */
export const monthWeeks = (cursor: Date): Date[][] => {
  const first = monthStart(cursor);
  const lead = (first.getDay() + 6) % 7;
  const start = new Date(first.getFullYear(), first.getMonth(), 1 - lead);
  const last = monthEnd(cursor);
  const weeks: Date[][] = [];
  const d = new Date(start);
  while (d <= last) {
    const week: Date[] = [];
    for (let i = 0; i < 7; i++) {
      week.push(new Date(d));
      d.setDate(d.getDate() + 1);
    }
    weeks.push(week);
  }
  return weeks;
};

/** Requests that take someone out: rejected and cancelled ones never do. */
export const isAbsence = (l: LeaveRow) =>
  l.status === "approved" || l.status === "pending";

export const covers = (l: LeaveRow, day: Date) => {
  const t = dayStart(day);
  return dayStart(l.startDate) <= t && dayStart(l.endDate) >= t;
};

export const awayOn = (leaves: LeaveRow[], day: Date) =>
  leaves.filter((l) => covers(l, day));

export const personKey = (l: LeaveRow) => {
  const e = employeeOf(l) as { _id?: string; name?: string };
  return e._id || e.name || l._id;
};

export const nameOf = (l: LeaveRow) => employeeOf(l).name || "Employee";

/** Which day of the request a date is: "Day 3 of 5". */
export const progressOf = (l: LeaveRow, day: Date) => {
  const total =
    Math.round((dayStart(l.endDate) - dayStart(l.startDate)) / DAY) + 1;
  const index = Math.round((dayStart(day) - dayStart(l.startDate)) / DAY) + 1;
  return { index, total };
};

export interface Segment {
  leave: LeaveRow;
  /** Column the bar starts in, 0 to 6. */
  col: number;
  span: number;
  lane: number;
  /** The request starts (head) or ends (tail) inside this week. */
  head: boolean;
  tail: boolean;
}

/**
 * The bars of one week. Each request is clipped to the week and dropped into
 * the first lane free from its first day, longest first, so long absences
 * keep a steady lane and short ones fill the gaps.
 */
export const weekSegments = (week: Date[], leaves: LeaveRow[]) => {
  const a = dayStart(week[0]);
  const b = dayStart(week[6]);
  const inWeek = leaves
    .filter((l) => dayStart(l.startDate) <= b && dayStart(l.endDate) >= a)
    .sort(
      (x, y) =>
        dayStart(x.startDate) - dayStart(y.startDate) ||
        dayStart(y.endDate) - dayStart(x.endDate),
    );
  const laneEnds: number[] = [];
  const segs: Segment[] = inWeek.map((leave) => {
    const s = Math.max(dayStart(leave.startDate), a);
    const e = Math.min(dayStart(leave.endDate), b);
    const col = Math.round((s - a) / DAY);
    const end = Math.round((e - a) / DAY);
    let lane = laneEnds.findIndex((last) => last < col);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(end);
    } else laneEnds[lane] = end;
    return {
      leave,
      col,
      span: end - col + 1,
      lane,
      head: dayStart(leave.startDate) >= a,
      tail: dayStart(leave.endDate) <= b,
    };
  });
  return { segs, lanes: laneEnds.length };
};

/** "Today", "Tomorrow", "In 4 days", "3 days ago". */
export const relativeDay = (day: Date) => {
  const diff = Math.round((dayStart(day) - dayStart()) / DAY);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  return diff > 0 ? `In ${diff} days` : `${-diff} days ago`;
};

/** A soft version of a CSS colour, for washes behind text in that colour. */
export const soft = (ink: string, pct: number) =>
  `color-mix(in srgb, ${ink} ${pct}%, transparent)`;

/** The stripes laid over public holidays. */
export const HOLIDAY_STRIPES =
  "repeating-linear-gradient(135deg, rgb(var(--danger-400) / 0.10) 0 6px, transparent 6px 12px)";
