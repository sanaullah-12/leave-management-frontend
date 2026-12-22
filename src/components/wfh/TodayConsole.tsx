import React, { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowPathIcon,
  BuildingOffice2Icon,
  CalendarDaysIcon,
  ExclamationTriangleIcon,
  PauseIcon,
  PlayIcon,
  ShieldCheckIcon,
  StopIcon,
} from "@heroicons/react/24/outline";
import { Shimmer } from "../dashboard/deck/primitives";
import { DECK_EASE } from "../dashboard/deck/motionKit";
import {
  formatClock,
  formatHm,
  formatPlannedWindow,
  formatStopwatch,
  plannedDurationMs,
} from "../workFromHome/sessionFormat";
import {
  displayedActiveMs,
  useActivityPulse,
  useWfhHeartbeat,
  useWfhSessionActions,
  useWfhToday,
} from "../../hooks/useWfhSession";
import type { WfhRequest } from "../../hooks/useWorkFromHome";
import { showErrorToast, showSuccessToast } from "../../utils/toastHelpers";
import { requestDesktopNotices } from "../../services/desktopNotifications";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { useSecondTick } from "../workFromHome/liveTiming";
import DayTrack from "./DayTrack";
import RollingClock from "./RollingClock";
import TaskRail from "./TaskRail";
import { DAY_TONE, rangeLabel } from "./wfhParts";
import { apiErrorMessage } from "../../utils/apiError";

/**
 * Today, for the person reading.
 *
 * The console is the whole working day in one place: the clock the server is
 * counting, the day drawn against the hours that were planned, the tasks, and
 * the one action that makes sense right now. The state decides which action
 * is offered - Start, then Pause or Resume - so there is never a button on
 * screen that would be an error to press. Finish, the one step that cannot be
 * taken back, sits apart from them.
 *
 * The number is a rendering of the server's figure moving, not a timer of its
 * own (see hooks/useWfhSession): the heartbeat keeps the server told while the
 * timer runs, and every reply replaces what is shown.
 */

const greetingFor = (d: Date) => {
  const h = d.getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

const TodayConsole: React.FC<{
  name?: string;
  /** The next approved day ahead, shown when today is not one. */
  nextDay?: WfhRequest | null;
  onPlan?: () => void;
  /** Whether a day that is not a home day is shown at all. */
  showOfficeDay?: boolean;
}> = ({ name, nextDay, onPlan, showOfficeDay = true }) => {
  const reduce = useReducedMotion();
  const isPhone = useMediaQuery("(max-width: 639px)");
  const { data, isLoading } = useWfhToday();
  const actions = useWfhSessionActions();
  const beat = useWfhHeartbeat();

  const session = data?.session ?? null;
  const config = data?.config;
  const working = session?.status === "working";
  const watchesInput = config?.inactivityAutoPause ?? false;

  // Only a running timer needs the heartbeat. A resume must be a deliberate
  // act rather than something a stray pointer movement can cause.
  const pulse = useActivityPulse({
    enabled: working,
    watchInput: watchesInput,
    heartbeatSeconds: config?.heartbeatSeconds ?? 60,
    idleTimeoutMs: config?.idleTimeoutMs ?? 5 * 60 * 1000,
    onBeat: beat,
  });

  const shownMs = displayedActiveMs(session, pulse);
  // The day track's needle moves on a paused day too, which the pulse (only
  // running while the timer does) would not do.
  const now = useSecondTick(
    Boolean(session) && session?.status !== "completed",
  );
  // The seconds this browser has counted past the server's figure belong to
  // the task in hand, so the task times keep adding up to the clock.
  const liveExtraMs = Math.max(0, shownMs - (session?.activeMs ?? 0));

  const plannedStart =
    session?.plannedStartTime || data?.request?.plannedStartTime;
  const plannedEnd = session?.plannedEndTime || data?.request?.plannedEndTime;
  const plannedMs = plannedDurationMs(plannedStart, plannedEnd);
  const progress = useMemo(
    () => (plannedMs ? Math.min(1, shownMs / plannedMs) : null),
    [plannedMs, shownMs],
  );

  const run = async (
    mutation: { mutateAsync: (input?: never) => Promise<unknown> },
    success: string,
  ) => {
    try {
      await mutation.mutateAsync();
      showSuccessToast(success);
    } catch (error: any) {
      showErrorToast(
        apiErrorMessage(error, "Could not update your work session"),
      );
    }
  };

  // Starting the day is the one click certain to be followed by hours away
  // from the page, and a browser only allows the alerts prompt from a gesture
  // like this one. Asked once per device; see services/desktopNotifications.
  const startWork = () => {
    void requestDesktopNotices();
    void run(actions.start, "Work session started");
  };

  const runTask = async (promise: Promise<unknown>, success: string) => {
    try {
      await promise;
      showSuccessToast(success);
    } catch (error: any) {
      showErrorToast(
        apiErrorMessage(error, "Could not update your tasks"),
      );
    }
  };

  const busy =
    actions.start.isPending ||
    actions.pause.isPending ||
    actions.resume.isPending ||
    actions.finish.isPending;
  const taskBusy =
    actions.addTask.isPending ||
    actions.startTask.isPending ||
    actions.completeTask.isPending;

  const today = new Date();
  const dateLine = today.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  if (isLoading) {
    return (
      <section className="deck-card !p-7">
        <Shimmer className="h-6 w-48" />
        <Shimmer className="mt-5 h-16 w-72" />
        <Shimmer className="mt-6 h-6 w-full" />
      </section>
    );
  }

  /* ---------------- An office day ---------------- */
  if (!data?.eligible && !session) {
    if (!showOfficeDay) return null;
    return (
      <section
        className="deck-card wfh-glow relative overflow-hidden !p-6 sm:!p-8"
        style={{ ["--wfh-ink" as string]: "rgb(var(--brand-500))" }}
        aria-label="Work from home today"
      >
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[var(--deck-well)] text-gray-700 dark:text-gray-200">
              <BuildingOffice2Icon className="h-7 w-7" />
            </span>
            <div>
              <p className="deck-overline text-gray-500 dark:text-gray-400">
                {dateLine}
              </p>
              <h1 className="mt-1 text-[26px] font-bold tracking-tight text-gray-900 dark:text-white">
                {greetingFor(today)}
                {name ? `, ${name.split(" ")[0]}` : ""}. Today is an office day.
              </h1>
              <p className="mt-1.5 max-w-xl text-[14px] text-gray-500 dark:text-gray-400">
                {nextDay
                  ? `Your next approved home day is ${rangeLabel(
                      nextDay.startDate,
                      nextDay.endDate,
                    )}. The work timer opens on the day itself.`
                  : "You have no approved home day coming up. Plan one below and the work timer opens once it is approved."}
              </p>
            </div>
          </div>
          {onPlan && (
            <button
              type="button"
              onClick={onPlan}
              className="deck-focus inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-gray-900 px-5 text-[14px] font-semibold text-white transition-transform active:scale-[0.98] dark:bg-white dark:text-gray-900"
            >
              <CalendarDaysIcon className="h-5 w-5" />
              Plan a home day
            </button>
          )}
        </div>
      </section>
    );
  }

  const status = session?.status ?? "not_started";
  const tone = DAY_TONE[status];
  const pausedByInactivity =
    session?.status === "paused" &&
    session.segments.at(-1)?.endedBy === "inactivity";
  const tasks = session?.tasks ?? [];
  const plannedTasks = data?.request?.plannedTasks ?? [];

  const headline =
    status === "working"
      ? "You are on the clock."
      : status === "paused"
        ? "Timer paused."
        : status === "completed"
          ? "That is a wrap for today."
          : "Ready when you are.";

  return (
    <section
      className="deck-card wfh-glow relative overflow-hidden !p-0"
      style={{ ["--wfh-ink" as string]: tone.ink }}
      aria-label="Work from home today"
    >
      <div className="grid lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* ---------------- The clock ---------------- */}
        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="deck-overline text-gray-500 dark:text-gray-400">
              {dateLine} - Working from home
            </p>
            <motion.span
              key={status}
              initial={reduce ? false : { scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 420, damping: 20 }}
              className="inline-flex h-7 items-center gap-2 rounded-full px-3 text-[12px] font-bold"
              style={{ background: tone.soft, color: tone.ink }}
            >
              <span
                className={`h-2 w-2 rounded-full bg-current ${
                  status === "working" ? "wfh-live" : ""
                }`}
              />
              {tone.label}
            </motion.span>
          </div>

          <h1 className="mt-3 text-[22px] font-bold tracking-tight text-gray-900 dark:text-white">
            {headline}
          </h1>

          <div className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-2">
            <RollingClock
              value={formatStopwatch(
                status === "completed" ? (session?.activeMs ?? 0) : shownMs,
              )}
              className="text-[60px] font-bold leading-none tracking-[-0.03em] text-gray-900 sm:text-[76px] dark:text-white"
            />
            <div className="pb-2 text-[13px] text-gray-500 dark:text-gray-400">
              <p>
                <span className="font-semibold text-gray-900 dark:text-white">
                  {progress == null ? "-" : `${Math.round(progress * 100)}%`}
                </span>{" "}
                of {plannedMs ? formatHm(plannedMs) : "the"} planned
              </p>
              <p>{formatPlannedWindow(plannedStart, plannedEnd)}</p>
            </div>
          </div>

          <div className="mt-6">
            <DayTrack
              plannedStart={plannedStart}
              plannedEnd={plannedEnd}
              segments={session?.segments ?? []}
              now={now}
              live={status === "working" || status === "paused"}
              ink={tone.ink}
            />
          </div>

          {session && status !== "not_started" && (
            <div className="mt-4 grid grid-cols-3 gap-2.5">
              {[
                { label: "Started", value: formatClock(session.startedAt) },
                {
                  label: "Paused for",
                  value: session.idleMs ? formatHm(session.idleMs) : "0m",
                },
                {
                  label: status === "completed" ? "Finished" : "Stretches",
                  value:
                    status === "completed"
                      ? formatClock(session.lastWorkedAt || session.finishedAt)
                      : String(session.segmentCount),
                },
              ].map((f) => (
                <div
                  key={f.label}
                  className="rounded-2xl bg-[var(--deck-well)] px-4 py-2.5"
                >
                  <p className="text-[11.5px] font-medium text-gray-500 dark:text-gray-400">
                    {f.label}
                  </p>
                  <p className="text-[15px] font-bold tabular-nums text-gray-900 dark:text-white">
                    {f.value}
                  </p>
                </div>
              ))}
            </div>
          )}

          {pausedByInactivity && (
            <div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-amber-50 px-4 py-3 dark:bg-amber-500/10">
              <ExclamationTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <p className="text-[12.5px] text-amber-900 dark:text-amber-200">
                <span className="font-semibold">
                  Work paused due to inactivity.{" "}
                </span>
                No mouse or keyboard activity was detected for{" "}
                {config?.idleTimeoutMinutes ?? 5} minutes, so the timer stopped
                at {formatClock(session?.lastWorkedAt)}. That time is not
                counted. Resume when you are back.
              </p>
            </div>
          )}
          {session?.status === "paused" && !pausedByInactivity && (
            <p className="mt-4 rounded-2xl bg-[var(--deck-well)] px-4 py-3 text-[12.5px] text-gray-600 dark:text-gray-300">
              Paused at {formatClock(session.lastWorkedAt)}. Time stops counting
              until you resume.
            </p>
          )}
          {session?.finishedBy === "system" && (
            <p className="mt-4 rounded-2xl bg-amber-50 px-4 py-3 text-[12.5px] text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
              This day was closed automatically because the session was left
              open. Only time with recorded activity was counted.
            </p>
          )}

          {/* ---------------- Actions ---------------- */}
          {status !== "completed" && (
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {status === "not_started" ? (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  disabled={busy || !data?.eligible}
                  onClick={startWork}
                  className="deck-focus inline-flex h-12 items-center gap-2.5 rounded-full bg-brand-600 pl-2 pr-6 text-[15px] font-semibold text-white shadow-[0_14px_30px_-14px_rgb(var(--brand-700))] transition-colors hover:bg-brand-700 disabled:opacity-50"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-white/20">
                    {actions.start.isPending ? (
                      <ArrowPathIcon className="h-5 w-5 animate-spin" />
                    ) : (
                      <PlayIcon className="h-5 w-5" />
                    )}
                  </span>
                  Start work
                </motion.button>
              ) : (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  disabled={busy}
                  onClick={() =>
                    status === "working"
                      ? run(actions.pause, "Work session paused")
                      : run(actions.resume, "Work session resumed")
                  }
                  className={`deck-focus inline-flex h-12 items-center gap-2.5 rounded-full pl-2 pr-6 text-[15px] font-semibold text-white transition-colors disabled:opacity-50 ${
                    status === "working"
                      ? "bg-gray-900 hover:bg-gray-800 dark:bg-white dark:text-gray-900"
                      : "bg-brand-600 hover:bg-brand-700"
                  }`}
                >
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-white/20 dark:bg-black/10">
                    {actions.pause.isPending || actions.resume.isPending ? (
                      <ArrowPathIcon className="h-5 w-5 animate-spin" />
                    ) : status === "working" ? (
                      <PauseIcon className="h-5 w-5" />
                    ) : (
                      <PlayIcon className="h-5 w-5" />
                    )}
                  </span>
                  {status === "working" ? "Pause" : "Resume"}
                </motion.button>
              )}
              {status !== "not_started" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => run(actions.finish, "Work session completed")}
                  className="deck-focus inline-flex h-12 items-center gap-2 rounded-full bg-[var(--deck-well)] px-5 text-[14px] font-semibold text-gray-700 transition-colors hover:text-gray-900 disabled:opacity-50 dark:text-gray-200 dark:hover:text-white"
                >
                  {actions.finish.isPending ? (
                    <ArrowPathIcon className="h-4 w-4 animate-spin" />
                  ) : (
                    <StopIcon className="h-4 w-4" />
                  )}
                  Finish the day
                </button>
              )}
              {status === "not_started" && plannedTasks.length > 0 && (
                <p className="text-[13px] text-gray-500 dark:text-gray-400">
                  Opens on{" "}
                  <span className="font-semibold text-gray-800 dark:text-gray-100">
                    {plannedTasks[0]}
                  </span>
                  {plannedTasks.length > 1
                    ? ` and ${plannedTasks.length - 1} more`
                    : ""}
                  .
                </p>
              )}
            </div>
          )}

          {/* What is and is not being watched, said where the question
              occurs. Folded on a phone, open on a desktop. */}
          <details className="mt-6" open={!isPhone}>
            <summary className="flex cursor-pointer list-none items-center gap-2 text-[12px] font-medium text-gray-400 dark:text-gray-500 [&::-webkit-details-marker]:hidden">
              <ShieldCheckIcon className="h-4 w-4 shrink-0" />
              What this page checks while the timer runs
            </summary>
            <p className="mt-1.5 max-w-2xl ps-6 text-[12px] leading-relaxed text-gray-400 dark:text-gray-500">
              {watchesInput
                ? `While the timer runs, this page checks only whether your mouse or keyboard is being used, to pause after ${
                    config?.idleTimeoutMinutes ?? 5
                  } minutes without it. A screen that is on, an open tab or a video playing does not count as activity. No screenshots, keystrokes, mouse positions or content are recorded - only that an interaction happened. All times are recorded by the server.`
                : "This page does not check your mouse or keyboard. While the timer runs it tells the server only that the timer is still running, and the timer stops when you pause or finish it - never on its own. No screenshots, keystrokes, mouse positions or content are recorded. All times are recorded by the server."}
            </p>
          </details>
        </div>

        {/* ---------------- The tasks ---------------- */}
        <motion.div
          initial={reduce ? false : { opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.15, ease: DECK_EASE }}
          className="bg-[color-mix(in_srgb,var(--deck-well)_70%,transparent)] p-6 sm:p-7"
        >
          {status === "not_started" ? (
            <div>
              <p className="deck-overline text-gray-500 dark:text-gray-400">
                Planned for today
              </p>
              {plannedTasks.length ? (
                <ol className="mt-3 space-y-1.5">
                  {plannedTasks.map((t, i) => (
                    <li
                      key={`${t}-${i}`}
                      className="flex items-center gap-3 rounded-xl bg-[var(--deck-card)] px-3 py-2.5 text-[13px] font-medium text-gray-800 dark:text-gray-100"
                    >
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[var(--deck-well)] text-[11px] font-bold text-gray-500">
                        {i + 1}
                      </span>
                      {t}
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-3 text-[13px] text-gray-500 dark:text-gray-400">
                  No tasks were planned. You can add them once the day starts.
                </p>
              )}
            </div>
          ) : (
            <TaskRail
              tasks={tasks}
              liveExtraMs={liveExtraMs}
              readOnly={status === "completed"}
              busy={taskBusy}
              onStart={(taskId) =>
                runTask(actions.startTask.mutateAsync(taskId), "Task started")
              }
              onComplete={(taskId) =>
                runTask(
                  actions.completeTask.mutateAsync(taskId),
                  "Task completed",
                )
              }
              onAdd={(title) =>
                runTask(actions.addTask.mutateAsync(title), "Task added")
              }
            />
          )}
        </motion.div>
      </div>
    </section>
  );
};

export default TodayConsole;
