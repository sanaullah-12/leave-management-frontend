import React from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  CalendarDaysIcon,
  ChartBarIcon,
  CheckCircleIcon,
  ClockIcon,
  XCircleIcon,
} from "@heroicons/react/24/outline";
import { useAuth } from "../context/AuthContext";
import { useFormatters } from "../i18n/useFormatters";
import { leavesAPI, usersAPI } from "../services/api";
import useRosterDay, { EMPTY_ROSTER_TOTALS } from "../hooks/useRosterDay";
import useMediaQuery from "../hooks/useMediaQuery";
import { isoDay } from "../lib/attendancePeriod";
import { getUpcomingHolidays } from "../data/holidays";
import {
  Cell,
  DeckGrid,
  type ToneKey,
} from "../components/dashboard/deck/primitives";
import DeckHeader from "../components/dashboard/deck/DeckHeader";
import TodayCard from "../components/dashboard/deck/TodayCard";
import MyTodayCard from "../components/dashboard/deck/MyTodayCard";
import BalanceCard, {
  type BalanceLine,
} from "../components/dashboard/deck/BalanceCard";
import TrendCard, {
  type TrendRange,
} from "../components/dashboard/deck/TrendCard";
import StatBand, { type BandStat } from "../components/dashboard/deck/StatBand";
import {
  OutTodayCard,
  WeekStrip,
  type PersonToday,
} from "../components/dashboard/deck/PeopleCards";
import MonthGauge from "../components/dashboard/deck/MonthGauge";
import HolidayCard from "../components/dashboard/deck/HolidayCard";
import RecentRequests from "../components/dashboard/deck/RecentRequests";
import LeaveMixCard from "../components/dashboard/deck/LeaveMixCard";
import UpcomingLeave from "../components/dashboard/deck/UpcomingLeave";
import NewsCard, {
  useDashboardNews,
} from "../components/dashboard/deck/NewsCard";
import VoiceCard from "../components/dashboard/deck/VoiceCard";
import PhoneDeck, {
  type PhoneTab,
} from "../components/dashboard/deck/PhoneDeck";
import { DashboardSkeleton } from "../components/skeletons/pages";

/**
 * The dashboard.
 *
 * Desktop is one page of cards (no tabs). A phone shows the same cards split
 * across three screens - Overview, Charts, Activity - held in `?tab=` so a
 * refresh or a shared link opens on the same screen.
 *
 * Every figure is read from the server; nothing here decides how a day or a
 * request counted. Attendance comes from the roster (the attendance page's
 * own read), leave from the leave endpoints.
 */

const PHONE_TABS: PhoneTab[] = ["overview", "charts", "activity"];

/**
 * How a person's day reads in "Who's out today".
 *
 * Keys are the server's own status words. `rank` sorts the states that need
 * attention to the top: the card is read to find out who is missing.
 */
const AVAILABILITY: Record<string, { tone: ToneKey; rank: number }> = {
  Absent: { tone: "absent", rank: 0 },
  "On leave": { tone: "leave", rank: 1 },
  Late: { tone: "late", rank: 2 },
  "Work from home": { tone: "remote", rank: 3 },
  "On time": { tone: "onTime", rank: 4 },
};

/**
 * The reading for somebody the day has nothing to say about - a weekend, a day
 * the device has not reported yet, or an account with no device code. Such a
 * person is in neither list rather than called absent on missing data.
 */
const UNKNOWN = { tone: "none" as ToneKey, rank: 5 };

const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isPhone = useMediaQuery("(max-width: 1023px)");
  const { t } = useTranslation("dashboard");
  const fmt = useFormatters();
  const isAdmin = user?.role === "admin";

  /* ------------------------------------------------------------------ */
  /*  Data. Each query is gated to the role that can read it.            */
  /* ------------------------------------------------------------------ */

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: () => leavesAPI.getDashboardStats(),
    enabled: isAdmin,
    refetchOnWindowFocus: false,
    staleTime: 5 * 60 * 1000,
  });

  const { data: leaveBalance, isLoading: balanceLoading } = useQuery({
    queryKey: ["leave-balance"],
    queryFn: () => leavesAPI.getLeaveBalance(),
    enabled: user?.role === "employee",
    refetchOnWindowFocus: false,
    staleTime: 5 * 60 * 1000,
  });

  const { data: recentLeaves, isLoading: leavesLoading } = useQuery({
    queryKey: ["recent-leaves"],
    queryFn: () => leavesAPI.getLeaves(1, 5),
    refetchOnWindowFocus: false,
    staleTime: 5 * 60 * 1000,
  });

  /** An employee's own requests, for their request counts and what is booked. */
  const { data: myLeaves } = useQuery({
    queryKey: ["my-leaves-dashboard"],
    queryFn: () => leavesAPI.getLeaves(1, 100),
    enabled: user?.role === "employee",
    refetchOnWindowFocus: false,
    staleTime: 5 * 60 * 1000,
  });

  /** The workforce. Shares its key with the team page. Admin only. */
  const { data: employeeList } = useQuery({
    queryKey: ["employees"],
    queryFn: () => usersAPI.getEmployees(1, 100),
    enabled: isAdmin,
    refetchOnWindowFocus: false,
    staleTime: 5 * 60 * 1000,
  });

  /** Approved leave, so "Who's out today" can say who is actually away. */
  const { data: approvedLeaves } = useQuery({
    queryKey: ["approved-leaves"],
    queryFn: () => leavesAPI.getLeaves(1, 100, "approved"),
    enabled: isAdmin,
    refetchOnWindowFocus: false,
    staleTime: 5 * 60 * 1000,
  });

  const todayIso = React.useMemo(() => isoDay(new Date()), []);

  /** Today's roster: the same cache entry the attendance page fills. */
  const { data: rosterToday, loading: rosterLoading } = useRosterDay(
    todayIso,
    todayIso,
    "day",
    {
      enabled: isAdmin,
    },
  );

  /** The trend's range, in calendar days ending today. */
  const [range, setRange] = React.useState<TrendRange>(14);
  const fromIso = React.useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - (range - 1));
    return isoDay(d);
  }, [range]);

  /* An admin's trend is the company's per-day totals; an employee's is their
     own rows (the roster returns only theirs). */
  const { data: rosterRange, loading: rangeLoading } = useRosterDay(
    fromIso,
    todayIso,
    isAdmin ? "summary" : "day",
    { enabled: isAdmin || !!user?.employeeId },
  );

  const { data: news } = useDashboardNews();
  const hasNews = (news ?? []).length > 0;

  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get("tab") as PhoneTab | null;
  const tab: PhoneTab =
    requested && PHONE_TABS.includes(requested) ? requested : "overview";
  // `replace`, so flipping tabs does not fill the back button with them.
  const setTab = (next: PhoneTab) =>
    setSearchParams(
      (params) => {
        const updated = new URLSearchParams(params);
        if (next === "overview") updated.delete("tab");
        else updated.set("tab", next);
        return updated;
      },
      { replace: true },
    );

  if (statsLoading && isAdmin) {
    return <DashboardSkeleton isAdmin />;
  }

  /* ------------------------------------------------------------------ */
  /*  Derived figures. Computed only from what was fetched above.        */
  /* ------------------------------------------------------------------ */

  const adminStats: any = (stats as any)?.data || {};
  const balance: any = (leaveBalance as any)?.data?.balance || {};
  const recent: any[] = (recentLeaves as any)?.data?.leaves || [];
  const mine: any[] = (myLeaves as any)?.data?.leaves || [];

  const hour = new Date().getHours();
  const greetingWord =
    hour < 12
      ? t("greeting.morning")
      : hour < 18
        ? t("greeting.afternoon")
        : t("greeting.evening");
  const firstName = user?.name?.split(" ")[0] || "there";
  const todayLong = fmt.date(new Date(), {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const todayShort = fmt.date(new Date(), {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  // Leave decisions (admin), from the leavesByStatus aggregate.
  const statusMap: Record<string, number> = {};
  (adminStats.leavesByStatus || []).forEach((s: any) => {
    if (s?._id) statusMap[s._id] = s.count || 0;
  });
  const approved = statusMap.approved || 0;
  const pending = statusMap.pending || adminStats.pendingLeaves || 0;
  const rejected = statusMap.rejected || 0;
  const totalReq = approved + pending + rejected;
  const decided = approved + rejected;
  const approvalRate = decided ? Math.round((approved / decided) * 100) : 0;

  // An employee's balance, one line per quota.
  const balanceLines: BalanceLine[] = (
    [
      ["annual", t("kpi.annualLeave")],
      ["sick", t("kpi.sickLeave")],
      ["casual", t("kpi.casualLeave")],
    ] as const
  ).map(([key, label]) => ({
    key,
    label,
    total: balance[key]?.total ?? 0,
    used: balance[key]?.used ?? 0,
    remaining:
      balance[key]?.remaining ??
      Math.max(0, (balance[key]?.total ?? 0) - (balance[key]?.used ?? 0)),
  }));
  const daysLeft = balanceLines.reduce(
    (a, l) => a + Math.max(0, l.remaining),
    0,
  );

  // An employee's own requests this year.
  const thisYear = new Date().getFullYear();
  const mineThisYear = mine.filter((l) => {
    const d = new Date(l?.startDate);
    return !isNaN(d.getTime()) && d.getFullYear() === thisYear;
  });
  const minePending = mine.filter((l) => l?.status === "pending").length;
  const mineApproved = mineThisYear.filter((l) => l?.status === "approved");
  const mineDeclined = mineThisYear.filter(
    (l) => l?.status === "rejected",
  ).length;
  const daysTaken = mineApproved.reduce(
    (a, l) => a + (Number(l?.totalDays) || 0),
    0,
  );

  /* ---------------- Who's out today (admin) ---------------- */

  const dayOf = (value: any) => {
    const date = new Date(value);
    return isNaN(date.getTime()) ? null : isoDay(date);
  };

  const onLeaveToday = new Set<string>(
    (((approvedLeaves as any)?.data?.leaves || []) as any[])
      .filter((l) => {
        const id = l?.employee?._id;
        const from = dayOf(l?.startDate);
        const to = dayOf(l?.endDate);
        return id && from && to && from <= todayIso && todayIso <= to;
      })
      .map((l) => String(l.employee._id)),
  );

  const rowsToday = ((rosterToday?.rows || []) as any[]).filter(
    (r) => r?.date === todayIso,
  );
  const rowByCode = new Map<string, any>(
    rowsToday.map((r) => [String(r.employeeId), r]),
  );
  const dayWasReported = rowByCode.size > 0;
  const attendanceCovers = new Set<string>(
    ((rosterToday?.byEmployee || []) as any[])
      .filter((e) => e?.employeeId)
      .map((e) => String(e.employeeId)),
  );

  const workforce: any[] = (
    ((employeeList as any)?.data?.employees || []) as any[]
  ).filter((e) => e?.isActive !== false && e?.status !== "inactive");

  const people = workforce
    .map((emp) => {
      const code = emp?.employeeId ? String(emp.employeeId) : null;
      const row = code && dayWasReported ? rowByCode.get(code) : undefined;
      // A punch decides its own day, so the device reading outranks an
      // approved leave the person came in through anyway.
      const reading = row
        ? (AVAILABILITY[row.status] ?? UNKNOWN)
        : onLeaveToday.has(String(emp?._id))
          ? AVAILABILITY["On leave"]
          : code && dayWasReported && attendanceCovers.has(code)
            ? AVAILABILITY.Absent
            : UNKNOWN;
      let detail: string | undefined;
      if (reading.tone === "late")
        detail = row?.checkIn
          ? `${row.checkIn}${row.lateDisplay ? ` - ${row.lateDisplay} late` : ""}`
          : undefined;
      else if (reading.tone === "remote")
        detail = row?.checkIn ? `In at ${row.checkIn}` : "Approved remote day";
      else if (reading.tone === "leave") detail = "Approved leave";
      else if (reading.tone === "absent") detail = "No punch yet";
      else if (reading.tone === "onTime") detail = row?.checkIn || undefined;
      const department =
        typeof emp?.department === "object"
          ? emp?.department?.name
          : emp?.department || row?.department;
      const person: PersonToday & { rank: number } = {
        id: String(emp?._id),
        name: emp?.name || "Unknown",
        department: department || null,
        src: emp?.profilePicture,
        tone: reading.tone,
        detail,
        rank: reading.rank,
      };
      return person;
    })
    .sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name));

  const outToday = people.filter(
    (p) => p.tone !== "onTime" && p.tone !== "none",
  );
  const inOnTime = people.filter((p) => p.tone === "onTime");

  /* ---------------- Trend input ---------------- */

  // Days with nothing reported at all (a weekend, a closed office) are not
  // working days and would read as a dip.
  const trendDays = ((rosterRange?.byDate || []) as any[]).filter(
    (d) => d.onTime + d.late + d.absent + d.workFromHome + d.onLeave > 0,
  );
  const myRows = ((rosterRange?.rows || []) as any[]).filter((r) => r?.status);

  /* ---------------- Holidays ---------------- */

  const holidays = getUpcomingHolidays(new Date(), 3).map(
    ({ date, holiday }) => ({
      date,
      name: holiday.name,
    }),
  );

  /* ------------------------------------------------------------------ */
  /*  Cards. Each is built once and placed by both layouts.              */
  /* ------------------------------------------------------------------ */

  const lateToday = rosterToday?.totals?.late ?? 0;

  const header = (
    <DeckHeader
      compact={isPhone}
      today={todayLong}
      greeting={`${greetingWord}, ${firstName}`}
      line={
        isAdmin ? (
          pending ? (
            <>
              <b className="font-semibold text-gray-800 dark:text-gray-100">
                {pending} {pending === 1 ? "request is" : "requests are"}{" "}
                waiting on you
              </b>
              {lateToday
                ? `, and ${lateToday} ${lateToday === 1 ? "person" : "people"} arrived late today.`
                : ". Everything else is on track."}
            </>
          ) : (
            "No requests are waiting on you. Here is how the team is doing today."
          )
        ) : (
          <>
            You have{" "}
            <b className="font-semibold text-gray-800 dark:text-gray-100">
              {daysLeft} {daysLeft === 1 ? "day" : "days"} of leave
            </b>{" "}
            left this year
            {minePending
              ? `, and ${minePending} ${minePending === 1 ? "request" : "requests"} waiting for a decision.`
              : "."}
          </>
        )
      }
      primary={{
        label: isAdmin ? "Review requests" : t("hero.requestLeave"),
        onClick: () =>
          navigate(isAdmin ? "/leaves?status=pending" : "/apply-leave"),
      }}
      secondary={
        isPhone
          ? undefined
          : { label: "Calendar", onClick: () => navigate("/leave-calendar") }
      }
    />
  );

  /* Today's attendance comes first for everyone: the company's for an
     admin, your own for an employee. */
  const myTodayRow =
    ((rosterRange?.rows || []) as any[]).find((r) => r?.date === todayIso) ||
    null;
  const attendanceToday = isAdmin ? null : (
    <MyTodayCard
      row={myTodayRow}
      cutoffTime={rosterRange?.cutoffTime}
      loading={rangeLoading && !!user?.employeeId}
      dateLabel={todayShort}
      onOpen={() => navigate("/attendance")}
    />
  );

  const lead = isAdmin ? (
    <TodayCard
      totals={rosterToday?.totals || EMPTY_ROSTER_TOTALS}
      cutoffTime={rosterToday?.cutoffTime}
      loading={rosterLoading}
      dateLabel={todayShort}
      onOpen={() => navigate("/attendance")}
    />
  ) : (
    <BalanceCard
      lines={balanceLines}
      loading={balanceLoading}
      onRequest={() => navigate("/apply-leave")}
      onOpen={() => navigate("/my-leave-activity")}
    />
  );

  const trend = isAdmin ? (
    <TrendCard
      mode="team"
      days={trendDays}
      loading={rangeLoading}
      range={range}
      onRange={setRange}
    />
  ) : (
    <TrendCard
      mode="self"
      rows={myRows}
      cutoffTime={rosterRange?.cutoffTime}
      loading={rangeLoading && !!user?.employeeId}
      range={range}
      onRange={setRange}
    />
  );

  const bandStats: BandStat[] = isAdmin
    ? [
        {
          key: "pending",
          label: t("labels.pending"),
          value: pending,
          caption: t("kpi.awaitingReview"),
          icon: ClockIcon,
          badge: "rgb(var(--warning-500))",
          attention: pending > 0,
          onClick: () => navigate("/leaves?status=pending"),
        },
        {
          key: "approved",
          label: t("kpi.approved"),
          value: approved,
          caption: t("kpi.requestsGranted"),
          icon: CheckCircleIcon,
          badge: "rgb(var(--success-500))",
          onClick: () => navigate("/leaves?status=approved"),
        },
        {
          key: "declined",
          label: "Declined",
          value: rejected,
          caption: "Not approved",
          icon: XCircleIcon,
          badge: "rgb(var(--danger-500))",
          onClick: () => navigate("/leaves?status=rejected"),
        },
        {
          key: "month",
          label: t("kpi.thisMonth"),
          value: adminStats.thisMonthLeaves || 0,
          caption: `Across ${adminStats.totalEmployees || 0} employees`,
          icon: CalendarDaysIcon,
          badge: "rgb(var(--brand-600))",
          onClick: () => navigate("/leaves"),
        },
      ]
    : [
        {
          key: "pending",
          label: t("labels.pending"),
          value: minePending,
          caption: "Waiting for a decision",
          icon: ClockIcon,
          badge: "rgb(var(--warning-500))",
          onClick: () => navigate("/my-leave-activity"),
        },
        {
          key: "approved",
          label: t("kpi.approved"),
          value: mineApproved.length,
          caption: `Requests in ${thisYear}`,
          icon: CheckCircleIcon,
          badge: "rgb(var(--success-500))",
          onClick: () => navigate("/my-leave-activity"),
        },
        {
          key: "declined",
          label: "Declined",
          value: mineDeclined,
          caption: `Requests in ${thisYear}`,
          icon: XCircleIcon,
          badge: "rgb(var(--danger-500))",
          onClick: () => navigate("/my-leave-activity"),
        },
        {
          key: "taken",
          label: t("kpi.daysTaken"),
          value: daysTaken,
          suffix: daysTaken === 1 ? "day" : "days",
          caption: `Approved in ${thisYear}`,
          icon: ChartBarIcon,
          badge: "rgb(var(--brand-600))",
          onClick: () => navigate("/my-leave-activity"),
        },
      ];

  const band = isAdmin ? (
    <StatBand
      title="Leave requests"
      text={
        totalReq
          ? `${totalReq} raised in total. ${approvalRate}% of the requests decided so far were approved.`
          : "Requests appear here as your team raises them."
      }
      stats={bandStats}
      action={{
        title: "Review queue",
        text: pending ? `${pending} waiting on you` : "Nothing waiting",
        onClick: () => navigate("/leaves?status=pending"),
      }}
    />
  ) : (
    <StatBand
      title="Your requests"
      text={`Everything you have asked for in ${thisYear}, and where each request stands.`}
      stats={bandStats}
      action={{
        title: t("hero.requestLeave"),
        text: "Takes under a minute",
        onClick: () => navigate("/apply-leave"),
      }}
    />
  );

  const peopleCard = isAdmin ? (
    <OutTodayCard
      out={outToday}
      onTime={inOnTime}
      loading={rosterLoading}
      reported={dayWasReported || onLeaveToday.size > 0}
      onOpenPerson={(id) => navigate(`/employees/${id}`)}
      onOpenAll={() => navigate("/attendance")}
    />
  ) : (
    <WeekStrip
      rows={myRows}
      loading={rangeLoading && !!user?.employeeId}
      onOpen={() => navigate("/attendance")}
    />
  );

  const gauge = (
    <MonthGauge
      role={user?.role}
      employeeId={user?.employeeId}
      onOpen={() => navigate("/attendance")}
    />
  );

  const holidayCard = (
    <HolidayCard
      holidays={holidays}
      onOpenCalendar={() => navigate("/leave-calendar")}
    />
  );

  const requests = (
    <RecentRequests
      title={isAdmin ? "Recent requests" : "Your recent requests"}
      caption={
        isAdmin
          ? "The latest leave raised across the company"
          : "The last five things you asked for"
      }
      items={recent}
      loading={leavesLoading}
      isAdmin={isAdmin}
      onOpen={() => navigate(isAdmin ? "/leaves" : "/my-leave-activity")}
      viewAllLabel={t("actions.viewAll")}
    />
  );

  const side = isAdmin ? (
    <LeaveMixCard
      title={t("sections.leaveByType")}
      caption={t("sections.thisMonthByCategory")}
      unit="requests"
      items={((adminStats.leavesByType || []) as any[]).map((x) => ({
        key: String(x?._id || "other"),
        name: String(x?._id || "other").replace(/^\w/, (c) => c.toUpperCase()),
        value: x?.count || 0,
      }))}
    />
  ) : (
    <UpcomingLeave
      leaves={mine}
      onOpen={() => navigate("/my-leave-activity")}
      onRequest={() => navigate("/apply-leave")}
    />
  );

  const newsCard = <NewsCard onOpen={() => navigate("/announcements")} />;
  const voiceCard = (wide: boolean) => (
    <VoiceCard
      isAdmin={isAdmin}
      wide={wide}
      onOpen={() => navigate("/employee-voice")}
    />
  );

  /* ------------------------------------------------------------------ */
  /*  Phone: the same cards on three screens.                            */
  /* ------------------------------------------------------------------ */

  if (isPhone) {
    return (
      <PhoneDeck
        header={header}
        tab={tab}
        onTabChange={setTab}
        labels={{
          overview: t("tabs.overview"),
          charts: t("tabs.charts"),
          activity: t("tabs.activity"),
        }}
        panels={{
          // Attendance first: today, then the trend, then the week or
          // who is out. Leave figures follow on the next screen.
          overview: (
            <>
              {isAdmin ? lead : attendanceToday}
              {trend}
              {peopleCard}
              {!isAdmin && lead}
            </>
          ),
          charts: (
            <>
              {band}
              {gauge}
              {side}
            </>
          ),
          activity: (
            <>
              {requests}
              {holidayCard}
              {newsCard}
              {voiceCard(false)}
            </>
          ),
        }}
      />
    );
  }

  /* ------------------------------------------------------------------ */
  /*  Desktop: one page of cards on a 12-column grid.                    */
  /*                                                                    */
  /*    today (4)            | trend (8)                                */
  /*    the band (12) for an admin; band (8) | balance (4) for an employee */
  /*    people (5)           | the month (4)   | next day off (3)       */
  /*    recent requests (8)  | leave mix / coming up (4)                */
  /*    voice (8) | news (4) for an admin, news (8) | voice (4) for an  */
  /*    employee; voice takes the row alone when there is no news.      */
  /*                                                                    */
  /*  Under 1280px the rows re-pair 5/7 so no card gets too narrow.     */
  /* ------------------------------------------------------------------ */

  return (
    <div className="space-y-7 pb-6">
      {header}

      <DeckGrid className="grid grid-cols-12 gap-6">
        <Cell className="col-span-12 lg:col-span-5 xl:col-span-4">
          {isAdmin ? lead : attendanceToday}
        </Cell>
        <Cell className="col-span-12 lg:col-span-7 xl:col-span-8">{trend}</Cell>

        {isAdmin ? (
          <Cell className="col-span-12">{band}</Cell>
        ) : (
          <>
            <Cell className="col-span-12 lg:col-span-7 xl:col-span-8">
              {band}
            </Cell>
            <Cell className="col-span-12 lg:col-span-5 xl:col-span-4">
              {lead}
            </Cell>
          </>
        )}

        <Cell className="col-span-12 lg:col-span-7 xl:col-span-5">
          {peopleCard}
        </Cell>
        <Cell className="col-span-12 lg:col-span-5 xl:col-span-4">{gauge}</Cell>
        <Cell className="col-span-12 lg:col-span-5 xl:col-span-3">
          {holidayCard}
        </Cell>

        <Cell className="col-span-12 lg:col-span-7 xl:col-span-8">
          {requests}
        </Cell>
        <Cell className="col-span-12 lg:col-span-5 xl:col-span-4">{side}</Cell>

        {/* An admin's voice card is four tiles and wants the width; an
            employee's is one figure and a button, so the news takes it. */}
        {isAdmin ? (
          <>
            <Cell
              className={
                hasNews
                  ? "col-span-12 lg:col-span-7 xl:col-span-8"
                  : "col-span-12"
              }
            >
              {voiceCard(true)}
            </Cell>
            {hasNews && (
              <Cell className="col-span-12 lg:col-span-5 xl:col-span-4">
                {newsCard}
              </Cell>
            )}
          </>
        ) : (
          <>
            {hasNews && (
              <Cell className="col-span-12 lg:col-span-7 xl:col-span-8">
                {newsCard}
              </Cell>
            )}
            <Cell
              className={
                hasNews
                  ? "col-span-12 lg:col-span-5 xl:col-span-4"
                  : "col-span-12"
              }
            >
              {voiceCard(false)}
            </Cell>
          </>
        )}
      </DeckGrid>
    </div>
  );
};

export default DashboardPage;
