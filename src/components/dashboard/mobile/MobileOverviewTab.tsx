import React from "react";
import { ArrowUpRightIcon } from "@heroicons/react/24/outline";
import AttendanceBoard from "../../attendance/AttendanceBoard";
import DashboardAnnouncements from "../../DashboardAnnouncements";
import type { DashboardKpi } from "./types";

/**
 * The tab the dashboard opens on: the four headline figures, then today.
 *
 * It answers the two questions the app is opened to ask - how much leave is
 * moving, and who is in - and stops there. Everything else the desktop page
 * stacks below those two lives on a tab of its own, because on a phone a
 * section you have to scroll past is a section that costs you the one you
 * came for.
 *
 * The roster underneath is the shared AttendanceBoard, which already reads as
 * a list rather than a table below `lg`. Reusing it is what keeps "who is
 * late today" the same answer here as on the attendance page - a second copy
 * of that read would be a second chance for the two to disagree.
 */

interface Props {
  kpis: DashboardKpi[];
  role?: string;
  onOpenAttendance: () => void;
  hive?: React.ReactNode;
  hiveFilter?: string | null;
  onHiveFilter?: (status: string | null) => void;
}

/**
 * One headline figure.
 *
 * Centred and four across, which is tighter than the two-across tiles the
 * attendance screens use. It earns the width here because this row is the
 * first thing on the screen and all four are counts of the same thing - a
 * split reads as a split when you can see it in one line.
 */
const KpiTile: React.FC<{ kpi: DashboardKpi }> = ({ kpi }) => {
  const Icon = kpi.icon;
  const body = (
    <>
      <Icon className="mx-auto mb-1.5 h-4 w-4 text-brand-600 dark:text-brand-300" />
      {/* Two lines of room, so "Pending Requests" keeps both of its words in
          a 78px column instead of being cut to "Pending". */}
      <p className="min-h-[24px] text-[9.5px] font-semibold leading-[1.25] text-gray-500 dark:text-gray-400">
        {kpi.label}
      </p>
      <p className="mt-1 font-display text-[20px] font-bold leading-none tracking-[-0.03em] tabular-nums text-gray-900 dark:text-white">
        {kpi.value}
        {kpi.suffix && (
          <span className="ml-0.5 text-[10px] font-semibold text-gray-400 dark:text-gray-500">
            {kpi.suffix}
          </span>
        )}
      </p>
    </>
  );

  // The four figures share one glass pane, split by hairlines.
  const shell =
    "border-l border-[var(--pane-divider)] px-1 py-3.5 text-center first:border-l-0";

  return kpi.onClick ? (
    <button
      type="button"
      onClick={kpi.onClick}
      className={`${shell} active:bg-[var(--pane-well)]`}
    >
      {body}
    </button>
  ) : (
    <div className={shell}>{body}</div>
  );
};

const MobileOverviewTab: React.FC<Props> = ({
  kpis,
  role,
  onOpenAttendance,
  hive,
  hiveFilter,
  onHiveFilter,
}) => (
  <div className="space-y-6">
    {hive ?? (
      <div className="glass grid grid-cols-4 overflow-hidden !rounded-[20px]">
        {kpis.map((kpi) => (
          <KpiTile key={kpi.label} kpi={kpi} />
        ))}
      </div>
    )}

    {/* Announcements stay on Overview rather than moving to Activity: one that
        went up this morning is news, and news belongs on the screen the app
        opens on. */}
    <DashboardAnnouncements />

    <div className="glass p-4">
      <AttendanceBoard
        variant="dashboard"
        role={role}
        {...(hive
          ? {
              hideSummary: true,
              statusFilter: hiveFilter ?? null,
              onStatusFilterChange: onHiveFilter,
            }
          : {})}
        footer={
          <button
            type="button"
            onClick={onOpenAttendance}
            className="flex items-center gap-1.5 text-[12.5px] font-semibold text-brand-700 dark:text-brand-300"
          >
            Open the attendance page
            <ArrowUpRightIcon className="h-3.5 w-3.5" />
          </button>
        }
      />
    </div>
  </div>
);

export default MobileOverviewTab;
