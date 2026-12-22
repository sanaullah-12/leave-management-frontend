import type React from "react";
import {
  BoltIcon,
  HeartIcon,
  SparklesIcon,
  Square2StackIcon,
  SunIcon,
  UserGroupIcon,
} from "@heroicons/react/24/outline";
import type { LeaveRow } from "../leaves/leaveParts";
import { DAY, dayStart } from "../leaves/studio/studioParts";

/**
 * What the apply page knows about each leave type, and the date arithmetic
 * its calendar and pass share. Days are counted the way the server counts
 * them: every calendar day from the first to the last, inclusive.
 */

export interface TypeInfo {
  key: string;
  label: string;
  hint: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  reasons: string[];
  /** Counted against the yearly allowance. */
  core: boolean;
}

export const TYPES: TypeInfo[] = [
  {
    key: "annual",
    label: "Annual",
    hint: "Holidays and planned time away",
    icon: SunIcon,
    core: true,
    reasons: ["Family vacation", "Travelling home", "A few days to recharge"],
  },
  {
    key: "sick",
    label: "Sick",
    hint: "Illness, injury or a medical visit",
    icon: HeartIcon,
    core: true,
    reasons: [
      "Feeling unwell",
      "Doctor's appointment",
      "Recovering from fever",
    ],
  },
  {
    key: "casual",
    label: "Casual",
    hint: "Short personal errands",
    icon: Square2StackIcon,
    core: true,
    reasons: ["Personal errand", "Bank work", "Family commitment"],
  },
  {
    key: "emergency",
    label: "Emergency",
    hint: "Something urgent and unplanned",
    icon: BoltIcon,
    core: false,
    reasons: ["Family emergency", "Urgent home repair"],
  },
  {
    key: "maternity",
    label: "Maternity",
    hint: "Before and after childbirth",
    icon: SparklesIcon,
    core: false,
    reasons: ["Maternity leave"],
  },
  {
    key: "paternity",
    label: "Paternity",
    hint: "Time with a newborn",
    icon: UserGroupIcon,
    core: false,
    reasons: ["Paternity leave"],
  },
];

export const typeInfo = (key?: string) => TYPES.find((t) => t.key === key);

/** A local date as YYYY-MM-DD, the shape the API takes. */
export const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;

export const fromIso = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (d: Date, n: number) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

export const spanDays = (a: Date, b: Date) =>
  Math.round((dayStart(b) - dayStart(a)) / DAY) + 1;

export const isWeekend = (d: Date) => d.getDay() === 0 || d.getDay() === 6;

/** Monday-start weeks covering a month, padded with nulls. */
export const monthGrid = (cursor: Date) => {
  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const count = new Date(
    cursor.getFullYear(),
    cursor.getMonth() + 1,
    0,
  ).getDate();
  const lead = (first.getDay() + 6) % 7;
  const cells: (Date | null)[] = Array(lead).fill(null);
  for (let i = 1; i <= count; i += 1)
    cells.push(new Date(cursor.getFullYear(), cursor.getMonth(), i));
  while (cells.length % 7) cells.push(null);
  return cells;
};

/** Your own requests that are still live, i.e. not declined. */
export const liveMine = (leaves: LeaveRow[]) =>
  leaves.filter((l) => l.status !== "rejected");

export const leaveOn = (leaves: LeaveRow[], d: Date) =>
  leaves.find(
    (l) =>
      dayStart(l.startDate) <= dayStart(d) &&
      dayStart(l.endDate) >= dayStart(d),
  );

/** Shortcuts offered above the calendar. */
/**
 * Notice rule, mirrored from the server's leavePolicyService: sick and
 * emergency leave may start today, every other type needs NOTICE_DAYS of warning. The server is
 * the authority; this only keeps the calendar from offering refused days.
 */
export const NOTICE_DAYS = 2;
export const sameDayType = (type: string) =>
  !type || type === "sick" || type === "emergency";

/** The first day a request of this type may start on. */
export const earliestStart = (type: string) => {
  const now = new Date();
  const t = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return sameDayType(type) ? t : addDays(t, NOTICE_DAYS);
};

/** Shortcuts that start on or after `earliest`. */
export const quickPicks = (earliest: Date) => {
  const today = new Date();
  const t = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const dow = t.getDay();
  const nextMon = addDays(t, (8 - dow) % 7 || 7);
  const fri = addDays(t, (5 - dow + 7) % 7 || 7);
  return [
    { label: "Today", start: t, end: t },
    { label: "Tomorrow", start: addDays(t, 1), end: addDays(t, 1) },
    { label: "Friday", start: fri, end: fri },
    { label: "Long weekend", start: fri, end: addDays(fri, 3) },
    { label: "Next week", start: nextMon, end: addDays(nextMon, 4) },
  ].filter((p) => p.start >= earliest);
};

export const soft = (ink: string, pct: number) =>
  `color-mix(in srgb, ${ink} ${pct}%, transparent)`;

export const longDay = (d: Date) =>
  d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
