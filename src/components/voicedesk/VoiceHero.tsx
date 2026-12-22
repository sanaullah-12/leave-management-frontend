import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { PlusIcon } from "@heroicons/react/24/outline";
import type { EmployeeVoice } from "../../types/employeeVoice";
import { CountUp, DECK_EASE } from "../dashboard/deck/motionKit";
import {
  STAGES,
  dailyCounts,
  stageOf,
  waitedText,
  type StageKey,
} from "./voiceParts";

/**
 * The top of the page: what needs doing, said in one sentence, a waveform of
 * the last two weeks of submissions, and the four stages of a conversation
 * as one track that also filters the list below.
 */

const VoiceWave: React.FC<{ voices: EmployeeVoice[] }> = ({ voices }) => {
  const reduce = useReducedMotion();
  const days = dailyCounts(voices, 14);
  const max = Math.max(1, ...days.map((d) => d.count));
  const total = days.reduce((n, d) => n + d.count, 0);
  return (
    <div className="flex flex-col items-end">
      <div className="flex h-[76px] items-center gap-[5px]" aria-hidden>
        {days.map((d, i) => {
          // An empty day still shows as a short tick, so the wave never breaks.
          const h = 6 + (d.count / max) * 64;
          const today = i === days.length - 1;
          return (
            <motion.span
              key={i}
              initial={reduce ? false : { height: 4, opacity: 0 }}
              animate={{ height: h, opacity: 1 }}
              transition={{
                duration: 0.7,
                delay: 0.2 + i * 0.04,
                ease: DECK_EASE,
              }}
              title={`${d.day.toLocaleDateString(undefined, { month: "short", day: "numeric" })}: ${d.count}`}
              className={`w-[7px] rounded-full ${
                today
                  ? "bg-brand-600 dark:bg-brand-300"
                  : d.count
                    ? "bg-brand-500/55 dark:bg-brand-300/45"
                    : "bg-gray-300/70 dark:bg-white/10"
              }`}
            />
          );
        })}
      </div>
      <p className="mt-2 text-[12px] text-gray-500 dark:text-gray-400">
        <span className="font-semibold text-gray-800 dark:text-gray-100">
          {total}
        </span>{" "}
        raised in the last 14 days
      </p>
    </div>
  );
};

const VoiceHero: React.FC<{
  voices: EmployeeVoice[];
  isAdmin: boolean;
  stage: StageKey | "all";
  onStage: (s: StageKey | "all") => void;
  onShare: () => void;
}> = ({ voices, isAdmin, stage, onStage, onShare }) => {
  const reduce = useReducedMotion();
  const count = (k: StageKey) =>
    voices.filter((v) => stageOf(v.status).key === k).length;
  const fresh = voices.filter((v) => v.status === "pending");
  const oldest = fresh.reduce<EmployeeVoice | null>(
    (o, v) => (!o || Date.parse(v.createdAt) < Date.parse(o.createdAt) ? v : o),
    null,
  );
  const urgent = voices.filter(
    (v) => v.priority === "urgent" && stageOf(v.status).key !== "done",
  ).length;
  const waiting = count("waiting");

  let headline: string;
  let sub: string;
  if (isAdmin) {
    headline = fresh.length
      ? `${fresh.length} ${fresh.length === 1 ? "voice is" : "voices are"} waiting for a first reply`
      : "Every voice has had a reply";
    sub = oldest
      ? `The oldest has waited ${waitedText(oldest.createdAt)}.${urgent ? ` ${urgent} marked urgent.` : ""}`
      : "Replying moves a new voice into review automatically.";
  } else {
    headline = waiting
      ? `HR is waiting on your reply to ${waiting === 1 ? "one voice" : `${waiting} voices`}`
      : "Say it here. HR reads every word.";
    sub = waiting
      ? "Open it below to answer, so they can carry on."
      : "Raise an issue, share an idea or thank a colleague. You can stay anonymous.";
  }

  const total = voices.length || 1;

  return (
    <section className="deck-card !h-auto overflow-hidden">
      <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0 max-w-[620px]">
          <p className="deck-overline text-brand-700 dark:text-brand-300">
            Employee Voice
          </p>
          <h1 className="mt-2 text-[26px] font-bold leading-tight tracking-[-0.02em] text-gray-900 sm:text-[30px] dark:text-white">
            {headline}
          </h1>
          <p className="mt-2 text-[14px] text-gray-500 dark:text-gray-400">
            {sub}
          </p>
          <button
            type="button"
            onClick={onShare}
            className="deck-focus mt-5 inline-flex h-10 items-center gap-2 rounded-full bg-brand-600 px-5 text-[13.5px] font-semibold text-white shadow-sm shadow-brand-600/25 transition-colors hover:bg-brand-700"
          >
            <PlusIcon className="h-4 w-4" />
            Share your voice
          </button>
        </div>
        <div className="hidden sm:block">
          <VoiceWave voices={voices} />
        </div>
      </div>

      {/* The stage track. Its bar is the share of all voices at each stage;
          each stage is also the filter for the list. */}
      <div className="mt-7">
        <div className="flex h-2 overflow-hidden rounded-full bg-[var(--deck-well)]">
          {STAGES.map((s, i) => (
            <motion.span
              key={s.key}
              initial={reduce ? false : { width: 0 }}
              animate={{ width: `${(count(s.key) / total) * 100}%` }}
              transition={{
                duration: 0.9,
                delay: 0.25 + i * 0.08,
                ease: DECK_EASE,
              }}
              style={{ background: s.fill }}
              className={`h-full ${i ? "border-l-2 border-[color:var(--deck-card)]" : ""}`}
            />
          ))}
        </div>

        <div
          role="tablist"
          aria-label="Filter by stage"
          className="-mx-1 mt-3 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-5 sm:overflow-visible sm:px-0 sm:pb-0"
        >
          {[{ key: "all" as const }, ...STAGES].map((s) => {
            const on = stage === s.key;
            const meta =
              s.key === "all" ? null : STAGES.find((x) => x.key === s.key)!;
            const n = meta ? count(meta.key) : voices.length;
            return (
              <button
                key={s.key}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => onStage(s.key)}
                className={`deck-focus relative min-w-[112px] shrink-0 rounded-2xl px-3.5 py-2.5 text-left transition-colors sm:min-w-0 ${
                  on ? "" : "hover:bg-[var(--deck-well)]"
                }`}
              >
                {on && (
                  <motion.span
                    layoutId="vd-stage"
                    className="absolute inset-0 rounded-2xl bg-[var(--deck-well)] ring-1 ring-[var(--deck-line)]"
                    transition={
                      reduce
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 420, damping: 36 }
                    }
                  />
                )}
                <span className="relative flex items-center gap-1.5 text-[12px] font-medium text-gray-500 dark:text-gray-400">
                  {meta ? (
                    <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
                  ) : (
                    <span className="h-2 w-2 rounded-full bg-gray-400" />
                  )}
                  <span className="truncate whitespace-nowrap">
                    {meta
                      ? isAdmin
                        ? meta.label
                        : meta.employeeLabel
                      : "Everything"}
                  </span>
                </span>
                <span className="relative mt-0.5 block text-[22px] font-bold tabular-nums text-gray-900 dark:text-white">
                  <CountUp value={n} duration={1.2} delay={0.2} />
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default VoiceHero;
