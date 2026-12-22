import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRightIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import type { EmployeeVoice, VoiceCategory } from "../../types/employeeVoice";
import { CATEGORY_LIST } from "../../lib/voiceMeta";
import { CardHead } from "../dashboard/deck/primitives";
import { DECK_EASE } from "../dashboard/deck/motionKit";
import { stageOf } from "./voiceParts";

/** Tile colours of the six topics, as fills for the mix bar. */
const FILL: Record<VoiceCategory, string> = {
  workplace_issue: "rgb(245 158 11)",
  complaint: "rgb(244 63 94)",
  suggestion: "rgb(59 130 246)",
  hr_support: "rgb(139 92 246)",
  appreciation: "rgb(16 185 129)",
  feedback: "rgb(156 163 175)",
};

/**
 * Admin: what people are raising, as one bar split by topic, with each topic
 * a filter for the list. Its open count is the work still to do on it.
 */
export const TopicMix: React.FC<{
  voices: EmployeeVoice[];
  topic: VoiceCategory | null;
  onTopic: (t: VoiceCategory | null) => void;
}> = ({ voices, topic, onTopic }) => {
  const reduce = useReducedMotion();
  const total = voices.length || 1;
  const rows = CATEGORY_LIST.map((c) => {
    const of = voices.filter((v) => v.category === c.key);
    return {
      ...c,
      count: of.length,
      open: of.filter((v) => stageOf(v.status).key !== "done").length,
    };
  }).sort((a, b) => b.count - a.count);

  return (
    <section className="deck-card !h-auto">
      <CardHead
        title="What people raise"
        caption="Pick a topic to see only those voices."
      />
      <div className="mt-5 flex h-3 overflow-hidden rounded-full bg-[var(--deck-well)]">
        {rows
          .filter((r) => r.count)
          .map((r, i) => (
            <motion.span
              key={r.key}
              initial={reduce ? false : { width: 0 }}
              animate={{ width: `${(r.count / total) * 100}%` }}
              transition={{
                duration: 0.8,
                delay: 0.2 + i * 0.06,
                ease: DECK_EASE,
              }}
              style={{ background: FILL[r.key] }}
              className={`h-full ${i ? "border-l-2 border-[color:var(--deck-card)]" : ""} ${
                topic && topic !== r.key ? "opacity-30" : ""
              } transition-opacity`}
            />
          ))}
      </div>
      <ul className="mt-4 space-y-0.5">
        {rows.map((r) => {
          const on = topic === r.key;
          return (
            <li key={r.key}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => onTopic(on ? null : r.key)}
                className={`deck-focus flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors ${
                  on ? "bg-[var(--deck-well)]" : "hover:bg-[var(--deck-well)]"
                }`}
              >
                <span
                  className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${r.tile}`}
                >
                  <r.icon className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-semibold text-gray-900 dark:text-white">
                    {r.label}
                  </span>
                  <span className="block text-[11.5px] text-gray-500 dark:text-gray-400">
                    {r.open
                      ? `${r.open} still open`
                      : r.count
                        ? "All closed"
                        : "None yet"}
                  </span>
                </span>
                <span className="text-[15px] font-bold tabular-nums text-gray-900 dark:text-white">
                  {r.count}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

/** Employee: the six topics as ways in, each opening the form on that topic. */
export const TopicStarter: React.FC<{ onPick: (t: VoiceCategory) => void }> = ({
  onPick,
}) => (
  <section className="deck-card !h-auto">
    <CardHead
      title="Start with a topic"
      caption="Choose what it is about. You can change it in the form."
    />
    <ul className="mt-4 space-y-1">
      {CATEGORY_LIST.map((c) => (
        <li key={c.key}>
          <button
            type="button"
            onClick={() => onPick(c.key)}
            className="deck-focus group flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors hover:bg-[var(--deck-well)]"
          >
            <span
              className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${c.tile}`}
            >
              <c.icon className="h-[18px] w-[18px]" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-semibold text-gray-900 dark:text-white">
                {c.label}
              </span>
              <span className="block truncate text-[11.5px] text-gray-500 dark:text-gray-400">
                {c.description}
              </span>
            </span>
            <ArrowRightIcon className="h-4 w-4 shrink-0 text-gray-300 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600 dark:text-gray-600" />
          </button>
        </li>
      ))}
    </ul>
    <div className="mt-4 flex gap-3 rounded-2xl bg-[var(--deck-well)] p-3.5">
      <EyeSlashIcon className="mt-0.5 h-4 w-4 shrink-0 text-gray-500 dark:text-gray-400" />
      <p className="text-[12px] leading-relaxed text-gray-500 dark:text-gray-400">
        Sending anonymously hides your name from HR. You still see the replies
        here.
      </p>
    </div>
  </section>
);
