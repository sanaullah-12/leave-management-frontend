import type { EmployeeVoice, VoiceStatus } from "../../types/employeeVoice";

/**
 * The six server statuses read as four stages of one conversation: new,
 * being handled, waiting on the person who raised it, and closed.
 */
export type StageKey = "new" | "handling" | "waiting" | "done";

export const STAGES: {
  key: StageKey;
  label: string;
  employeeLabel: string;
  /** The card pill: same stage, fewer words. */
  short: string;
  employeeShort: string;
  statuses: VoiceStatus[];
  dot: string;
  pill: string;
  fill: string;
}[] = [
  {
    key: "new",
    label: "New",
    short: "New",
    employeeShort: "Sent",
    employeeLabel: "Sent",
    statuses: ["pending"],
    dot: "bg-[rgb(var(--warning-500))]",
    pill: "bg-[rgb(var(--warning-500)/0.12)] text-[color:var(--vd-warn-ink)]",
    fill: "rgb(var(--warning-500))",
  },
  {
    key: "handling",
    label: "In hand",
    short: "In hand",
    employeeShort: "HR is on it",
    employeeLabel: "HR is on it",
    statuses: ["under_review", "in_progress"],
    dot: "bg-brand-500",
    pill: "bg-brand-50 text-brand-700 dark:bg-brand-400/15 dark:text-brand-200",
    fill: "rgb(var(--brand-500))",
  },
  {
    key: "waiting",
    label: "Waiting on employee",
    short: "Awaiting them",
    employeeShort: "Your turn",
    employeeLabel: "Needs your reply",
    statuses: ["waiting_employee"],
    dot: "bg-violet-500",
    pill: "bg-violet-50 text-violet-700 dark:bg-violet-400/15 dark:text-violet-200",
    fill: "rgb(139 92 246)",
  },
  {
    key: "done",
    label: "Closed",
    short: "Closed",
    employeeShort: "Closed",
    employeeLabel: "Closed",
    statuses: ["resolved", "closed"],
    dot: "bg-[rgb(var(--success-500))]",
    pill: "bg-[rgb(var(--success-500)/0.12)] text-[rgb(var(--success-700))] dark:text-[rgb(var(--success-300))]",
    fill: "rgb(var(--success-500))",
  },
];

export const stageOf = (status: VoiceStatus) =>
  STAGES.find((s) => s.statuses.includes(status)) ?? STAGES[0];

const HOUR = 3600000;

/** "3h", "2d", "5w": how long ago, short enough for a card footer. */
export const ago = (iso: string) => {
  const h = Math.max(0, (Date.now() - Date.parse(iso)) / HOUR);
  if (h < 1) return "just now";
  if (h < 24) return `${Math.floor(h)}h ago`;
  const d = Math.floor(h / 24);
  if (d < 14) return `${d}d ago`;
  return `${Math.floor(d / 7)}w ago`;
};

export const waitedText = (iso: string) => {
  const h = (Date.now() - Date.parse(iso)) / HOUR;
  if (h < 24) return `${Math.max(1, Math.floor(h))} hours`;
  const d = Math.floor(h / 24);
  return d === 1 ? "1 day" : `${d} days`;
};

/** Submissions per day for the last `days` days, oldest first. */
export const dailyCounts = (voices: EmployeeVoice[], days = 14) => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - (days - 1));
  const out = Array.from({ length: days }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return { day: d, count: 0 };
  });
  voices.forEach((v) => {
    const i = Math.floor(
      (Date.parse(v.createdAt) - start.getTime()) / (24 * HOUR),
    );
    if (i >= 0 && i < days) out[i].count += 1;
  });
  return out;
};

const PRIORITY_RANK = { urgent: 0, high: 1, medium: 2, low: 3 } as const;

export type SortKey = "newest" | "waiting" | "priority";

export const sortVoices = (list: EmployeeVoice[], sort: SortKey) => {
  const copy = [...list];
  if (sort === "newest")
    copy.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  if (sort === "waiting")
    copy.sort((a, b) => {
      const open = (v: EmployeeVoice) =>
        stageOf(v.status).key === "done" ? 1 : 0;
      return (
        open(a) - open(b) || Date.parse(a.updatedAt) - Date.parse(b.updatedAt)
      );
    });
  if (sort === "priority")
    copy.sort(
      (a, b) =>
        PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] ||
        Date.parse(b.createdAt) - Date.parse(a.createdAt),
    );
  return copy;
};
