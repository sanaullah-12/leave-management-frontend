import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeftIcon,
  BuildingOffice2Icon,
  CalendarDaysIcon,
  CheckCircleIcon,
  ClockIcon,
  DocumentArrowDownIcon,
  DocumentChartBarIcon,
  SparklesIcon,
  TableCellsIcon,
  UserGroupIcon,
  UserPlusIcon,
  XCircleIcon,
} from "@heroicons/react/24/outline";
import { useAuth } from "../context/AuthContext";
import { leavesAPI, usersAPI } from "../services/api";
import LoadingSpinner from "../components/LoadingSpinner";
import StepProgress, { type ProgressStep } from "../components/StepProgress";
import { Cell, DeckGrid } from "../components/dashboard/deck/primitives";
import StatBand, { type BandStat } from "../components/dashboard/deck/StatBand";
import LeaveMixCard from "../components/dashboard/deck/LeaveMixCard";
import RecentRequests from "../components/dashboard/deck/RecentRequests";
import {
  ContentsCard,
  GhostButton,
  HabitsCard,
  PrimaryButton,
  ProfileCard,
  QuotaCard,
  RecentCard,
  ReportHeader,
  RosterCard,
  UsageCard,
  deptName,
  firstName,
  type Habit,
  type QuotaLine,
  type RecentReport,
  type UsageRange,
} from "../components/reports/ReportCards";
import {
  exportReportExcel,
  exportReportPdf,
  withInlinedImages,
} from "../components/reports/exporters";
import type { ReportModel } from "../components/reports/reportModel";

/**
 * Reports: one employee's leave, on screen and as a PDF or a workbook.
 *
 * The page has two states. With nobody chosen it is the roster, filtered by
 * department and searched by name, with the people opened lately beside it.
 * With somebody chosen it is their report, read top to bottom: who they are
 * and what they have left, where their requests stand, how the days were used
 * over the months, and the requests themselves.
 *
 * The choice survives a reload (localStorage), so a report link in the menu
 * reopens the last person rather than starting over.
 */

interface EmployeeReportData {
  employee: any;
  searchCriteria: { searchTerm: string; dateFrom: string; dateTo: string };
  generatedAt: string;
}

const SELECTED_KEY = "selectedEmployeeReport";
const RECENTS_KEY = "reportRecents";

/* The policy's defaults, shown until the balance API answers. */
const POLICY = { annual: 10, casual: 10, sick: 8 } as const;

/* Export colours (the PDF and workbook keep their own palette). */
const LEAVE_META = {
  annual: { label: "Annual Leave", hex: "#10b981" },
  sick: { label: "Sick Leave", hex: "#f43f5e" },
  casual: { label: "Casual Leave", hex: "#6366f1" },
} as const;
type LeaveKey = keyof typeof LEAVE_META;
const LEAVE_KEYS: LeaveKey[] = ["annual", "sick", "casual"];

const DAY = 86400000;

const cap = (s: string) => s.replace(/^\w/, (c) => c.toUpperCase());

const shortDate = (value?: string) =>
  value
    ? new Date(value).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "-";

const readRecents = (): RecentReport[] => {
  try {
    const v = JSON.parse(localStorage.getItem(RECENTS_KEY) || "[]");
    return Array.isArray(v) ? v.slice(0, 5) : [];
  } catch {
    return [];
  }
};

const ReportsPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [reportData, setReportData] = useState<EmployeeReportData | null>(null);
  const [recents, setRecents] = useState<RecentReport[]>(readRecents);
  const [range, setRange] = useState<UsageRange>(6);

  // Which export is running (if any) and how far along it is.
  const [exportKind, setExportKind] = useState<"pdf" | "excel" | null>(null);
  const [exportStep, setExportStep] = useState(0); // 1..n active, n+1 = complete
  const [exportError, setExportError] = useState<string | null>(null);

  /* Restore the last chosen employee; the report is generated afresh. */
  useEffect(() => {
    const stored = localStorage.getItem(SELECTED_KEY);
    if (!stored) return;
    try {
      const parsed = JSON.parse(stored);
      setReportData({ ...parsed, generatedAt: new Date().toISOString() });
    } catch {
      localStorage.removeItem(SELECTED_KEY);
    }
  }, []);

  /* ---------------- Roster (picker) ---------------- */
  const roster = useQuery({
    queryKey: ["employees"],
    queryFn: () => usersAPI.getEmployees(1, 100),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
  const employees: any[] = useMemo(
    () => (roster.data as any)?.data?.employees || [],
    [roster.data],
  );

  const remember = (employee: any) => {
    const entry: RecentReport = {
      _id: employee._id,
      name: employee.name || "Unknown",
      position: employee.position,
      department: deptName(employee),
      profilePicture: employee.profilePicture ?? null,
      openedAt: new Date().toISOString(),
    };
    const next = [entry, ...recents.filter((r) => r._id !== entry._id)].slice(
      0,
      5,
    );
    setRecents(next);
    try {
      localStorage.setItem(RECENTS_KEY, JSON.stringify(next));
    } catch {
      /* A blocked localStorage costs the list, never the report. */
    }
  };

  /** Build the report for one person, without leaving this page. */
  const handleSelectEmployee = (employee: any) => {
    const next: EmployeeReportData = {
      employee,
      searchCriteria: { searchTerm: "", dateFrom: "", dateTo: "" },
      generatedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(SELECTED_KEY, JSON.stringify(next));
    } catch {
      /* As above. */
    }
    remember(employee);
    setReportData(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openRecent = (r: RecentReport) => {
    const full = employees.find((e) => e._id === r._id);
    handleSelectEmployee(
      full || {
        _id: r._id,
        name: r.name,
        position: r.position,
        department: r.department,
        profilePicture: r.profilePicture,
      },
    );
  };

  const clearRecents = () => {
    setRecents([]);
    localStorage.removeItem(RECENTS_KEY);
  };

  const handleChooseAnother = () => {
    localStorage.removeItem(SELECTED_KEY);
    setReportData(null);
  };

  /* ---------------- Report data ---------------- */
  const employeeId = reportData?.employee?._id;

  const balanceQ = useQuery({
    queryKey: ["employee-leave-balance-report", employeeId],
    queryFn: () => leavesAPI.getLeaveBalance(employeeId),
    enabled: !!employeeId,
  });
  const historyQ = useQuery({
    queryKey: ["employee-leaves-report", employeeId],
    queryFn: () => leavesAPI.getLeaves(1, 200, "", employeeId),
    enabled: !!employeeId,
  });

  const today = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  /* =====================================================================
     State 1: nobody chosen - the roster
     ===================================================================== */
  if (!reportData) {
    const year = new Date().getFullYear();
    const active = employees.filter((e) => e.status === "active").length;
    const depts = new Set(employees.map((e) => deptName(e)).filter(Boolean))
      .size;
    const joined = employees.filter(
      (e) => e.joinDate && new Date(e.joinDate).getFullYear() === year,
    ).length;
    const scrollToRoster = () =>
      document
        .getElementById("report-roster")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });

    const stats: BandStat[] = [
      {
        key: "people",
        label: "People",
        value: employees.length,
        caption: "On the roster",
        icon: UserGroupIcon,
        badge: "rgb(var(--brand-600))",
        onClick: scrollToRoster,
      },
      {
        key: "active",
        label: "Active",
        value: active,
        caption: "Signed in and working",
        icon: CheckCircleIcon,
        badge: "rgb(var(--success-500))",
      },
      {
        key: "depts",
        label: "Departments",
        value: depts,
        caption: "Filter the list by these",
        icon: BuildingOffice2Icon,
        badge: "var(--tone-remote)",
      },
      {
        key: "joined",
        label: "Joined this year",
        value: joined,
        caption: `New since January ${year}`,
        icon: UserPlusIcon,
        badge: "rgb(var(--warning-500))",
      },
    ];

    return (
      <div className="space-y-6">
        <ReportHeader
          eyebrow={
            <>
              <DocumentChartBarIcon className="h-4 w-4 text-brand-600 dark:text-brand-300" />
              Insights - {today}
            </>
          }
          title="Employee reports"
          line="Choose someone to see their balance, how they take leave and every request they have made. Download it as a PDF or an Excel workbook."
        >
          {recents[0] && (
            <PrimaryButton onClick={() => openRecent(recents[0])}>
              <DocumentChartBarIcon className="h-4 w-4" />
              Reopen {firstName(recents[0].name)}
            </PrimaryButton>
          )}
        </ReportHeader>

        <DeckGrid className="grid grid-cols-12 gap-6">
          <Cell className="col-span-12">
            <StatBand
              title="Your people"
              text="Everyone you can report on. A report covers the current leave year and the requests behind it."
              stats={stats}
              loading={roster.isLoading}
              action={{
                title: "Browse the roster",
                text: `${employees.length} people`,
                onClick: scrollToRoster,
              }}
            />
          </Cell>
          <Cell className="col-span-12 xl:col-span-8">
            <div id="report-roster" className="h-full scroll-mt-24">
              <RosterCard
                employees={employees}
                loading={roster.isLoading}
                error={roster.isError}
                onRetry={() => roster.refetch()}
                onSelect={handleSelectEmployee}
              />
            </div>
          </Cell>
          <Cell className="col-span-12 space-y-6 xl:col-span-4">
            <RecentCard
              items={recents}
              onOpen={openRecent}
              onClear={clearRecents}
            />
            <ContentsCard />
          </Cell>
        </DeckGrid>
      </div>
    );
  }

  /* =====================================================================
     State 2: one person's report
     ===================================================================== */
  const { employee, generatedAt } = reportData;
  const balanceRes = (balanceQ.data as any)?.data;
  const balance = balanceRes?.balance || {};
  const balanceYear: number = balanceRes?.year || new Date().getFullYear();
  const history: any[] = historyOf((historyQ.data as any)?.data?.leaves);
  const loadingBalance = balanceQ.isLoading;
  const loadingHistory = historyQ.isLoading;
  const first = firstName(employee.name);

  const departmentName = deptName(employee) || "-";
  const generatedDate = new Date(generatedAt);
  const monthYear = generatedDate.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
  const tenureYears = employee.joinDate
    ? (
        (Date.now() - new Date(employee.joinDate).getTime()) /
        (DAY * 365.25)
      ).toFixed(1)
    : null;
  const statusActive = employee.status === "active";

  /* Balance, policy-backed. */
  const leaveRows = LEAVE_KEYS.map((key) => {
    const allocated = balance[key]?.total ?? POLICY[key];
    const used = balance[key]?.used ?? 0;
    const remaining = balance[key]?.remaining ?? Math.max(0, allocated - used);
    return { key, allocated, used, remaining };
  });
  const totalRemaining = leaveRows.reduce((s, r) => s + r.remaining, 0);
  const quota: QuotaLine[] = leaveRows.map((r) => ({
    key: r.key,
    label: LEAVE_META[r.key].label,
    total: r.allocated,
    used: r.used,
    remaining: r.remaining,
  }));

  /* Approved days per month, by the month the leave started. */
  const monthsBack = (n: number) =>
    Array.from({ length: n }).map((_, i) => {
      const d = new Date(
        generatedDate.getFullYear(),
        generatedDate.getMonth() - (n - 1 - i),
        1,
      );
      const days = history
        .filter((l) => {
          if (l.status !== "approved" || !l.startDate) return false;
          const sd = new Date(l.startDate);
          return (
            sd.getFullYear() === d.getFullYear() &&
            sd.getMonth() === d.getMonth()
          );
        })
        .reduce((sum, l) => sum + (l.totalDays || 1), 0);
      return {
        key: `${d.getFullYear()}-${d.getMonth()}`,
        label: d.toLocaleString("en-US", { month: "short" }),
        year: d.getFullYear(),
        days,
      };
    });
  const usage = monthsBack(range);
  const monthly = monthsBack(6).map((m) => ({ month: m.label, days: m.days }));

  /* Where the requests stand. */
  const count = (s: string) => history.filter((l) => l.status === s).length;
  const approved = count("approved");
  const pending = count("pending");
  const rejected = count("rejected");
  const daysTaken = history
    .filter((l) => l.status === "approved")
    .reduce((a, l) => a + (l.totalDays || 0), 0);

  const bandStats: BandStat[] = [
    {
      key: "approved",
      label: "Approved",
      value: approved,
      caption: "Requests granted",
      icon: CheckCircleIcon,
      badge: "rgb(var(--success-500))",
    },
    {
      key: "pending",
      label: "Pending",
      value: pending,
      caption: pending ? "Waiting on a decision" : "Nothing waiting",
      icon: ClockIcon,
      badge: "rgb(var(--warning-500))",
      attention: pending > 0,
      onClick: pending ? () => navigate("/leaves") : undefined,
    },
    {
      key: "declined",
      label: "Declined",
      value: rejected,
      caption: "Requests turned down",
      icon: XCircleIcon,
      badge: "rgb(var(--danger-500))",
    },
    {
      key: "days",
      label: "Days taken",
      value: daysTaken,
      caption: "Across all approved requests",
      icon: CalendarDaysIcon,
      badge: "rgb(var(--brand-600))",
    },
  ];

  /* How they take leave, read from the requests. */
  const habits: Habit[] = (() => {
    const live = history.filter((l) => l.status !== "cancelled");
    if (!live.length) return [];
    const out: Habit[] = [];
    const decided = approved + rejected;
    if (decided) {
      const rate = approved / decided;
      out.push({
        key: "rate",
        label: "Approval rate",
        value: `${Math.round(rate * 100)}%`,
        note: `${approved} of ${decided} decided requests approved`,
        meter: rate,
      });
    }

    const lengths = live.map((l) => l.totalDays || 1);
    const avgLen = lengths.reduce((a, b) => a + b, 0) / lengths.length;
    const longest = live.reduce((a, l) =>
      (l.totalDays || 1) > (a.totalDays || 1) ? l : a,
    );
    out.push({
      key: "length",
      label: "Typical request",
      value: `${avgLen.toFixed(1).replace(/\.0$/, "")} ${avgLen === 1 ? "day" : "days"}`,
      note: `Longest: ${longest.totalDays || 1} days from ${shortDate(longest.startDate)}`,
    });

    const notices = live
      .map((l) => {
        const asked = l.appliedDate || l.createdAt;
        if (!asked || !l.startDate) return null;
        return Math.round(
          (new Date(l.startDate).getTime() - new Date(asked).getTime()) / DAY,
        );
      })
      .filter((n): n is number => n !== null);
    if (notices.length) {
      const avg = notices.reduce((a, b) => a + b, 0) / notices.length;
      const short = notices.filter((n) => n <= 1).length;
      out.push({
        key: "notice",
        label: "Notice given",
        value: `${Math.max(0, Math.round(avg))} ${Math.round(avg) === 1 ? "day" : "days"}`,
        note: short
          ? `${short} of ${notices.length} asked a day or less ahead`
          : "Always asked more than a day ahead",
      });
    }

    const byType = new Map<string, number>();
    for (const l of live)
      byType.set(
        l.leaveType || "leave",
        (byType.get(l.leaveType || "leave") || 0) + 1,
      );
    const [topType, topN] = [...byType.entries()].sort(
      (a, b) => b[1] - a[1],
    )[0];
    out.push({
      key: "type",
      label: "Most asked for",
      value: cap(String(topType)),
      note: `${topN} of ${live.length} requests`,
      meter: topN / live.length,
    });
    return out;
  })();

  const recentItems = [...history]
    .sort(
      (a, b) =>
        new Date(b.appliedDate || b.createdAt || b.startDate || 0).getTime() -
        new Date(a.appliedDate || a.createdAt || a.startDate || 0).getTime(),
    )
    .slice(0, 6);

  /* ---------------- Exports ---------------- */
  const STEP_LABELS: Record<"pdf" | "excel", string[]> = {
    pdf: [
      "Composing the report document",
      "Rendering pages",
      "Building the PDF",
      "Saving your file",
    ],
    excel: [
      "Collecting report data",
      "Building worksheets",
      "Saving your file",
    ],
  };
  const activeLabels = STEP_LABELS[exportKind ?? "pdf"];
  const exportSteps: ProgressStep[] = activeLabels.map((label, i) => ({
    label,
    status:
      exportStep > i + 1 ? "done" : exportStep === i + 1 ? "active" : "pending",
  }));
  const isExporting = exportKind !== null;
  // A short pause lets the overlay paint between steps.
  const yieldFrame = () => new Promise((r) => setTimeout(r, 220));

  /**
   * One model, both exports. The PDF and the workbook are rendered from this
   * rather than from the page, which keeps them consistent with each other.
   */
  const buildModel = (): ReportModel => ({
    employee: {
      name: employee.name || "-",
      email: employee.email || "",
      employeeId: employee.employeeId || "",
      position: employee.position || "",
      department: departmentName,
      status: statusActive ? "Active" : employee.status || "Inactive",
      joinDate: shortDate(employee.joinDate),
      tenureYears,
    },
    period: monthYear,
    generatedAt: generatedDate.toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }),
    generatedBy: `${user?.name ?? "-"}${user?.email ? ` (${user.email})` : ""}`,
    balance: leaveRows.map((r) => ({
      label: LEAVE_META[r.key].label,
      hex: LEAVE_META[r.key].hex,
      allocated: r.allocated,
      used: r.used,
      remaining: r.remaining,
    })),
    monthly,
    history: [...history]
      .sort(
        (a, b) =>
          new Date(b.createdAt || b.startDate || 0).getTime() -
          new Date(a.createdAt || a.startDate || 0).getTime(),
      )
      .map((l) => ({
        type: cap(String(l.leaveType || "leave")),
        from: shortDate(l.startDate),
        to: shortDate(l.endDate || l.startDate),
        days: l.totalDays || 0,
        status: l.status || "-",
        reason: l.reason || "-",
        appliedOn: shortDate(l.createdAt),
      })),
    totals: {
      allocated: leaveRows.reduce((s, r) => s + r.allocated, 0),
      used: leaveRows.reduce((s, r) => s + r.used, 0),
      remaining: totalRemaining,
    },
  });

  const runExport = async (
    kind: "pdf" | "excel",
    steps: number,
    job: (advance: (step: number) => Promise<void>) => Promise<void>,
  ) => {
    setExportError(null);
    setExportKind(kind);
    setExportStep(1);
    await yieldFrame();
    const advance = async (step: number) => {
      setExportStep(step);
      await yieldFrame();
    };
    try {
      await job(advance);
      setExportStep(steps + 1);
      await new Promise((r) => setTimeout(r, 700));
    } catch (error) {
      console.error(`Failed to generate ${kind}:`, error);
      setExportError(
        `We couldn't build the ${kind === "pdf" ? "PDF" : "Excel file"}. Please try again.`,
      );
    } finally {
      setExportKind(null);
      setExportStep(0);
    }
  };

  const handleDownloadPDF = () =>
    runExport("pdf", 4, async (advance) => {
      const model = await withInlinedImages(
        buildModel(),
        employee.profilePicture,
      );
      await advance(2);
      await exportReportPdf(model, {
        onPage: (done, total) => setExportStep(done >= total ? 4 : 3),
      });
    });

  const handleDownloadExcel = () =>
    runExport("excel", 3, async (advance) => {
      const model = buildModel();
      await advance(2);
      await exportReportExcel(model);
      await advance(3);
    });

  const exportsBusy = isExporting || loadingBalance || loadingHistory;

  return (
    <div className="space-y-6">
      {isExporting && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[var(--overlay-scrim)] p-4 backdrop-blur-sm">
          <div className="animate-pop-in">
            <StepProgress
              title={
                exportStep > activeLabels.length
                  ? exportKind === "excel"
                    ? "Workbook ready"
                    : "Report ready"
                  : exportKind === "excel"
                    ? "Building your workbook..."
                    : "Generating your report..."
              }
              steps={exportSteps}
              progress={(exportStep / activeLabels.length) * 100}
              eta={
                exportStep > activeLabels.length
                  ? "Completed"
                  : "This usually takes a few seconds"
              }
            />
          </div>
        </div>
      )}

      <ReportHeader
        eyebrow={
          <button
            type="button"
            onClick={handleChooseAnother}
            className="deck-focus -ml-1 inline-flex items-center gap-1.5 rounded-full px-1 transition-colors hover:text-brand-700 dark:hover:text-white"
          >
            <ArrowLeftIcon className="h-4 w-4 text-brand-600 dark:text-brand-300" />
            All employees
            <span className="text-gray-300 dark:text-gray-600">/</span>
            Leave report - {monthYear}
          </button>
        }
        title={employee.name || "Employee report"}
        line={`${[employee.position, deptName(employee)].filter(Boolean).join(" in ") || "Employee"}. Their balance for ${balanceYear}, how they take leave, and every request on record.`}
      >
        <GhostButton onClick={handleDownloadExcel} disabled={exportsBusy}>
          {exportKind === "excel" ? (
            <>
              <LoadingSpinner size="sm" /> Building...
            </>
          ) : (
            <>
              <TableCellsIcon className="h-4 w-4" /> Excel
            </>
          )}
        </GhostButton>
        <PrimaryButton onClick={handleDownloadPDF} disabled={exportsBusy}>
          {exportKind === "pdf" ? (
            <>
              <LoadingSpinner size="sm" /> Generating...
            </>
          ) : (
            <>
              <DocumentArrowDownIcon className="h-4 w-4" /> Download PDF
            </>
          )}
        </PrimaryButton>
      </ReportHeader>

      {exportError && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          <span>{exportError}</span>
          <button
            type="button"
            onClick={() => setExportError(null)}
            className="text-xs font-semibold underline underline-offset-2"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Keyed by person so a new report replays the deck's entrance. */}
      <DeckGrid key={employeeId} className="grid grid-cols-12 gap-6">
        <Cell className="col-span-12 xl:col-span-4">
          <ProfileCard
            employee={employee}
            tenureYears={tenureYears}
            period={monthYear}
            onOpenProfile={() => navigate(`/employees/${employee._id}`)}
          />
        </Cell>
        <Cell className="col-span-12 xl:col-span-8">
          <QuotaCard
            lines={quota}
            loading={loadingBalance}
            year={balanceYear}
          />
        </Cell>

        <Cell className="col-span-12">
          <StatBand
            title="Requests on record"
            text={`Where ${first}'s leave requests stand, and the days the approved ones add up to.`}
            stats={bandStats}
            loading={loadingHistory}
            action={{
              title: "Leave requests",
              text: pending ? `${pending} waiting` : "Open the list",
              onClick: () => navigate("/leaves"),
            }}
          />
        </Cell>

        <Cell className="col-span-12 xl:col-span-8">
          <UsageCard
            months={usage}
            loading={loadingHistory}
            range={range}
            onRange={setRange}
            name={first}
          />
        </Cell>
        <Cell className="col-span-12 xl:col-span-4">
          <LeaveMixCard
            title="Days taken by type"
            caption={`This leave year, against each allowance`}
            unit="days"
            items={quota.map((q) => ({
              key: q.key,
              name: q.label.split(" ")[0],
              value: q.used,
              total: q.total,
            }))}
          />
        </Cell>

        <Cell className="col-span-12 xl:col-span-8">
          <RecentRequests
            title="Leave history"
            caption={
              history.length > recentItems.length
                ? `The latest ${recentItems.length} of ${history.length} requests. The download holds all of them.`
                : `${history.length} ${history.length === 1 ? "request" : "requests"} on record`
            }
            items={recentItems}
            loading={loadingHistory}
            isAdmin={false}
            onOpen={() => navigate("/leaves")}
            viewAllLabel="All requests"
          />
        </Cell>
        <Cell className="col-span-12 xl:col-span-4">
          <HabitsCard
            habits={habits}
            loading={loadingHistory}
            onOpen={() => navigate("/leaves")}
          />
        </Cell>
      </DeckGrid>

      <p className="inline-flex w-full items-center justify-center gap-1.5 px-1 pb-2 text-center text-xs text-gray-400 dark:text-gray-500">
        <SparklesIcon className="h-3.5 w-3.5" />
        Generated {generatedDate.toLocaleDateString()} at{" "}
        {generatedDate.toLocaleTimeString([], {
          hour: "numeric",
          minute: "2-digit",
        })}{" "}
        by {user?.name}
      </p>
    </div>
  );
};

/** A stable empty list, so derived values do not churn while loading. */
const EMPTY: any[] = [];
const historyOf = (leaves: any[] | undefined) => leaves || EMPTY;

export default ReportsPage;
