import React, { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  BellAlertIcon,
  ChevronRightIcon,
  HomeModernIcon,
} from "@heroicons/react/24/outline";
import {
  Card,
  CardHead,
  EmptyNote,
  Face,
  Shimmer,
} from "../dashboard/deck/primitives";
import { DECK_EASE } from "../dashboard/deck/motionKit";
import WfhSessionDrawer from "../workFromHome/WfhSessionDrawer";
import {
  formatClock,
  formatHm,
  formatPlannedWindow,
} from "../workFromHome/sessionFormat";
import {
  byUrgency,
  heartbeatGraceMs,
  useSecondTick,
  workedMs,
} from "../workFromHome/liveTiming";
import {
  canAskForDesktopNotices,
  requestDesktopNotices,
  showDesktopNotice,
} from "../../services/desktopNotifications";
import { showErrorToast, showSuccessToast } from "../../utils/toastHelpers";
import {
  useWfhLiveMonitor,
  type WfhRowStatus,
} from "../../hooks/useWfhSession";
import DayTrack from "./DayTrack";
import { DAY_TONE, plural } from "./wfhParts";

/**
 * Everyone working from home today, as a floor of desks.
 *
 * The bar at the top is the whole team split by state; each desk below is
 * one person: what they are on, how long they have worked, and their day
 * drawn against the hours they planned. Desks are ordered by urgency -
 * working, then paused, then not started, then done - and a desk with a
 * session opens that day's full report.
 */

const ORDER: WfhRowStatus[] = ["working", "paused", "not_started", "completed"];

const LiveFloor: React.FC = () => {
  const reduce = useReducedMotion();
  const { data, isLoading } = useWfhLiveMonitor(true);
  const [open, setOpen] = useState<{ id: string; name: string } | null>(null);
  const [filter, setFilter] = useState<WfhRowStatus | null>(null);
  const [canAsk, setCanAsk] = useState(() => canAskForDesktopNotices());

  const rows = data?.rows ?? [];
  const summary = data?.summary;
  const hasLive = rows.some((r) => r.status === "working");
  const now = useSecondTick(hasLive);
  const grace = heartbeatGraceMs(data?.config?.heartbeatSeconds);
  const sorted = byUrgency(rows).filter((r) => !filter || r.status === filter);
  const totalWorked = rows.reduce((n, r) => n + workedMs(r, now, grace), 0);

  const askForNotices = async () => {
    const state = await requestDesktopNotices({ userInitiated: true });
    setCanAsk(canAskForDesktopNotices());
    if (state === "granted") {
      showSuccessToast("Desktop alerts on for work from home sessions");
      void showDesktopNotice({
        tag: "wfh-desktop-alerts-on",
        title: "Stafhive alerts are on",
        body: "You will be told here when a work from home timer starts, pauses, resumes or finishes.",
        force: true,
        pushWillDeliver: false,
      });
    } else if (state === "denied") {
      showErrorToast(
        "Your browser is blocking notifications for Stafhive. Allow them in your browser's site settings to turn this on.",
      );
    }
  };

  const total = summary?.total ?? rows.length;

  return (
    <Card className="!h-auto !p-[26px]" label="Working from home today">
      <CardHead
        title="Home floor"
        caption="Everyone approved to work from home today, live"
        action={
          canAsk && (
            <button
              type="button"
              onClick={askForNotices}
              className="deck-focus inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--deck-well)] px-3.5 text-[12.5px] font-semibold text-gray-700 hover:text-gray-900 dark:text-gray-200 dark:hover:text-white"
            >
              <BellAlertIcon className="h-4 w-4" />
              Desktop alerts
            </button>
          )
        }
      />

      {/* ---------------- The team, split by state ---------------- */}
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_220px] lg:items-end">
        <div>
          <div className="flex h-3 gap-1 overflow-hidden rounded-full">
            {total === 0 ? (
              <span className="flex-1 rounded-full bg-[var(--deck-well)]" />
            ) : (
              ORDER.map((s, i) => {
                const n = summary?.[s] ?? 0;
                if (!n) return null;
                return (
                  <motion.span
                    key={s}
                    className="rounded-full"
                    style={{ background: DAY_TONE[s].ink }}
                    initial={reduce ? false : { flexGrow: 0 }}
                    animate={{ flexGrow: n }}
                    transition={{
                      duration: 0.9,
                      delay: 0.1 + i * 0.08,
                      ease: DECK_EASE,
                    }}
                  />
                );
              })
            )}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {ORDER.map((s) => {
              const on = filter === s;
              const n = summary?.[s] ?? 0;
              return (
                <button
                  key={s}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setFilter(on ? null : s)}
                  className="deck-focus inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-[13px] font-semibold transition-colors"
                  style={{
                    background: on ? DAY_TONE[s].ink : "var(--deck-well)",
                    color: on ? "#fff" : undefined,
                  }}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      s === "working" && !on ? "wfh-live" : ""
                    }`}
                    style={{
                      background: on ? "#fff" : DAY_TONE[s].ink,
                      color: DAY_TONE[s].ink,
                    }}
                  />
                  <span
                    className={on ? "" : "text-gray-700 dark:text-gray-200"}
                  >
                    {DAY_TONE[s].label}
                  </span>
                  <span
                    className={`tabular-nums ${on ? "text-white/80" : "text-gray-400"}`}
                  >
                    {n}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <div className="rounded-2xl bg-[var(--deck-well)] px-5 py-4">
          <p className="text-[12px] font-medium text-gray-500 dark:text-gray-400">
            Worked from home today
          </p>
          <p className="mt-1 text-[28px] font-bold leading-none tracking-tight tabular-nums text-gray-900 dark:text-white">
            {formatHm(totalWorked)}
          </p>
          <p className="mt-1 text-[12px] text-gray-500 dark:text-gray-400">
            across {plural(total, "person", "people")}
          </p>
        </div>
      </div>

      {/* ---------------- Desks ---------------- */}
      <div className="mt-6">
        {isLoading ? (
          <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
            {Array.from({ length: 3 }, (_, i) => (
              <Shimmer key={i} className="h-[168px] w-full" />
            ))}
          </div>
        ) : sorted.length === 0 ? (
          <EmptyNote
            icon={HomeModernIcon}
            title={
              rows.length ? "Nobody in this state" : "Nobody is home today"
            }
            text={
              rows.length
                ? "Pick another state above, or clear the filter."
                : "Approved work from home days appear here with their live timers."
            }
          />
        ) : (
          <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
            {sorted.map((row, i) => {
              const session = row.session;
              const tone = DAY_TONE[row.status];
              const worked = workedMs(row, now, grace);
              return (
                <motion.button
                  key={row.employee._id}
                  type="button"
                  disabled={!session}
                  onClick={() =>
                    session &&
                    setOpen({ id: session._id, name: row.employee.name })
                  }
                  initial={reduce ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.45,
                    delay: Math.min(i, 9) * 0.05,
                    ease: DECK_EASE,
                  }}
                  whileHover={session && !reduce ? { y: -3 } : undefined}
                  className="deck-focus group flex flex-col rounded-[22px] bg-[var(--deck-well)] p-4 text-left transition-shadow hover:shadow-[var(--deck-shadow-hover)] disabled:cursor-default"
                >
                  <div className="flex items-start gap-3">
                    <span className="relative shrink-0">
                      <Face
                        name={row.employee.name}
                        src={row.employee.profilePicture || null}
                        size={42}
                      />
                      <span
                        className={`absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full ring-[3px] ring-[color:var(--deck-well)] ${
                          row.status === "working" ? "wfh-live" : ""
                        }`}
                        style={{ background: tone.ink, color: tone.ink }}
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-semibold text-gray-900 dark:text-white">
                        {row.employee.name}
                      </span>
                      <span className="block truncate text-[12px] text-gray-500 dark:text-gray-400">
                        {row.employee.department ||
                          `ID ${row.employee.employeeId}`}
                      </span>
                    </span>
                    <span className="text-right">
                      <span className="block text-[20px] font-bold leading-none tabular-nums text-gray-900 dark:text-white">
                        {session ? formatHm(worked) : "-"}
                      </span>
                      <span
                        className="mt-1 block text-[11px] font-bold uppercase tracking-[0.06em]"
                        style={{ color: tone.ink }}
                      >
                        {tone.label}
                      </span>
                    </span>
                  </div>

                  <p className="mt-3 truncate text-[12.5px] text-gray-600 dark:text-gray-300">
                    {session?.currentTask ? (
                      <>
                        <span className="text-gray-400">On </span>
                        <span className="font-semibold">
                          {session.currentTask.title}
                        </span>
                      </>
                    ) : session ? (
                      `${session.tasks.filter((t) => t.status === "completed").length} of ${session.tasks.length} tasks done`
                    ) : (
                      "Has not started the timer yet"
                    )}
                  </p>

                  <div className="mt-3">
                    <DayTrack
                      compact
                      plannedStart={row.plannedStartTime}
                      plannedEnd={row.plannedEndTime}
                      segments={session?.segments ?? []}
                      now={now}
                      live={row.status === "working" || row.status === "paused"}
                      ink={tone.ink}
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11.5px] text-gray-500 dark:text-gray-400">
                    <span>
                      {session
                        ? `In ${formatClock(session.startedAt)}${
                            session.idleMs > 0
                              ? `, paused ${formatHm(session.idleMs)}`
                              : ""
                          }`
                        : `Planned ${formatPlannedWindow(row.plannedStartTime, row.plannedEndTime)}`}
                    </span>
                    {session && (
                      <span className="inline-flex items-center gap-0.5 font-semibold text-brand-700 dark:text-brand-300">
                        Report
                        <ChevronRightIcon className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    )}
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}
      </div>

      <WfhSessionDrawer
        sessionId={open?.id ?? null}
        employeeName={open?.name ?? ""}
        onClose={() => setOpen(null)}
      />
    </Card>
  );
};

export default LiveFloor;
