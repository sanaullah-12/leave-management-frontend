import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRightIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  PaperAirplaneIcon,
} from "@heroicons/react/24/outline";
import { typeInk } from "../leaves/studio/studioParts";
import { DECK_EASE } from "../dashboard/deck/motionKit";
import type { Bal } from "../activity/activityParts";
import { longDay, soft, typeInfo } from "./applyParts";

/**
 * The request as it will be sent, drawn as a pass that fills in while the
 * form is completed: type, the two dates, the day count, what the allowance
 * looks like afterwards, and anything worth knowing before sending. The send
 * button lives here, and the plane flies off when it is pressed.
 */

export interface Notice {
  tone: "warn" | "info";
  text: string;
}

interface Props {
  type: string;
  start: Date | null;
  end: Date | null;
  days: number;
  bal?: Bal;
  notices: Notice[];
  ready: boolean;
  missing: string[];
  sending: boolean;
  flying: boolean;
  onSubmit: () => void;
}

const Slot: React.FC<{ label: string; value?: string; align?: "right" }> = ({
  label,
  value,
  align,
}) => (
  <div className={`min-w-0 ${align === "right" ? "text-right" : ""}`}>
    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-gray-400">
      {label}
    </p>
    <div className="relative mt-1 h-6 overflow-hidden">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.p
          key={value || "empty"}
          initial={{ y: 18, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -18, opacity: 0 }}
          transition={{ duration: 0.3, ease: DECK_EASE }}
          className={`truncate font-display text-[15.5px] font-bold ${
            value
              ? "text-gray-900 dark:text-white"
              : "text-gray-300 dark:text-gray-600"
          }`}
        >
          {value || "Pick a day"}
        </motion.p>
      </AnimatePresence>
    </div>
  </div>
);

const LeavePass: React.FC<Props> = ({
  type,
  start,
  end,
  days,
  bal,
  notices,
  ready,
  missing,
  sending,
  flying,
  onSubmit,
}) => {
  const reduce = useReducedMotion();
  const info = typeInfo(type);
  const ink = info ? typeInk(type) : "rgb(var(--brand-600))";
  const Icon = info?.icon;
  const after = bal ? bal.remaining - days : undefined;
  const pctBefore =
    bal && bal.total ? Math.max(0, bal.remaining / bal.total) : 0;
  const pctAfter =
    bal && bal.total && after !== undefined
      ? Math.max(0, after / bal.total)
      : 0;

  return (
    <motion.section
      initial={reduce ? false : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: DECK_EASE }}
      className="relative overflow-hidden rounded-[30px] border border-[var(--deck-edge)] bg-[var(--deck-card)] shadow-[var(--deck-shadow)]"
      aria-label="Your request"
    >
      {/* Header band in the type's colour. */}
      <motion.div
        className="relative overflow-hidden px-6 pb-6 pt-5 text-white"
        animate={{ backgroundColor: ink }}
        transition={{ duration: 0.5 }}
        style={{ backgroundColor: ink }}
      >
        <span
          aria-hidden
          className="pointer-events-none absolute -right-10 -top-12 h-44 w-44 rounded-full bg-white/15 blur-2xl"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)",
            backgroundSize: "14px 14px",
          }}
        />
        <div className="relative flex items-center justify-between">
          <p className="text-[12px] font-semibold text-white/80">
            Leave request
          </p>
          <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur">
            Draft
          </span>
        </div>
        <div className="relative mt-4 flex items-center gap-3">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={type || "none"}
              initial={{ scale: 0.4, rotate: -30, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              exit={{ scale: 0.4, opacity: 0 }}
              transition={{ type: "spring", stiffness: 380, damping: 20 }}
              className="grid h-12 w-12 place-items-center rounded-2xl bg-white/20 backdrop-blur"
            >
              {Icon ? (
                <Icon className="h-6 w-6" />
              ) : (
                <PaperAirplaneIcon className="h-6 w-6" />
              )}
            </motion.span>
          </AnimatePresence>
          <div className="min-w-0">
            <p className="truncate font-display text-[22px] font-extrabold leading-tight">
              {info ? `${info.label} leave` : "Choose a type"}
            </p>
            <p className="truncate text-[12.5px] text-white/80">
              {info ? info.hint : "Your request takes shape here"}
            </p>
          </div>
        </div>
      </motion.div>

      {/* Tear line between the band and the stub. */}
      <div
        aria-hidden
        className="mx-6 border-t-2 border-dashed border-[var(--deck-line)]"
      />

      <div className="space-y-5 px-6 pb-6 pt-5">
        <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-3">
          <Slot label="From" value={start ? longDay(start) : undefined} />
          <ArrowRightIcon className="mb-1 h-4 w-4 text-gray-300" />
          <Slot
            label="To"
            value={end ? longDay(end) : undefined}
            align="right"
          />
        </div>

        <div className="flex items-end justify-between gap-4 rounded-2xl bg-[var(--deck-well)] p-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-gray-400">
              Duration
            </p>
            <div className="mt-1 flex items-baseline gap-1.5">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={days}
                  initial={{ y: 20, opacity: 0, scale: 0.8 }}
                  animate={{ y: 0, opacity: 1, scale: 1 }}
                  exit={{ y: -20, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 420, damping: 24 }}
                  className="font-display text-[40px] font-extrabold leading-none tabular-nums"
                  style={{ color: days ? ink : "rgb(var(--gray-300))" }}
                >
                  {days}
                </motion.span>
              </AnimatePresence>
              <span className="text-[13px] font-semibold text-gray-500 dark:text-gray-400">
                {days === 1 ? "day" : "days"}
              </span>
            </div>
          </div>
          {bal && (
            <div className="min-w-0 flex-1 max-w-[170px]">
              <div className="flex items-baseline justify-between text-[11.5px]">
                <span className="text-gray-500 dark:text-gray-400">
                  Left after
                </span>
                <span
                  className="font-bold tabular-nums"
                  style={{
                    color:
                      after !== undefined && after < 0
                        ? "rgb(var(--danger-500))"
                        : "inherit",
                  }}
                >
                  {after ?? bal.remaining} / {bal.total}
                </span>
              </div>
              <div
                className="relative mt-1.5 h-2.5 overflow-hidden rounded-full"
                style={{ background: soft(ink, 14) }}
              >
                <motion.span
                  className="absolute inset-y-0 left-0 rounded-full"
                  style={{
                    background: `repeating-linear-gradient(135deg, ${soft(ink, 55)} 0 3px, ${soft(ink, 25)} 3px 6px)`,
                  }}
                  animate={{ width: `${pctBefore * 100}%` }}
                  transition={{ duration: 0.6, ease: DECK_EASE }}
                />
                <motion.span
                  className="absolute inset-y-0 left-0 rounded-full"
                  style={{ background: ink }}
                  animate={{ width: `${pctAfter * 100}%` }}
                  transition={{ duration: 0.6, ease: DECK_EASE }}
                />
              </div>
              <p className="mt-1 text-[11px] text-gray-400">
                Striped part is what this uses
              </p>
            </div>
          )}
        </div>

        <AnimatePresence initial={false}>
          {notices.map((n) => (
            <motion.div
              key={n.text}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3, ease: DECK_EASE }}
              className="overflow-hidden"
            >
              <div
                className="flex gap-2.5 rounded-2xl p-3 text-[12.5px] leading-snug"
                style={{
                  background:
                    n.tone === "warn"
                      ? "rgb(var(--warning-500) / 0.12)"
                      : "rgb(var(--brand-500) / 0.08)",
                  color:
                    n.tone === "warn"
                      ? "rgb(var(--warning-700))"
                      : "rgb(var(--brand-700))",
                }}
              >
                {n.tone === "warn" ? (
                  <ExclamationTriangleIcon className="mt-px h-4 w-4 shrink-0" />
                ) : (
                  <InformationCircleIcon className="mt-px h-4 w-4 shrink-0" />
                )}
                <span className="dark:brightness-150">{n.text}</span>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        <div>
          <motion.button
            type="button"
            onClick={onSubmit}
            disabled={sending}
            whileHover={ready && !reduce ? { y: -2 } : undefined}
            whileTap={ready ? { scale: 0.98 } : undefined}
            className="deck-focus relative flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-2xl text-[14.5px] font-semibold text-white transition-[filter,opacity] disabled:cursor-wait"
            style={{
              background: ready ? ink : "rgb(var(--gray-400))",
              boxShadow: ready ? `0 14px 30px -14px ${ink}` : undefined,
              opacity: ready ? 1 : 0.75,
            }}
          >
            {sending && !reduce && (
              <motion.span
                className="absolute inset-y-0 left-0 w-1/3 bg-white/25 blur-md"
                animate={{ x: ["-120%", "380%"] }}
                transition={{
                  duration: 1.1,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              />
            )}
            <motion.span
              animate={
                flying && !reduce
                  ? { x: 260, y: -60, rotate: -20, opacity: 0 }
                  : sending && !reduce
                    ? { y: [0, -3, 0] }
                    : { x: 0, y: 0, rotate: 0, opacity: 1 }
              }
              transition={
                flying
                  ? { duration: 0.6, ease: [0.5, 0, 0.75, 0] }
                  : sending
                    ? { duration: 0.8, repeat: Infinity }
                    : { duration: 0.2 }
              }
              className="relative"
            >
              <PaperAirplaneIcon className="h-5 w-5 -rotate-12" />
            </motion.span>
            <span className="relative">
              {flying ? "Sent" : sending ? "Sending..." : "Send request"}
            </span>
          </motion.button>
          <p className="mt-2.5 text-center text-[12px] text-gray-500 dark:text-gray-400">
            {ready
              ? "Your manager is notified as soon as you send it."
              : `Still needed: ${missing.join(", ")}.`}
          </p>
        </div>
      </div>
    </motion.section>
  );
};

export default LeavePass;
