import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { DECK_EASE } from "../../dashboard/deck/motionKit";

/**
 * A numbered chapter heading for the one-page attendance layout. The rule
 * beside it draws across as the section scrolls into view.
 */

const SectionMark = React.forwardRef<
  HTMLDivElement,
  {
    index: string;
    title: string;
    caption?: string;
    action?: React.ReactNode;
  }
>(({ index, title, caption, action }, ref) => {
  const reduce = useReducedMotion();
  return (
    <div ref={ref} className="scroll-mt-24 pt-4">
      <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
        <motion.span
          initial={reduce ? false : { opacity: 0, scale: 0.6, rotate: -12 }}
          whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.5, ease: DECK_EASE }}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gray-900 font-display text-[14px] font-extrabold text-white shadow-[0_10px_22px_-12px_rgb(var(--charcoal-900)/0.8)] dark:bg-white dark:text-gray-900"
        >
          {index}
        </motion.span>
        <motion.div
          initial={reduce ? false : { opacity: 0, x: -12 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ delay: 0.08, duration: 0.5, ease: DECK_EASE }}
          className="min-w-0"
        >
          <h2 className="font-display text-[22px] font-extrabold leading-tight tracking-tight text-gray-900 dark:text-white">
            {title}
          </h2>
          {caption && (
            <p className="mt-0.5 text-[13px] text-gray-500 dark:text-gray-400">
              {caption}
            </p>
          )}
        </motion.div>
        <div className="mb-3 hidden h-px min-w-[40px] flex-1 overflow-hidden sm:block">
          <motion.span
            className="block h-full origin-left bg-gradient-to-r from-[var(--deck-line)] via-[var(--deck-line)] to-transparent"
            initial={reduce ? false : { scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ delay: 0.2, duration: 0.9, ease: DECK_EASE }}
          />
        </div>
        {action && <div className="flex items-center gap-2">{action}</div>}
      </div>
    </div>
  );
});

SectionMark.displayName = "SectionMark";

export default SectionMark;
