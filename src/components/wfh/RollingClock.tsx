import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

/**
 * A stopwatch reading whose digits roll as they change, each on its own, so
 * a ticking second moves one digit and not the whole number.
 */
const RollingClock: React.FC<{ value: string; className?: string }> = ({
  value,
  className = "",
}) => {
  const reduce = useReducedMotion();
  return (
    <span
      className={`inline-flex items-baseline tabular-nums ${className}`}
      aria-label={value}
      role="timer"
    >
      {value.split("").map((ch, i) =>
        /\d/.test(ch) ? (
          <span
            key={i}
            aria-hidden
            className="relative inline-block overflow-hidden"
            style={{ width: "0.62em", height: "1.08em" }}
          >
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span
                key={ch}
                className="absolute inset-x-0 top-0 text-center"
                initial={reduce ? false : { y: "-100%", opacity: 0 }}
                animate={{ y: "0%", opacity: 1 }}
                exit={reduce ? undefined : { y: "100%", opacity: 0 }}
                transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              >
                {ch}
              </motion.span>
            </AnimatePresence>
          </span>
        ) : (
          <span
            key={i}
            aria-hidden
            className="inline-flex flex-col justify-center gap-[0.16em] self-stretch px-[0.1em] opacity-35"
          >
            <span className="h-[0.11em] w-[0.11em] rounded-full bg-current" />
            <span className="h-[0.11em] w-[0.11em] rounded-full bg-current" />
          </span>
        ),
      )}
    </span>
  );
};

export default RollingClock;
