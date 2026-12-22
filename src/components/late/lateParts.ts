import type { LateEntry } from "../../hooks/useLateHours";

/**
 * Shared reading of lateness for the late arrivals page.
 *
 * Two scales live here. A band says how bad one morning was; a level says how
 * bad the range is as a whole. Both are about how a reader should react, not
 * about policy: whether a day counts as late at all is decided on the server.
 */

export type Band = "minor" | "habit" | "serious";

export const BANDS: Record<
  Band,
  { label: string; range: string; ink: string; soft: string }
> = {
  minor: {
    label: "Minor",
    range: "up to 5m",
    ink: "rgb(var(--warning-400))",
    soft: "rgb(var(--warning-400) / 0.16)",
  },
  habit: {
    label: "Habit",
    range: "6 to 20m",
    ink: "color-mix(in srgb, rgb(var(--warning-500)) 45%, rgb(var(--danger-500)))",
    soft: "color-mix(in srgb, rgb(var(--warning-500)) 9%, rgb(var(--danger-500) / 0.1))",
  },
  serious: {
    label: "Serious",
    range: "over 20m",
    ink: "rgb(var(--danger-500))",
    soft: "rgb(var(--danger-500) / 0.13)",
  },
};

export const BAND_ORDER: Band[] = ["minor", "habit", "serious"];

export const bandOf = (minutes: number): Band =>
  minutes <= 5 ? "minor" : minutes <= 20 ? "habit" : "serious";

export type Level = "clear" | "watch" | "alert" | "critical";

/** The share of mornings at which each level begins. */
export const LEVEL_AT: Record<Level, number> = {
  clear: 0,
  watch: 0.05,
  alert: 0.12,
  critical: 0.25,
};

export const LEVELS: Record<
  Level,
  { label: string; ink: string; line: string }
> = {
  clear: {
    label: "All clear",
    ink: "var(--success)",
    line: "Nearly every morning started on time.",
  },
  watch: {
    label: "Watch",
    ink: "rgb(var(--warning-500))",
    line: "A few late starts. Worth keeping an eye on.",
  },
  alert: {
    label: "Alert",
    ink: BANDS.habit.ink,
    line: "Late starts are becoming a pattern.",
  },
  critical: {
    label: "Critical",
    ink: "rgb(var(--danger-500))",
    line: "Late starts are routine. Time to act.",
  },
};

export const levelOf = (rate: number): Level =>
  rate >= LEVEL_AT.critical
    ? "critical"
    : rate >= LEVEL_AT.alert
      ? "alert"
      : rate >= LEVEL_AT.watch
        ? "watch"
        : "clear";

/** "2h 5m" from minutes. */
export const duration = (minutes: number) => {
  const m = Math.max(0, Math.round(minutes));
  if (m < 60) return `${m}m`;
  return m % 60
    ? `${Math.floor(m / 60)}h ${m % 60}m`
    : `${Math.floor(m / 60)}h`;
};

/** Minutes after midnight from "HH:MM" or "HH:MM:SS". */
export const clockMinutes = (value?: string | null) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(value || ""));
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};

/** "9:42" from minutes after midnight, without the day half. */
export const shortClock = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  return `${h % 12 || 12}:${String(minutes % 60).padStart(2, "0")}`;
};

/** "9:15 AM" from "09:15". */
export const cutoffLabel = (value?: string | null) => {
  const m = clockMinutes(value);
  if (m == null) return value || "";
  return `${shortClock(m)} ${m >= 720 ? "PM" : "AM"}`;
};

export const dayOf = (iso: string) => new Date(`${iso}T00:00:00`);

export const dayLabel = (iso: string, opts: Intl.DateTimeFormatOptions) =>
  dayOf(iso).toLocaleDateString(undefined, opts);

export type Incident = LateEntry & {
  employeeId?: string;
  name?: string | null;
  department?: string | null;
};
