import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { CheckIcon } from "@heroicons/react/24/outline";
import { typeInk } from "../leaves/studio/studioParts";
import { DECK_EASE } from "../dashboard/deck/motionKit";
import { TYPES, soft } from "./applyParts";
import type { Bal } from "../activity/activityParts";

/**
 * The leave types as a grid of tiles. An allowance type shows what is left
 * as a thin gauge, so the choice is made knowing the cost. The chosen tile
 * is marked by one ring that glides between tiles.
 */

interface Props {
  value: string;
  onChange: (key: string) => void;
  balance: (key: string) => Bal | undefined;
}

const TypePicker: React.FC<Props> = ({ value, onChange, balance }) => {
  const reduce = useReducedMotion();
  return (
    <div
      role="radiogroup"
      aria-label="Leave type"
      className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3"
    >
      {TYPES.map((t, i) => {
        const ink = typeInk(t.key);
        const on = value === t.key;
        const b = t.core ? balance(t.key) : undefined;
        const pct = b && b.total ? Math.max(0, b.remaining / b.total) : 0;
        const Icon = t.icon;
        return (
          <motion.button
            key={t.key}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(t.key)}
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 * i, duration: 0.45, ease: DECK_EASE }}
            whileHover={reduce ? undefined : { y: -3 }}
            whileTap={{ scale: 0.97 }}
            className="deck-focus group relative min-w-0 overflow-hidden rounded-[22px] p-3.5 text-left transition-colors sm:p-4"
            style={{
              background: on ? soft(ink, 10) : "var(--deck-well)",
            }}
          >
            {on && (
              <motion.span
                layoutId="apply-type-ring"
                className="pointer-events-none absolute inset-0 rounded-[22px]"
                style={{ boxShadow: `inset 0 0 0 2px ${ink}` }}
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
            <span
              aria-hidden
              className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100"
              style={{ background: soft(ink, 35) }}
            />

            <div className="relative flex items-start justify-between gap-2">
              <motion.span
                animate={
                  on && !reduce
                    ? { rotate: [0, -12, 10, 0], scale: [1, 1.15, 1] }
                    : {}
                }
                transition={{ duration: 0.5 }}
                className="grid h-10 w-10 place-items-center rounded-2xl"
                style={{
                  background: on ? ink : soft(ink, 14),
                  color: on ? "#fff" : ink,
                }}
              >
                <Icon className="h-5 w-5" />
              </motion.span>
              <span
                className="grid h-5 w-5 place-items-center rounded-full transition-all"
                style={{
                  background: on ? ink : "transparent",
                  boxShadow: on
                    ? undefined
                    : "inset 0 0 0 1.5px rgb(var(--gray-300))",
                }}
              >
                {on && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 500, damping: 20 }}
                  >
                    <CheckIcon className="h-3 w-3 text-white" strokeWidth={3} />
                  </motion.span>
                )}
              </span>
            </div>

            <p className="relative mt-3 font-display text-[15px] font-bold text-gray-900 dark:text-white">
              {t.label}
            </p>
            <p className="relative mt-0.5 line-clamp-2 min-h-[2.5em] text-[12px] leading-snug text-gray-500 dark:text-gray-400">
              {t.hint}
            </p>

            <div className="relative mt-3 h-[26px]">
              {b ? (
                <>
                  <div className="flex items-baseline justify-between text-[11.5px]">
                    <span className="font-semibold text-gray-700 dark:text-gray-200">
                      {b.remaining} left
                    </span>
                    <span className="text-gray-400">of {b.total}</span>
                  </div>
                  <div
                    className="mt-1 h-1.5 overflow-hidden rounded-full"
                    style={{ background: soft(ink, 16) }}
                  >
                    <motion.div
                      className="h-full rounded-full"
                      style={{ background: ink }}
                      initial={reduce ? false : { width: 0 }}
                      animate={{ width: `${pct * 100}%` }}
                      transition={{
                        delay: 0.3 + i * 0.06,
                        duration: 0.9,
                        ease: DECK_EASE,
                      }}
                    />
                  </div>
                </>
              ) : (
                <span className="text-[11.5px] font-medium text-gray-400">
                  Outside the yearly allowance
                </span>
              )}
            </div>
          </motion.button>
        );
      })}
    </div>
  );
};

export default TypePicker;
