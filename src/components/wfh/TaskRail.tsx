import React, { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowPathIcon,
  CheckIcon,
  PlayIcon,
  PlusIcon,
} from "@heroicons/react/24/outline";
import { formatHm } from "../workFromHome/sessionFormat";
import type { WfhSessionTask } from "../../hooks/useWfhSession";
import { DECK_EASE } from "../dashboard/deck/motionKit";

/**
 * The day's tasks.
 *
 * The task in hand is lifted to the top as its own block with its running
 * time; the rest follow, unfinished before finished. Starting another task
 * moves the timer onto it, and the times always add up to the clock, because
 * the extra seconds this browser has counted are shown against the task in
 * hand only.
 */

interface Props {
  tasks: WfhSessionTask[];
  liveExtraMs?: number;
  readOnly?: boolean;
  busy?: boolean;
  onStart?: (taskId: string) => void;
  onComplete?: (taskId: string) => void;
  onAdd?: (title: string) => void;
}

const TaskRail: React.FC<Props> = ({
  tasks,
  liveExtraMs = 0,
  readOnly = false,
  busy = false,
  onStart,
  onComplete,
  onAdd,
}) => {
  const reduce = useReducedMotion();
  const [draft, setDraft] = useState("");
  const active = tasks.find((t) => t.status === "active") || null;
  const rest = tasks
    .filter((t) => t !== active)
    .sort(
      (a, b) =>
        Number(a.status === "completed") - Number(b.status === "completed"),
    );
  const done = tasks.filter((t) => t.status === "completed").length;

  const submit = () => {
    const text = draft.trim();
    if (!text || busy || !onAdd) return;
    onAdd(text);
    setDraft("");
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-baseline justify-between gap-3">
        <p className="deck-overline text-gray-500 dark:text-gray-400">Tasks</p>
        {tasks.length > 0 && (
          <span className="text-[12px] font-medium text-gray-500 dark:text-gray-400">
            {done} of {tasks.length} done
          </span>
        )}
      </div>
      {tasks.length > 0 && (
        <div className="mt-2 flex gap-1">
          {tasks.map((t) => (
            <motion.span
              key={t._id}
              layout
              className="h-1.5 flex-1 rounded-full"
              style={{
                background:
                  t.status === "completed"
                    ? "rgb(var(--brand-600))"
                    : t.status === "active"
                      ? "rgb(var(--brand-400))"
                      : "var(--deck-line)",
              }}
            />
          ))}
        </div>
      )}

      <AnimatePresence mode="popLayout" initial={false}>
        {active && (
          <motion.div
            key={active._id}
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.35, ease: DECK_EASE }}
            className="mt-4 rounded-2xl bg-brand-600 px-4 py-3.5 text-white shadow-[0_14px_30px_-16px_rgb(var(--brand-700)/0.9)]"
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-white/70">
              In hand
            </p>
            <div className="mt-1 flex items-start justify-between gap-3">
              <p className="min-w-0 text-[15px] font-semibold leading-snug">
                {active.title}
              </p>
              <span className="shrink-0 text-[14px] font-bold tabular-nums">
                {formatHm(active.activeMs + liveExtraMs)}
              </span>
            </div>
            {!readOnly && onComplete && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onComplete(active._id)}
                className="deck-focus mt-3 inline-flex h-8 items-center gap-1.5 rounded-full bg-white/15 px-3 text-[12.5px] font-semibold transition-colors hover:bg-white/25 disabled:opacity-50"
              >
                <CheckIcon className="h-4 w-4" />
                Mark done
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {tasks.length === 0 ? (
        <p className="mt-4 rounded-2xl bg-[var(--deck-well)] px-4 py-5 text-center text-[13px] text-gray-500 dark:text-gray-400">
          {readOnly
            ? "No tasks were recorded for this day."
            : "Add what you are working on and the timer will count against it."}
        </p>
      ) : (
        <ul className="mt-3 space-y-1.5">
          <AnimatePresence initial={false}>
            {rest.map((t) => {
              const isDone = t.status === "completed";
              return (
                <motion.li
                  key={t._id}
                  layout={!reduce}
                  initial={reduce ? false : { opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3, ease: DECK_EASE }}
                  className="group flex items-center gap-3 rounded-xl bg-[var(--deck-well)] px-3 py-2.5"
                >
                  <span
                    className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${
                      isDone
                        ? "bg-brand-600 text-white"
                        : "bg-[var(--deck-card)] text-gray-400"
                    }`}
                  >
                    {isDone ? (
                      <CheckIcon className="h-3.5 w-3.5" />
                    ) : (
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />
                    )}
                  </span>
                  <span
                    className={`min-w-0 flex-1 truncate text-[13px] ${
                      isDone
                        ? "text-gray-400 line-through dark:text-gray-500"
                        : "font-medium text-gray-800 dark:text-gray-100"
                    }`}
                    title={t.title}
                  >
                    {t.title}
                  </span>
                  <span className="shrink-0 text-[12px] tabular-nums text-gray-500 dark:text-gray-400">
                    {t.activeMs ? formatHm(t.activeMs) : ""}
                  </span>
                  {!readOnly && !isDone && onStart && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onStart(t._id)}
                      aria-label={`Start ${t.title}`}
                      className="deck-focus inline-flex h-7 items-center gap-1 rounded-full bg-[var(--deck-card)] px-2.5 text-[12px] font-semibold text-brand-700 transition-colors hover:bg-brand-50 disabled:opacity-50 dark:text-brand-300 dark:hover:bg-white/10"
                    >
                      <PlayIcon className="h-3.5 w-3.5" />
                      Start
                    </button>
                  )}
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}

      {!readOnly && onAdd && (
        <div className="mt-3 flex items-center gap-2">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault();
              submit();
            }}
            maxLength={200}
            placeholder="Add a task and press Enter"
            aria-label="Add a task"
            className="deck-focus h-10 min-w-0 flex-1 rounded-full border-0 bg-[var(--deck-well)] px-4 text-[13px] text-gray-800 placeholder:text-gray-400 focus:ring-2 focus:ring-brand-500/30 dark:text-gray-100"
          />
          <button
            type="button"
            onClick={submit}
            disabled={!draft.trim() || busy}
            aria-label="Add task"
            className="deck-focus grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gray-900 text-white transition-opacity disabled:opacity-30 dark:bg-white dark:text-gray-900"
          >
            {busy ? (
              <ArrowPathIcon className="h-4 w-4 animate-spin" />
            ) : (
              <PlusIcon className="h-4 w-4" />
            )}
          </button>
        </div>
      )}
    </div>
  );
};

export default TaskRail;
