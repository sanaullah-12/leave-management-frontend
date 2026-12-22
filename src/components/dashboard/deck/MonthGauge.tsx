import React from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowTrendingDownIcon,
  ArrowTrendingUpIcon,
} from "@heroicons/react/24/outline";
import { motion, useReducedMotion } from "framer-motion";
import { attendanceAPI } from "../../../services/api";
import { CountUp, ticks, useSeen } from "./motionKit";
import { useFormatters } from "../../../i18n/useFormatters";
import {
  Card,
  CardHead,
  HeadLink,
  Shimmer,
  TONES,
  type ToneKey,
} from "./primitives";

/**
 * The month so far as a half-circle gauge: every working day split by how it
 * counted, with the on-time share in the middle.
 *
 * An admin reads the company aggregate (/db/status-summary); an employee reads
 * their own summary (/db/frontend). Both are the figures the attendance page
 * shows for the same range, so the gauge never disagrees with it.
 */

interface Props {
  role?: string;
  employeeId?: string | number;
  onOpen: () => void;
}

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

type Slice = { key: ToneKey; value: number };

/** A month as from/to, `back` months ago. The current month runs to today. */
const monthRange = (back: number) => {
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth() - back, 1);
  const last =
    back === 0
      ? now
      : new Date(now.getFullYear(), now.getMonth() - back + 1, 0);
  return { from: iso(first), to: iso(last), month: first.getMonth() };
};

const useMonth = (
  role: string | undefined,
  employeeId: string | number | undefined,
  back: number,
) => {
  const { from, to } = monthRange(back);

  return useQuery({
    queryKey: ["deck-month", role, employeeId ?? null, from, to],
    enabled: role === "admin" || (role === "employee" && !!employeeId),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    queryFn: async (): Promise<{
      slices: Slice[];
      people?: number;
      days?: number;
    }> => {
      if (role === "admin") {
        const res = await attendanceAPI.getAttendanceStatusSummary(from, to);
        const d = res.data;
        if (!d?.success || !d.activeDays) return { slices: [] };
        return {
          people: d.totalEmployees,
          days: d.activeDays,
          slices: [
            { key: "onTime", value: d.onTime || 0 },
            { key: "late", value: d.late || 0 },
            { key: "remote", value: d.workFromHome || 0 },
            { key: "leave", value: d.onLeave || 0 },
            { key: "absent", value: d.absent || 0 },
          ],
        };
      }
      const res = await attendanceAPI.getEmployeeAttendance(
        "",
        String(employeeId),
        from,
        to,
      );
      const s = res.data?.summary;
      if (!s) return { slices: [] };
      return {
        slices: [
          {
            key: "onTime",
            value: Math.max(0, (s.presentDays || 0) - (s.lateDays || 0)),
          },
          { key: "late", value: s.lateDays || 0 },
          { key: "remote", value: s.wfhDays || 0 },
          { key: "leave", value: s.onLeaveDays || 0 },
          { key: "absent", value: s.absentDays || 0 },
        ],
      };
    },
  });
};

const polar = (r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return [100 + r * Math.cos(a), 100 - r * Math.sin(a)];
};
const arc = (r: number, from: number, to: number) => {
  const [x0, y0] = polar(r, from);
  const [x1, y1] = polar(r, to);
  return `M${x0.toFixed(2)},${y0.toFixed(2)} A${r},${r} 0 0 1 ${x1.toFixed(2)},${y1.toFixed(2)}`;
};

const MonthGauge: React.FC<Props> = ({ role, employeeId, onOpen }) => {
  const fmt = useFormatters();
  const { data, isLoading, isError } = useMonth(role, employeeId, 0);
  const { data: before } = useMonth(role, employeeId, 1);
  const noDevice = role === "employee" && !employeeId;
  const maskId = `${React.useId().replace(/:/g, "")}-sweep`;
  const gaugeRef = React.useRef<HTMLDivElement>(null);
  const seen = useSeen(gaugeRef);
  const reduce = useReducedMotion();

  const slices = (data?.slices || []).filter((s) => s.value > 0);
  const total = slices.reduce((a, s) => a + s.value, 0);
  const onTime = slices.find((s) => s.key === "onTime")?.value || 0;
  const share = total ? Math.round((onTime / total) * 100) : 0;

  // Last month, for the comparison under the legend.
  const beforeTotal = (before?.slices || []).reduce((a, x) => a + x.value, 0);
  const beforeOnTime =
    (before?.slices || []).find((x) => x.key === "onTime")?.value || 0;
  const beforeShare = beforeTotal
    ? Math.round((beforeOnTime / beforeTotal) * 100)
    : null;
  const delta = beforeShare !== null && total ? share - beforeShare : null;
  const lastMonth = fmt.monthLong(monthRange(1).month);

  const month = fmt.monthLong(new Date().getMonth());
  const caption =
    role === "admin" && data?.people
      ? `${data.people} people over ${data.days} working days`
      : `Your working days in ${month} so far`;

  // Lay the slices along the arc from the left, with a hairline gap between.
  const R = 78;
  const GAP = 1.6;
  let cursor = 180;
  const arcs = slices.map((s) => {
    const span = (s.value / total) * 180;
    const from = cursor - (cursor === 180 ? 0 : GAP / 2);
    const to = cursor - span + (cursor - span <= 0.01 ? 0 : GAP / 2);
    cursor -= span;
    return { ...s, d: arc(R, from, Math.max(to, 0)) };
  });

  return (
    <Card className="flex flex-col">
      <CardHead
        title={`${month} so far`}
        caption={caption}
        action={<HeadLink onClick={onOpen}>Details</HeadLink>}
      />

      <div
        ref={gaugeRef}
        className="relative mx-auto mt-4 w-full max-w-[280px]"
      >
        <svg viewBox="0 0 200 112" className="w-full" aria-hidden>
          <path
            d={arc(R, 180, 0)}
            fill="none"
            stroke="var(--deck-well)"
            strokeWidth="24"
          />
          <defs>
            <mask
              id={maskId}
              maskUnits="userSpaceOnUse"
              x="0"
              y="0"
              width="200"
              height="112"
            >
              <motion.path
                key={isLoading ? "wait" : "data"}
                d={arc(R, 180, 0)}
                fill="none"
                stroke="white"
                strokeWidth="30"
                initial={{ pathLength: reduce ? 1 : 0 }}
                animate={{ pathLength: seen && !isLoading ? 1 : 0 }}
                transition={{ duration: 2, ease: ticks(26), delay: 0.5 }}
              />
            </mask>
          </defs>
          <g mask={`url(#${maskId})`}>
            {!isLoading &&
              arcs.map((a) => (
                <path
                  key={a.key}
                  d={a.d}
                  fill="none"
                  stroke={TONES[a.key].fill}
                  strokeWidth="24"
                />
              ))}
          </g>
        </svg>
        <div className="absolute inset-x-0 bottom-0 text-center">
          {isLoading ? (
            <Shimmer className="mx-auto h-9 w-20" />
          ) : (
            <>
              <p className="deck-figure text-[36px] text-gray-900 dark:text-white">
                {total ? (
                  <CountUp value={`${share}%`} duration={2} delay={0.5} />
                ) : (
                  "-"
                )}
              </p>
              <p className="mt-1 text-[12px] font-medium text-gray-500 dark:text-gray-400">
                {total ? "of days on time" : "nothing recorded"}
              </p>
            </>
          )}
        </div>
      </div>

      <div className="mt-6 flex-1">
        {noDevice ? (
          <p className="text-center text-[13px] text-gray-500 dark:text-gray-400">
            No device ID is linked to your account yet.
          </p>
        ) : isError ? (
          <p className="text-center text-[13px] text-gray-500 dark:text-gray-400">
            Could not load this month's attendance.
          </p>
        ) : (
          <ul className="grid grid-cols-2 gap-x-5 gap-y-3">
            {(isLoading ? [] : data?.slices || []).map((s) => (
              <li key={s.key} className="flex items-center gap-2 text-[12.5px]">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-[4px]"
                  style={{ background: TONES[s.key].fill }}
                />
                <span className="min-w-0 flex-1 truncate text-gray-600 dark:text-gray-300">
                  {TONES[s.key].label}
                </span>
                <span className="font-semibold tabular-nums text-gray-900 dark:text-white">
                  {s.value}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {beforeShare !== null && !isLoading && (
        <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl bg-[var(--deck-well)] px-4 py-3">
          <span className="min-w-0">
            <span className="block text-[12px] text-gray-500 dark:text-gray-400">
              {lastMonth}
            </span>
            <span className="block font-display text-[16px] font-bold tabular-nums text-gray-900 dark:text-white">
              {beforeShare}% on time
            </span>
          </span>
          {delta !== null && (
            <span
              className={`inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[12px] font-bold tabular-nums ${
                delta === 0
                  ? "bg-gray-100 text-gray-600 dark:bg-white/5 dark:text-gray-300"
                  : delta > 0
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300"
                    : "bg-rose-50 text-rose-700 dark:bg-rose-400/15 dark:text-rose-300"
              }`}
            >
              {delta > 0 ? (
                <ArrowTrendingUpIcon className="h-3.5 w-3.5" />
              ) : delta < 0 ? (
                <ArrowTrendingDownIcon className="h-3.5 w-3.5" />
              ) : null}
              {delta === 0
                ? "No change"
                : `${delta > 0 ? "+" : ""}${delta} pts this month`}
            </span>
          )}
        </div>
      )}
    </Card>
  );
};

export default MonthGauge;
