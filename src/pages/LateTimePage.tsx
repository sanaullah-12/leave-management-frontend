import React, { useMemo, useState } from "react";
import { ExclamationTriangleIcon, LinkIcon } from "@heroicons/react/24/outline";
import { useAuth } from "../context/AuthContext";
import { useLateHours, useLateHoursOverview } from "../hooks/useLateHours";
import type { LateSummary } from "../hooks/useLateHours";
import { Card, EmptyNote } from "../components/dashboard/deck/primitives";
import AlarmHero, { type Figure } from "../components/late/AlarmHero";
import DelaySpread from "../components/late/DelaySpread";
import IncidentLog from "../components/late/IncidentLog";
import EverydayLate from "../components/late/EverydayLate";
import Watchlist from "../components/late/Watchlist";
import { MorningStreak, WeekdayHotspots } from "../components/late/Patterns";
import {
  BANDS,
  LEVELS,
  bandOf,
  cutoffLabel,
  duration,
  levelOf,
  type Band,
  type Incident,
} from "../components/late/lateParts";
import "../styles/late-watch.css";

/**
 * LateTimePage
 * ------------
 * Late arrivals on their own screen, for whoever is reading.
 *
 * An employee sees their own running total and the day-by-day record behind
 * it. An admin sees the whole roster, and can open any one person to get that
 * person's own figures - the same hook over the same range, so the two roles
 * can never be shown different arithmetic for the same days.
 *
 * This is the only place late hours are read. The attendance page keeps the
 * per-day late status on each punch, because that is attendance data, but
 * every total, daily late record and roster ranking lives here. Every figure
 * is derived from the punches on read through useLateHours - nothing is
 * stored here, nothing is editable, and none of it touches a leave balance.
 *
 * The page is drawn as warning signage on the dashboard deck: the share of
 * late mornings sets a level (clear, watch, alert, critical), and the level's
 * colour runs through the alarm panel. Each late arrival is banded by how
 * late it was, and the bands are the filter shared by the chart and the log.
 */

/** Ranges offered in the alarm panel, in days back from today. */
const RANGE_PRESETS = [
  { label: "7 days", days: 7 },
  { label: "Month", days: 30 },
  { label: "Quarter", days: 90 },
  { label: "Year", days: 365 },
];

/** Employees ranked in the overview, and late arrivals listed. */
const ROSTER_LIMIT = 100;

const todayIso = () => new Date().toISOString().split("T")[0];

const isoDaysAgo = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString().split("T")[0];
};

const plural = (n: number, one: string, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`;

const LateTimePage: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [startDate, setStartDate] = useState(() => isoDaysAgo(30));
  const [endDate, setEndDate] = useState(todayIso);
  const [activeRangeDays, setActiveRangeDays] = useState<number | null>(30);
  const [band, setBand] = useState<Band | null>(null);

  /** Which employee an admin has opened. Null is the roster view. */
  const [openEmployeeId, setOpenEmployeeIdState] = useState<string | null>(
    null,
  );
  const setOpenEmployeeId = (id: string | null) => {
    setOpenEmployeeIdState(id);
    setBand(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const rangeInvalid = startDate > endDate;

  const applyPreset = (days: number) => {
    setStartDate(isoDaysAgo(days));
    setEndDate(todayIso());
    setActiveRangeDays(days);
  };

  const rangeLabel = useMemo(() => {
    const format = (iso: string) =>
      new Date(iso + "T00:00:00Z").toLocaleDateString(undefined, {
        timeZone: "UTC",
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    return format(startDate) + " - " + format(endDate);
  }, [startDate, endDate]);

  // An employee reads their own record; an admin reads the roster. Each hook is
  // disabled for the role that must not fire it, so the admin-only roster
  // endpoint is never requested on an employee's behalf and comes back 403.
  const selfLateHours = useLateHours(user?.employeeId, {
    startDate,
    endDate,
    enabled: !isAdmin && Boolean(user?.employeeId) && !rangeInvalid,
  });

  const rosterLateHours = useLateHoursOverview({
    startDate,
    endDate,
    limit: ROSTER_LIMIT,
    enabled: isAdmin && !rangeInvalid,
  });

  // The drill-down reads the same per-employee endpoint an employee reads, so
  // an admin looking at someone sees that person's own figures rather than a
  // second calculation of them.
  const openEmployeeLateHours = useLateHours(openEmployeeId, {
    startDate,
    endDate,
    enabled: isAdmin && Boolean(openEmployeeId) && !rangeInvalid,
  });

  const openEmployeeRow = useMemo(
    () =>
      rosterLateHours.employees.find(
        (row) => String(row.employeeId) === String(openEmployeeId),
      ) || null,
    [rosterLateHours.employees, openEmployeeId],
  );

  /* ---------------- what the current view is reading ---------------- */

  const viewingEmployee = Boolean(isAdmin && openEmployeeId);
  const rosterView = isAdmin && !viewingEmployee;

  const personal = viewingEmployee ? openEmployeeLateHours : selfLateHours;

  const summary:
    | (LateSummary &
        Partial<{ employeesLate: number; employeesConsidered: number }>)
    | null = rosterView ? rosterLateHours.summary : personal.summary;

  const loading = rosterView ? rosterLateHours.isLoading : personal.isLoading;

  const incidents: Incident[] = rosterView
    ? rosterLateHours.recentLateEntries
    : personal.lateEntries;

  const policy = rosterView ? rosterLateHours.policy : personal.policy;
  const cutoff = cutoffLabel(policy?.cutoffTime) || "the cutoff";

  const lateDays = summary?.lateDays ?? 0;
  const daysConsidered = summary?.daysConsidered ?? 0;
  const rate = daysConsidered ? lateDays / daysConsidered : 0;
  const level = levelOf(rate);

  const noDeviceId = !isAdmin && !user?.employeeId;

  const person = viewingEmployee
    ? {
        name:
          openEmployeeRow?.name ||
          openEmployeeLateHours.data?.employee?.name ||
          `ID ${openEmployeeId}`,
        department:
          openEmployeeRow?.department ||
          openEmployeeLateHours.data?.employee?.department ||
          null,
      }
    : null;

  const sentence = rosterView
    ? `${plural(lateDays, "late arrival")} from ${
        summary?.employeesLate ?? 0
      } of ${plural(
        summary?.employeesConsidered ?? 0,
        "person",
        "people",
      )}, judged against ${cutoff}.`
    : `${lateDays} of ${viewingEmployee ? "their" : "your"} ${plural(
        daysConsidered,
        "tracked morning",
      )} started after ${cutoff}.`;

  const worst = summary?.worstDay;
  const avg = summary?.averageLateMinutes ?? 0;

  const figures: Figure[] = [
    {
      label: "Late arrivals",
      value: lateDays,
      note: `of ${plural(daysConsidered, "morning")}`,
      ink: LEVELS[level].ink,
    },
    rosterView
      ? {
          label: "People late",
          value: summary?.employeesLate ?? 0,
          note: `of ${summary?.employeesConsidered ?? 0} on the roster`,
          ink: LEVELS[level].ink,
        }
      : {
          label: "On time",
          value: summary?.onTimeDays ?? 0,
          note: `${daysConsidered ? Math.round(((summary?.onTimeDays ?? 0) / daysConsidered) * 100) : 0}% of mornings`,
          ink: "var(--success)",
        },
    {
      label: "Average delay",
      value: summary?.averageLateDisplay || duration(avg),
      note: "on a late morning",
      ink: avg ? BANDS[bandOf(avg)].ink : undefined,
    },
    {
      label: "Worst delay",
      value: worst?.lateDisplay || "0m",
      note: worst
        ? new Date(`${worst.date}T00:00:00`).toLocaleDateString(undefined, {
            weekday: "short",
            month: "short",
            day: "numeric",
          })
        : "none in range",
      ink: worst ? BANDS[bandOf(worst.lateMinutes)].ink : undefined,
    },
  ];

  const capped = rosterView && incidents.length >= ROSTER_LIMIT;

  return (
    <div className="space-y-6 pb-12">
      <AlarmHero
        rate={rate}
        loading={loading || noDeviceId}
        lost={
          summary?.totalLateDisplay || duration(summary?.totalLateMinutes ?? 0)
        }
        headline={isAdmin ? "Across the roster" : "Your late arrivals"}
        sentence={sentence}
        rangeLabel={rangeLabel}
        figures={figures}
        person={person}
        onBack={viewingEmployee ? () => setOpenEmployeeId(null) : undefined}
        range={{
          presets: RANGE_PRESETS,
          activeDays: activeRangeDays,
          onPreset: applyPreset,
          startDate,
          endDate,
          onStart: (v) => {
            setStartDate(v);
            setActiveRangeDays(null);
          },
          onEnd: (v) => {
            setEndDate(v);
            setActiveRangeDays(null);
          },
        }}
      />

      {rangeInvalid && (
        <Card className="!h-auto !p-5">
          <p className="flex items-center gap-2 text-sm font-semibold text-rose-600 dark:text-rose-300">
            <ExclamationTriangleIcon className="h-5 w-5" />
            The start date is after the end date, so nothing can be counted.
          </p>
        </Card>
      )}

      {noDeviceId ? (
        <EmptyNote
          icon={LinkIcon}
          title="No device ID on your account"
          text="Your account is not linked to a device ID yet, so there are no punches to judge. An admin can link it from the employee record."
        />
      ) : (
        <>
          <DelaySpread
            incidents={incidents}
            loading={loading}
            cutoff={cutoff}
            band={band}
            onBand={setBand}
            withNames={rosterView}
          />

          <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
            <div className="min-w-0 space-y-3">
              <IncidentLog
                incidents={incidents}
                loading={loading}
                withNames={rosterView}
                band={band}
                onBand={setBand}
                onOpen={rosterView ? setOpenEmployeeId : undefined}
                withTimeChange={!isAdmin}
              />
              {capped && (
                <p className="px-2 text-[12px] text-gray-500 dark:text-gray-400">
                  Showing the latest {ROSTER_LIMIT} late arrivals. Open a person
                  to read all of theirs.
                </p>
              )}
            </div>
            <div className="space-y-6">
              {rosterView ? (
                <>
                  <EverydayLate
                    rows={rosterLateHours.employees}
                    loading={loading}
                    endDate={endDate}
                    onOpen={setOpenEmployeeId}
                  />
                  <Watchlist
                    rows={rosterLateHours.employees}
                    loading={loading}
                    onOpen={setOpenEmployeeId}
                  />
                </>
              ) : (
                <MorningStreak entries={personal.entries} loading={loading} />
              )}
              <WeekdayHotspots
                incidents={incidents}
                loading={loading}
                scope={capped ? `of the latest ${ROSTER_LIMIT}` : undefined}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default LateTimePage;
