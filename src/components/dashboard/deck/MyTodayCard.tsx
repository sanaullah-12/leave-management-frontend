import React from "react";
import {
  ArrowLeftOnRectangleIcon,
  ArrowRightOnRectangleIcon,
  ClockIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/outline";
import type { RosterDayRow } from "../../attendance/RosterTables";
import { Card, Shimmer, StatusPill, toneOf } from "./primitives";
import { CountUp } from "./motionKit";

/**
 * Today, for an employee: their own attendance, first thing on the
 * dashboard. When they checked in against the cut-off, whether they have
 * checked out, and how much of a working day is done - the ring fills
 * toward eight hours, and keeps counting while they are still in.
 *
 * The row is the roster's, the same one the attendance page shows, so the
 * two screens always agree.
 */

interface Props {
  row?: RosterDayRow | null;
  cutoffTime?: string;
  loading: boolean;
  dateLabel: string;
  onOpen: () => void;
}

const DAY_MINUTES = 8 * 60;

const hm = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return h ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m`;
};

const Ring: React.FC<{ share: number; label: string; sub: string }> = ({
  share,
  label,
  sub,
}) => {
  const r = 40;
  const c = 2 * Math.PI * r;
  const [p, setP] = React.useState(0);
  React.useEffect(() => {
    const raf = requestAnimationFrame(() =>
      setP(Math.max(0, Math.min(1, share))),
    );
    return () => cancelAnimationFrame(raf);
  }, [share]);
  const id = React.useId().replace(/:/g, "");
  return (
    <div className="relative h-[92px] w-[92px] shrink-0">
      <svg
        viewBox="0 0 100 100"
        className="h-full w-full -rotate-90"
        aria-hidden
      >
        <defs>
          <linearGradient id={id} x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stopColor="rgb(var(--brand-500))" />
            <stop offset="100%" stopColor="rgb(var(--brand-300))" />
          </linearGradient>
        </defs>
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          className="stroke-gray-200 dark:stroke-white/[0.12]"
          strokeWidth="10"
        />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke={`url(#${id})`}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - p)}
          style={{
            transition:
              "stroke-dashoffset 2s cubic-bezier(0.25,0.6,0.3,1) 0.5s",
          }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <p className="deck-figure text-[16px] text-gray-900 dark:text-white">
            {label}
          </p>
          <p className="text-[10px] font-medium text-gray-500 dark:text-white/60">
            {sub}
          </p>
        </div>
      </div>
    </div>
  );
};

const MyTodayCard: React.FC<Props> = ({
  row,
  cutoffTime,
  loading,
  dateLabel,
  onOpen,
}) => {
  // A minute tick, so time worked keeps moving while they are still in.
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(t);
  }, []);

  const checkedIn = !!row?.checkIn;
  const stillIn = checkedIn && !row?.checkOut;
  const worked =
    row?.workedMinutes && row.workedMinutes > 0
      ? row.workedMinutes
      : stillIn && row?.checkInAt
        ? Math.max(0, (now - new Date(row.checkInAt).getTime()) / 60000)
        : 0;
  const tone = toneOf(row?.status);
  const late = (row?.lateMinutes || 0) > 0;

  const tiles = [
    {
      key: "in",
      label: "Checked in",
      value: row?.checkIn || "-",
      icon: ArrowRightOnRectangleIcon,
    },
    {
      key: "out",
      label: "Checked out",
      value: row?.checkOut || (stillIn ? "Still in" : "-"),
      icon: ArrowLeftOnRectangleIcon,
    },
    {
      key: "worked",
      label: stillIn ? "So far" : "Worked",
      value: worked ? hm(worked) : "-",
      icon: ClockIcon,
    },
    {
      key: "late",
      label: "Late by",
      value: late ? row?.lateDisplay || hm(row?.lateMinutes || 0) : "On time",
      icon: ExclamationTriangleIcon,
    },
  ];

  return (
    <Card tone="ink" className="flex flex-col" label="Your day">
      <svg
        aria-hidden
        viewBox="0 0 200 200"
        className="pointer-events-none absolute -right-16 -top-16 -z-10 h-64 w-64 text-brand-600/[0.1] dark:text-white/[0.06]"
      >
        {[98, 74, 50].map((r) => (
          <circle
            key={r}
            cx="100"
            cy="100"
            r={r}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
          />
        ))}
      </svg>

      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="deck-overline text-gray-500 dark:text-white/55">
            Your day
          </p>
          <p className="mt-1 text-[13px] font-medium text-gray-600 dark:text-white/80">
            {dateLabel}
          </p>
        </div>
        {cutoffTime && (
          <span className="inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-brand-600/[0.06] px-3 text-[11.5px] font-semibold text-gray-700 ring-1 ring-inset ring-brand-600/[0.12] dark:bg-white/10 dark:text-white/85 dark:ring-white/10">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_0_3px_rgb(var(--success-400)/0.25)]" />
            Cut-off {cutoffTime}
          </span>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-4">
        <div className="min-w-0">
          {loading ? (
            <>
              <Shimmer className="h-10 w-28 !bg-gray-100 dark:!bg-white/10" />
              <Shimmer className="mt-2 h-4 w-24 !bg-gray-100 dark:!bg-white/10" />
            </>
          ) : checkedIn ? (
            <>
              <p className="deck-figure text-[38px] text-gray-900 dark:text-white">
                {row?.checkIn}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <StatusPill tone={tone}>
                  {late
                    ? `Late by ${row?.lateDisplay || hm(row?.lateMinutes || 0)}`
                    : undefined}
                </StatusPill>
                <span className="text-[12.5px] text-gray-600 dark:text-white/70">
                  {stillIn ? "You are checked in" : "Day complete"}
                </span>
              </div>
            </>
          ) : row?.status && tone !== "none" ? (
            <>
              <p className="deck-figure text-[28px] text-gray-900 dark:text-white">
                {row.status}
              </p>
              <p className="mt-1.5 text-[13px] text-gray-500 dark:text-white/65">
                No check-in is expected today.
              </p>
            </>
          ) : (
            <>
              <p className="deck-figure text-[28px] text-gray-900 dark:text-white">
                Not checked in
              </p>
              <p className="mt-1.5 max-w-[24ch] text-[13px] text-gray-500 dark:text-white/65">
                Your check-in appears here the moment the device records it.
              </p>
            </>
          )}
        </div>
        <Ring
          share={loading ? 0 : worked / DAY_MINUTES}
          label={
            loading || !worked
              ? "-"
              : `${Math.min(100, Math.round((worked / DAY_MINUTES) * 100))}%`
          }
          sub="of 8 hours"
        />
      </div>

      <ul className="mt-4 grid grid-cols-2 gap-2">
        {tiles.map((t) => {
          const Icon = t.icon;
          return (
            <li key={t.key} className="min-w-0">
              <button
                type="button"
                onClick={onOpen}
                aria-label={`${t.label}: ${loading ? "-" : t.value}. Open attendance`}
                className="deck-focus flex w-full items-center gap-2 rounded-2xl bg-brand-600/[0.06] px-2 py-2 text-left ring-1 ring-inset ring-brand-600/[0.12] transition-colors hover:bg-brand-600/[0.1] dark:bg-white/[0.05] dark:ring-white/[0.07] dark:hover:bg-white/[0.1]"
              >
                <span
                  className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-white shadow-[0_6px_14px_-6px_rgb(0_0_0/0.6)] ${
                    t.key === "late" && late ? "bg-amber-500" : "bg-brand-600"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <span className="min-w-0">
                  <b className="block truncate font-display text-[14.5px] font-bold leading-none tabular-nums text-gray-900 dark:text-white">
                    {loading ? (
                      "-"
                    ) : t.key === "worked" && worked ? (
                      <CountUp value={t.value} />
                    ) : (
                      t.value
                    )}
                  </b>
                  <span className="mt-1 block truncate text-[11.5px] text-gray-600 dark:text-white/70">
                    {t.label}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
};

export default MyTodayCard;
