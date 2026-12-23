import React from "react";
import {
  ArrowTrendingUpIcon,
  ClockIcon,
  UsersIcon,
} from "@heroicons/react/24/outline";
import { useFormatters } from "../../../i18n/useFormatters";
import type {
  RosterDateTotals,
  RosterDayRow,
} from "../../attendance/RosterTables";
import SmoothArea, { type AreaPoint } from "./SmoothArea";
import { Card, Shimmer } from "./primitives";
import { CountUp } from "./motionKit";
import { ChartSkeleton } from "../../Skeletons";

/**
 * The trend: one smooth line over the last few working days.
 *
 * For an admin it is the company - how many were in, how many were late, how
 * many were away, day by day, from the roster's per-day totals. For an
 * employee it is themselves - when they arrived against the cut-off, and how
 * long their days ran, from their own roster rows.
 *
 * Both read the roster the attendance page reads, so a day here is the same
 * day there. Only working days the device or the schedule reported are
 * plotted; a weekend is not a dip.
 */

export type TrendRange = 14 | 30;

type TeamProps = {
  mode: "team";
  days: RosterDateTotals[];
};
type SelfProps = {
  mode: "self";
  rows: RosterDayRow[];
  cutoffTime?: string;
};
type Props = (TeamProps | SelfProps) & {
  loading: boolean;
  range: TrendRange;
  onRange: (r: TrendRange) => void;
};

/** "9:15 AM" -> 555. Null for anything else. */
export const clockMinutes = (text?: string | null): number | null => {
  if (!text) return null;
  const m = /^\s*(\d{1,2}):(\d{2})\s*([AaPp][Mm])?\s*$/.exec(text);
  if (!m) return null;
  let h = Number(m[1]) % 12;
  if (!m[3]) h = Number(m[1]);
  else if (m[3].toLowerCase() === "pm") h += 12;
  return h * 60 + Number(m[2]);
};

const clockText = (minutes: number) => {
  const h24 = Math.floor(minutes / 60);
  const mm = String(Math.round(minutes % 60)).padStart(2, "0");
  const suffix = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 || 12;
  return `${h12}:${mm} ${suffix}`;
};

const hoursText = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return m ? `${h}h ${m}m` : `${h}h`;
};

/** "2026-12-21" as a local date, so the label never slides a day. */
const localDay = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};

const median = (values: number[]) => {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};

const TEAM_TABS = [
  { key: "present", label: "In" },
  { key: "late", label: "Late" },
  { key: "away", label: "Away" },
] as const;
const SELF_TABS = [
  { key: "arrival", label: "Arrivals" },
  { key: "hours", label: "Hours" },
] as const;

const TrendCard: React.FC<Props> = (props) => {
  const { loading, range, onRange } = props;
  const fmt = useFormatters();
  const [teamTab, setTeamTab] =
    React.useState<(typeof TEAM_TABS)[number]["key"]>("present");
  const [selfTab, setSelfTab] =
    React.useState<(typeof SELF_TABS)[number]["key"]>("arrival");

  const dayLabel = (iso: string) => {
    const d = localDay(iso);
    return {
      label: fmt.date(d, { weekday: "short" }).replace(".", "").slice(0, 2),
      sub: String(d.getDate()),
      long: fmt.date(d, { weekday: "short", month: "short", day: "numeric" }),
    };
  };

  let points: AreaPoint[] = [];
  let format: (v: number) => string = (v) => String(v);
  let reference: { value: number; label: string } | undefined;
  let invert = false;
  let icon = UsersIcon;
  let summary: { figure: string; caption: string; extra?: string } | null =
    null;
  let aria = "";

  if (props.mode === "team") {
    const days = [...props.days].sort((a, b) => a.date.localeCompare(b.date));
    const pick = (d: RosterDateTotals) =>
      teamTab === "present"
        ? d.onTime + d.late + d.workFromHome
        : teamTab === "late"
          ? d.late
          : d.absent + d.onLeave;
    const noun =
      teamTab === "present" ? "in" : teamTab === "late" ? "late" : "away";
    points = days.map((d) => {
      const l = dayLabel(d.date);
      return {
        key: d.date,
        label: l.label,
        sub: l.sub,
        value: pick(d),
        note: `${noun} on ${l.long}`,
      };
    });
    format = (v) => `${v} ${v === 1 ? "person" : "people"}`;
    icon = teamTab === "late" ? ClockIcon : UsersIcon;
    const vals = points.map((p) => p.value as number);
    if (vals.length) {
      const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
      const peak = Math.max(...vals);
      summary = {
        figure:
          avg >= 10
            ? String(Math.round(avg))
            : avg.toFixed(1).replace(/\.0$/, ""),
        caption: `${noun} on an average day`,
        extra: `Highest ${peak} over ${vals.length} working days`,
      };
    }
    aria = `People ${noun} per working day over the last ${vals.length} days`;
  } else {
    const rows = [...props.rows].sort((a, b) => a.date.localeCompare(b.date));
    const cutoff = clockMinutes(props.cutoffTime);
    if (selfTab === "arrival") {
      points = rows.map((r) => {
        const l = dayLabel(r.date);
        const v = clockMinutes(r.checkIn);
        return {
          key: r.date,
          label: l.label,
          sub: l.sub,
          value: v,
          note:
            v === null
              ? undefined
              : `${r.status === "Late" ? "late" : "in"} on ${l.long}`,
        };
      });
      format = clockText;
      invert = true;
      icon = ClockIcon;
      if (cutoff !== null)
        reference = { value: cutoff, label: `Cut-off ${props.cutoffTime}` };
      const vals = points
        .map((p) => p.value)
        .filter((v): v is number => v !== null);
      if (vals.length) {
        const onTime = rows.filter((r) => r.status === "On time").length;
        summary = {
          figure: clockText(median(vals)),
          caption: "your usual arrival",
          extra: `On time ${onTime} of ${vals.length} days in`,
        };
      }
      aria = "Your arrival time on each working day";
    } else {
      points = rows.map((r) => {
        const l = dayLabel(r.date);
        const v =
          r.workedMinutes && r.workedMinutes > 0 ? r.workedMinutes : null;
        return {
          key: r.date,
          label: l.label,
          sub: l.sub,
          value: v,
          note: v === null ? undefined : `worked on ${l.long}`,
        };
      });
      format = hoursText;
      icon = ArrowTrendingUpIcon;
      const vals = points
        .map((p) => p.value)
        .filter((v): v is number => v !== null);
      if (vals.length) {
        const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
        summary = {
          figure: hoursText(avg),
          caption: "an average working day",
          extra: `Across ${vals.length} days with two punches`,
        };
      }
      aria = "Hours worked on each working day";
    }
  }

  const tabs = props.mode === "team" ? TEAM_TABS : SELF_TABS;
  const activeTab = props.mode === "team" ? teamTab : selfTab;
  const setTab = (key: string) =>
    props.mode === "team"
      ? setTeamTab(key as typeof teamTab)
      : setSelfTab(key as typeof selfTab);
  const hasData = points.some((p) => p.value !== null);

  return (
    <Card tone="tint" className="flex flex-col" label="Trend">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="What the chart shows"
          className="flex gap-6"
        >
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={activeTab === t.key}
              onClick={() => setTab(t.key)}
              className="deck-tab deck-focus"
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="deck-pills" role="group" aria-label="Range">
          {([14, 30] as TrendRange[]).map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={range === r}
              onClick={() => onRange(r)}
            >
              {r === 14 ? "2 weeks" : "Month"}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-1 flex-col">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          {loading ? (
            <div>
              <Shimmer className="h-8 w-24" />
              <Shimmer className="mt-2 h-3.5 w-28" />
            </div>
          ) : summary ? (
            <>
              <div className="flex items-baseline gap-2.5">
                <p className="deck-figure text-[30px] text-gray-900 dark:text-white">
                  <CountUp value={summary.figure} />
                </p>
                <p className="text-[13px] text-gray-600 dark:text-gray-300">
                  {summary.caption}
                </p>
              </div>
              {summary.extra && (
                <p className="inline-flex h-7 items-center rounded-full bg-white/70 px-3 text-[12px] font-medium text-gray-600 ring-1 ring-inset ring-[var(--deck-edge)] dark:bg-white/5 dark:text-gray-300">
                  {summary.extra}
                </p>
              )}
            </>
          ) : null}
        </div>

        <div className="mt-auto min-w-0 pt-4">
          {loading ? (
            <ChartSkeleton />
          ) : hasData ? (
            <SmoothArea
              points={points}
              format={format}
              reference={reference}
              invert={invert}
              icon={icon}
              ariaLabel={aria}
              height={170}
            />
          ) : (
            <div className="grid h-[200px] place-items-center rounded-2xl border border-dashed border-brand-300/50 text-center dark:border-white/10">
              <div className="px-6">
                <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                  Nothing to plot yet
                </p>
                <p className="mt-1 text-[12.5px] text-gray-500 dark:text-gray-400">
                  {props.mode === "team"
                    ? "Days appear here once the device reports them."
                    : "Your days appear here once the device records your punches."}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
};

export default TrendCard;
