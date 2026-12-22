import type { ToneKey } from "../dashboard/deck/primitives";
import { toneOf } from "../dashboard/deck/primitives";

/**
 * What the people directory knows about a person, and the small judgements
 * every part of it makes the same way: their account state, how long they
 * have been here, and where they are today.
 */

export interface Person {
  _id: string;
  name: string;
  email: string;
  role: "employee" | "admin" | string;
  employeeId?: string;
  department?: string;
  position?: string;
  joinDate?: string;
  phone?: string;
  profilePicture?: string | null;
  status?: "active" | "pending" | "inactive" | string;
  isActive?: boolean;
  createdAt?: string;
  leaveQuota?: Partial<Record<string, number>>;
}

/** Today's roster row for one person, as the attendance server judged it. */
export interface TodayRow {
  employeeId: string;
  status: string;
  checkIn?: string | null;
  lateDisplay?: string | null;
}

export type AccountState = "active" | "invited" | "inactive";

export const accountOf = (p: Person): AccountState =>
  p.status === "pending"
    ? "invited"
    : p.status === "active" && p.isActive !== false
      ? "active"
      : "inactive";

export const ACCOUNT: Record<
  AccountState,
  { label: string; pill: string; dot: string }
> = {
  active: {
    label: "Active",
    pill: "bg-brand-50 text-brand-700 dark:bg-brand-400/15 dark:text-brand-200",
    dot: "bg-brand-500",
  },
  invited: {
    label: "Invited",
    pill: "bg-amber-50 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300",
    dot: "bg-amber-500",
  },
  inactive: {
    label: "Inactive",
    pill: "bg-gray-100 text-gray-500 dark:bg-white/5 dark:text-gray-400",
    dot: "bg-gray-400",
  },
};

/** Where someone is today. An invited or inactive account is not expected in. */
export const todayOf = (
  p: Person,
  rows: Map<string, TodayRow>,
): { tone: ToneKey; label: string; detail?: string } | null => {
  if (accountOf(p) !== "active" || p.role === "admin") return null;
  const row = p.employeeId ? rows.get(String(p.employeeId)) : undefined;
  if (!row) return { tone: "none", label: "Not in yet" };
  const tone = toneOf(row.status);
  if (tone === "onTime" || tone === "late")
    return {
      tone,
      label: tone === "late" ? "Late" : "In office",
      detail: row.checkIn
        ? `${row.checkIn}${tone === "late" && row.lateDisplay ? `, ${row.lateDisplay} late` : ""}`
        : undefined,
    };
  if (tone === "remote") return { tone, label: "Working from home" };
  if (tone === "leave") return { tone, label: "On leave" };
  if (tone === "absent") return { tone: "none", label: "Not in yet" };
  return { tone: "none", label: "Not in yet" };
};

/** "3 years 2 months", "5 months", "Joined this month". */
export const tenureOf = (iso?: string) => {
  if (!iso) return "";
  const from = new Date(iso);
  if (Number.isNaN(from.getTime())) return "";
  const now = new Date();
  let months =
    (now.getFullYear() - from.getFullYear()) * 12 +
    (now.getMonth() - from.getMonth());
  if (now.getDate() < from.getDate()) months -= 1;
  if (months <= 0) return "Joined this month";
  const y = Math.floor(months / 12);
  const m = months % 12;
  const part = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
  return [y ? part(y, "year") : "", m ? part(m, "month") : ""]
    .filter(Boolean)
    .join(" ");
};

export const longDate = (iso?: string) => {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
};

export const deptOf = (p: Person) => p.department?.trim() || "No department";

/** People grouped by department, departments and people in name order. */
export const byDepartment = (people: Person[]) => {
  const groups = new Map<string, Person[]>();
  for (const p of people) {
    const k = deptOf(p);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(p);
  }
  return [...groups.entries()]
    .sort(([a], [b]) =>
      a === "No department" ? 1 : b === "No department" ? -1 : a.localeCompare(b),
    )
    .map(([name, list]) => ({
      name,
      people: list.sort((a, b) => a.name.localeCompare(b.name)),
    }));
};

export const matches = (p: Person, q: string) => {
  const s = q.trim().toLowerCase();
  if (!s) return true;
  return [p.name, p.email, p.employeeId, p.department, p.position]
    .filter(Boolean)
    .some((v) => String(v).toLowerCase().includes(s));
};
