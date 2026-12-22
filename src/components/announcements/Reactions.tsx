import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { EMOJIS, type Announcement } from "./meta";

/**
 * Every reaction on offer, always in view, each with its count. The viewer's
 * own choice is filled teal. One reaction per person: choosing another moves
 * it, choosing the same one again takes it back (the server's rule).
 */
const Reactions: React.FC<{
  a: Announcement;
  onReact: (emoji: string) => void;
  busy?: boolean;
}> = ({ a, onReact, busy }) => {
  const reduce = useReducedMotion();
  return (
    <div
      role="group"
      aria-label="React to this announcement"
      className="flex flex-wrap gap-2"
    >
      {EMOJIS.map((e) => {
        const n = a.reactionCounts?.[e] || 0;
        const mine = a.myReaction === e;
        return (
          <motion.button
            key={e}
            type="button"
            disabled={busy}
            onClick={() => onReact(e)}
            whileTap={reduce ? undefined : { scale: 0.9 }}
            aria-pressed={mine}
            aria-label={`${mine ? "Remove your" : "React with"} ${e}${n ? `, ${n} so far` : ""}`}
            className={`deck-focus inline-flex h-9 items-center gap-1.5 rounded-full pl-2.5 pr-3 text-[13px] font-semibold tabular-nums ring-1 ring-inset transition-colors disabled:opacity-60 ${
              mine
                ? "bg-brand-600 text-white ring-brand-600 shadow-[0_8px_18px_-10px_rgb(var(--brand-700))]"
                : n
                  ? "bg-[var(--deck-card)] text-gray-700 ring-[var(--deck-line)] hover:bg-[var(--deck-well)] dark:text-gray-200"
                  : "bg-transparent text-gray-400 ring-[var(--deck-line)] hover:bg-[var(--deck-well)] hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300"
            }`}
          >
            <span className="text-[16px] leading-none">{e}</span>
            <span>{n}</span>
          </motion.button>
        );
      })}
    </div>
  );
};

export default Reactions;
