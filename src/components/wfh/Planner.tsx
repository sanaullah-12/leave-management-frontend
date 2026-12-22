import React, { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowPathIcon,
  ExclamationTriangleIcon,
  PaperAirplaneIcon,
  PlusIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import DatePicker from "../ui/DatePicker";
import Select from "../ui/Select";
import { Card, CardHead, Face } from "../dashboard/deck/primitives";
import { DECK_EASE } from "../dashboard/deck/motionKit";
import { formatPlannedTime } from "../workFromHome/sessionFormat";
import type { WfhPolicy } from "../../hooks/useWorkFromHome";
import { hhmmMinutes, localIso } from "./wfhParts";

/**
 * Asking for a home day.
 *
 * The form is on the left and, beside it, the request as the approver will
 * see it, filling in as it is typed: a ticket rather than a summary line, so
 * what is being sent is never in doubt. The rules are the server's - the
 * earliest date comes from the policy, not from this file - and days already
 * past are flagged, since approving one rewrites an absence.
 */

export interface PlannerInput {
  startDate: string;
  endDate?: string;
  reason: string;
  note?: string;
  plannedStartTime?: string;
  plannedEndTime?: string;
  plannedTasks?: string[];
}

const TIME_OPTIONS = Array.from({ length: 48 }, (_, index) => {
  const value = `${String(Math.floor(index / 2)).padStart(2, "0")}:${
    index % 2 ? "30" : "00"
  }`;
  return { value, label: formatPlannedTime(value) };
});

const readable = (iso: string, opts: Intl.DateTimeFormatOptions) =>
  iso ? new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, opts) : "";

/**
 * The next `count` working days after today, as ISO dates, leaving out days
 * an existing request already covers. Looks at most six weeks ahead.
 */
const nextWorkingDays = (count: number, taken?: Set<string>) => {
  const out: string[] = [];
  const d = new Date();
  for (let i = 0; i < 42 && out.length < count; i++) {
    d.setDate(d.getDate() + 1);
    const iso = localIso(d);
    if (d.getDay() !== 0 && d.getDay() !== 6 && !taken?.has(iso)) out.push(iso);
  }
  return out;
};

/** A day from 6 AM to 10 PM with the chosen hours lit. */
const HoursStrip: React.FC<{ start: string; end: string }> = ({
  start,
  end,
}) => {
  const lo = 6 * 60;
  const hi = 22 * 60;
  const s = hhmmMinutes(start);
  const e = hhmmMinutes(end);
  const pct = (m: number) =>
    Math.max(0, Math.min(100, ((m - lo) / (hi - lo)) * 100));
  const valid = s != null && e != null && e > s;
  return (
    <div>
      <div className="relative h-3 rounded-full bg-[var(--deck-well)]">
        {valid && (
          <motion.span
            className="absolute inset-y-0 rounded-full bg-brand-500"
            animate={{ left: `${pct(s!)}%`, width: `${pct(e!) - pct(s!)}%` }}
            transition={{ type: "spring", stiffness: 260, damping: 30 }}
          />
        )}
      </div>
      <div className="mt-1.5 flex justify-between text-[10.5px] font-medium text-gray-400">
        {["6a", "10a", "2p", "6p", "10p"].map((t) => (
          <span key={t}>{t}</span>
        ))}
      </div>
    </div>
  );
};

const Planner: React.FC<{
  onSubmit: (data: PlannerInput) => Promise<void> | void;
  submitting?: boolean;
  policy?: WfhPolicy;
  /** Days already covered by the employee's pending or approved requests. */
  taken?: Set<string>;
  name?: string;
  avatar?: string | null;
}> = ({
  onSubmit,
  submitting = false,
  policy,
  taken,
  name = "You",
  avatar,
}) => {
  const reduce = useReducedMotion();
  const [isRange, setIsRange] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [plannedStart, setPlannedStart] = useState("09:00");
  const [plannedEnd, setPlannedEnd] = useState("17:00");
  const [tasks, setTasks] = useState<string[]>([]);
  const [taskDraft, setTaskDraft] = useState("");
  const [error, setError] = useState("");

  const earliest = policy?.earliestStartDate || localIso();
  const today = policy?.today || localIso();
  const isBackdated = !!startDate && startDate < today;
  const quick = useMemo(() => nextWorkingDays(3, taken), [taken]);

  const days =
    startDate && (!isRange || !endDate)
      ? 1
      : startDate && endDate
        ? Math.max(
            1,
            Math.round(
              (new Date(endDate).getTime() - new Date(startDate).getTime()) /
                86400000,
            ) + 1,
          )
        : 0;

  const addTask = () => {
    const text = taskDraft.trim();
    if (!text) return;
    if (tasks.length >= 20 || tasks.includes(text)) return setTaskDraft("");
    setTasks((current) => [...current, text]);
    setTaskDraft("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!startDate)
      return setError("Choose the day you want to work from home.");
    if (isRange && endDate && endDate < startDate)
      return setError("The end date must be on or after the start date.");
    if (!reason.trim()) return setError("Add a reason for the request.");
    const allTasks = [...tasks, taskDraft.trim()].filter(Boolean);
    if (!allTasks.length)
      return setError("List at least one task you will work on.");
    if (plannedStart && plannedEnd && plannedEnd <= plannedStart)
      return setError(
        "The planned end time must be later than the planned start time.",
      );

    try {
      await onSubmit({
        startDate,
        endDate: isRange && endDate ? endDate : startDate,
        reason: reason.trim(),
        note: note.trim() || undefined,
        plannedStartTime: plannedStart || undefined,
        plannedEndTime: plannedEnd || undefined,
        plannedTasks: allTasks,
      });
    } catch {
      // The page has already said why; what was typed stays for a retry.
      return;
    }

    setStartDate("");
    setEndDate("");
    setReason("");
    setNote("");
    setPlannedStart("09:00");
    setPlannedEnd("17:00");
    setTasks([]);
    setTaskDraft("");
    setIsRange(false);
  };

  const label =
    "mb-1.5 block text-[12px] font-semibold text-gray-600 dark:text-gray-300";
  const field =
    "deck-focus w-full rounded-2xl border-0 bg-[var(--deck-well)] px-4 text-[13.5px] text-gray-800 placeholder:text-gray-400 focus:ring-2 focus:ring-brand-500/30 dark:text-gray-100";

  const shownTasks = [...tasks, taskDraft.trim()].filter(Boolean);

  return (
    <Card as="section" className="!h-auto !p-[26px]" label="Plan a home day">
      <CardHead
        title="Plan a home day"
        caption="Approved days count as working days and do not use your leave balance"
      />

      <form
        onSubmit={handleSubmit}
        className="mt-6 grid gap-7 xl:grid-cols-[minmax(0,1fr)_340px]"
      >
        <div className="space-y-5">
          {/* -- When ---------------------------------------------- */}
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className={label + " !mb-0"}>Which day</span>
              <div className="flex rounded-full bg-[var(--deck-well)] p-1">
                {[
                  { v: false, l: "One day" },
                  { v: true, l: "A few days" },
                ].map((o) => (
                  <button
                    key={o.l}
                    type="button"
                    onClick={() => {
                      setIsRange(o.v);
                      setEndDate("");
                    }}
                    className={`relative h-7 rounded-full px-3 text-[12px] font-semibold ${
                      isRange === o.v
                        ? "text-gray-900 dark:text-white"
                        : "text-gray-500 dark:text-gray-400"
                    }`}
                  >
                    {isRange === o.v && (
                      <motion.span
                        layoutId="wfh-range-mode"
                        className="absolute inset-0 rounded-full bg-[var(--deck-card)] shadow-sm"
                        transition={{
                          type: "spring",
                          stiffness: 480,
                          damping: 36,
                        }}
                      />
                    )}
                    <span className="relative">{o.l}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="mb-3 flex flex-wrap gap-1.5">
              {quick.map((iso, i) => {
                const on = startDate === iso && (!isRange || !endDate);
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => {
                      setStartDate(iso);
                      if (endDate && iso > endDate) setEndDate("");
                    }}
                    className={`deck-focus h-8 rounded-full px-3.5 text-[12.5px] font-semibold transition-colors ${
                      on
                        ? "bg-brand-600 text-white"
                        : "bg-[var(--deck-well)] text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
                    }`}
                  >
                    {i === 0
                      ? "Next free day"
                      : readable(iso, { weekday: "long" })}
                    <span className={on ? "text-white/75" : "text-gray-400"}>
                      {" "}
                      {readable(iso, { day: "numeric", month: "short" })}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <DatePicker
                value={startDate}
                min={earliest}
                onChange={(next) => {
                  setStartDate(next);
                  if (endDate && next > endDate) setEndDate("");
                }}
                placeholder={isRange ? "From" : "Or pick a date"}
              />
              {isRange && (
                <DatePicker
                  value={endDate}
                  min={startDate || earliest}
                  onChange={setEndDate}
                  placeholder="To"
                />
              )}
            </div>
            <AnimatePresence>
              {isBackdated && (
                <motion.p
                  initial={reduce ? false : { opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-3 flex items-start gap-2 overflow-hidden rounded-2xl bg-amber-50 px-3.5 py-2.5 text-[12.5px] text-amber-800 dark:bg-amber-500/10 dark:text-amber-300"
                >
                  <ExclamationTriangleIcon className="mt-0.5 h-4 w-4 shrink-0" />
                  These days have already passed, so this is a correction to the
                  record rather than a request for permission. Approving it
                  changes those days from absent to work from home.
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          {/* -- Hours --------------------------------------------- */}
          <div>
            <span className={label}>Working hours</span>
            <div className="flex items-center gap-2">
              <Select
                value={plannedStart}
                onChange={setPlannedStart}
                options={TIME_OPTIONS}
                placeholder="Start"
                className="flex-1"
              />
              <span className="shrink-0 text-xs text-gray-400">to</span>
              <Select
                value={plannedEnd}
                onChange={setPlannedEnd}
                options={TIME_OPTIONS}
                placeholder="End"
                className="flex-1"
              />
            </div>
            <div className="mt-3">
              <HoursStrip start={plannedStart} end={plannedEnd} />
            </div>
          </div>

          {/* -- Why and what -------------------------------------- */}
          <div>
            <label htmlFor="wfh-reason" className={label}>
              Reason
            </label>
            <input
              id="wfh-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              maxLength={500}
              placeholder="Why do you need to work from home?"
              className={`${field} h-11`}
            />
          </div>

          <div>
            <label htmlFor="wfh-task" className={label}>
              Tasks you will work on
            </label>
            <div className="flex items-center gap-2">
              <input
                id="wfh-task"
                value={taskDraft}
                onChange={(e) => setTaskDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  e.preventDefault();
                  addTask();
                }}
                maxLength={200}
                placeholder="e.g. Build the payroll APIs, then press Enter"
                className={`${field} h-11 min-w-0 flex-1`}
              />
              <button
                type="button"
                onClick={addTask}
                disabled={!taskDraft.trim() || tasks.length >= 20}
                aria-label="Add task"
                className="deck-focus grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gray-900 text-white transition-opacity disabled:opacity-30 dark:bg-white dark:text-gray-900"
              >
                <PlusIcon className="h-4 w-4" />
              </button>
            </div>
            {tasks.length > 0 && (
              <ul className="mt-2.5 flex flex-wrap gap-1.5">
                <AnimatePresence initial={false}>
                  {tasks.map((t, i) => (
                    <motion.li
                      key={t}
                      layout={!reduce}
                      initial={reduce ? false : { opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-brand-50 py-1 pl-3 pr-1 text-[12.5px] font-medium text-brand-800 dark:bg-brand-400/15 dark:text-brand-100"
                    >
                      <span className="truncate">{t}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setTasks((cur) => cur.filter((_, k) => k !== i))
                        }
                        aria-label={`Remove ${t}`}
                        className="grid h-5 w-5 place-items-center rounded-full hover:bg-brand-600/15"
                      >
                        <XMarkIcon className="h-3.5 w-3.5" />
                      </button>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            )}
          </div>

          <div>
            <label htmlFor="wfh-note" className={label}>
              Note <span className="font-normal text-gray-400">(optional)</span>
            </label>
            <textarea
              id="wfh-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={1000}
              rows={2}
              placeholder="Anything your approver should know"
              className={`${field} resize-y py-3`}
            />
          </div>
        </div>

        {/* -- The ticket ------------------------------------------ */}
        <div className="xl:sticky xl:top-24 xl:self-start">
          <div className="overflow-hidden rounded-[24px] bg-[var(--deck-well)]">
            <div className="bg-gray-900 px-5 py-4 text-white dark:bg-white/10">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/60">
                Your request
              </p>
              <div className="mt-2 flex items-center gap-2.5">
                <Face name={name} src={avatar} size={30} />
                <span className="text-[14px] font-semibold">{name}</span>
              </div>
            </div>
            <div className="space-y-4 px-5 py-5">
              <div>
                <p className="text-[11.5px] font-medium text-gray-500 dark:text-gray-400">
                  {days > 1 ? `${days} days` : "Day"}
                </p>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.p
                    key={`${startDate}-${endDate}`}
                    initial={reduce ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.25, ease: DECK_EASE }}
                    className="text-[18px] font-bold tracking-tight text-gray-900 dark:text-white"
                  >
                    {startDate
                      ? `${readable(startDate, { weekday: "short", day: "numeric", month: "short" })}${
                          isRange && endDate && endDate !== startDate
                            ? ` - ${readable(endDate, { weekday: "short", day: "numeric", month: "short" })}`
                            : ""
                        }`
                      : "Pick a day"}
                  </motion.p>
                </AnimatePresence>
              </div>
              <div>
                <p className="text-[11.5px] font-medium text-gray-500 dark:text-gray-400">
                  Hours
                </p>
                <p className="text-[14px] font-semibold text-gray-900 dark:text-white">
                  {formatPlannedTime(plannedStart)} -{" "}
                  {formatPlannedTime(plannedEnd)}
                </p>
              </div>
              <div>
                <p className="text-[11.5px] font-medium text-gray-500 dark:text-gray-400">
                  Reason
                </p>
                <p
                  className={`text-[13.5px] ${
                    reason.trim()
                      ? "text-gray-800 dark:text-gray-100"
                      : "text-gray-400"
                  }`}
                >
                  {reason.trim() || "Not given yet"}
                </p>
              </div>
              <div>
                <p className="text-[11.5px] font-medium text-gray-500 dark:text-gray-400">
                  Plan
                </p>
                {shownTasks.length ? (
                  <ol className="mt-1 space-y-1">
                    {shownTasks.map((t, i) => (
                      <li
                        key={`${t}-${i}`}
                        className="flex gap-2 text-[13px] text-gray-800 dark:text-gray-100"
                      >
                        <span className="w-4 shrink-0 text-right font-semibold text-gray-400">
                          {i + 1}
                        </span>
                        <span className="min-w-0 truncate">{t}</span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-[13.5px] text-gray-400">No tasks yet</p>
                )}
              </div>
              <p className="text-[11.5px] text-gray-500 dark:text-gray-400">
                Your work timer opens on the first task. Tasks can change while
                you work.
              </p>

              <AnimatePresence>
                {error && (
                  <motion.p
                    initial={reduce ? false : { opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="rounded-2xl bg-rose-50 px-3.5 py-2.5 text-[12.5px] font-medium text-rose-700 dark:bg-rose-500/10 dark:text-rose-300"
                  >
                    {error}
                  </motion.p>
                )}
              </AnimatePresence>

              <motion.button
                type="submit"
                whileTap={{ scale: 0.98 }}
                disabled={submitting}
                className="deck-focus flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-600 text-[14.5px] font-semibold text-white shadow-[0_14px_30px_-14px_rgb(var(--brand-700))] transition-colors hover:bg-brand-700 disabled:opacity-60"
              >
                {submitting ? (
                  <ArrowPathIcon className="h-5 w-5 animate-spin" />
                ) : (
                  <PaperAirplaneIcon className="h-5 w-5" />
                )}
                {submitting ? "Sending" : "Send request"}
              </motion.button>
            </div>
          </div>
        </div>
      </form>
    </Card>
  );
};

export default Planner;
