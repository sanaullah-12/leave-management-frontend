import React from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { PaperAirplaneIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { rangeText, typeLabel } from "./studioParts";

/**
 * The moment a request changes hands: approved, declined or sent.
 *
 * Each outcome has its own mark and its own motion, so the three never read
 * alike at a glance: approval draws a check and bursts, a decline draws a
 * cross and settles with a small shake, a new request flies off as a paper
 * plane and lands on the first of three steps. The card says in words what
 * happened and what happens next, then closes on its own; a bar along the
 * bottom shows how long it stays. Escape, the close button or a click
 * outside close it at once. With reduced motion it simply appears.
 */

export type OutcomeKind = "approved" | "declined" | "submitted";

export interface Outcome {
  kind: OutcomeKind;
  /** Whose request it was; the reader's own for "submitted". */
  name?: string;
  leaveType?: string;
  startDate?: string;
  endDate?: string;
  days?: number;
  /** Server warnings returned with a new request. */
  warnings?: string[];
  /** A decline's reason, echoed back. */
  reason?: string;
}

interface Props {
  outcome: Outcome | null;
  onClose: () => void;
  /** Shown on approve/decline when more requests are waiting. */
  nextLabel?: string;
  onNext?: () => void;
}

const LOOK: Record<
  OutcomeKind,
  { ink: string; soft: string; title: string; ms: number }
> = {
  approved: {
    ink: "rgb(var(--success-500))",
    soft: "rgb(var(--success-500) / 0.14)",
    title: "Leave approved",
    ms: 3600,
  },
  declined: {
    ink: "rgb(var(--danger-500))",
    soft: "rgb(var(--danger-500) / 0.13)",
    title: "Request declined",
    ms: 3400,
  },
  submitted: {
    ink: "rgb(var(--brand-600))",
    soft: "rgb(var(--brand-500) / 0.14)",
    title: "Request sent",
    ms: 5200,
  },
};

/* ------------------------------------------------------------------ */
/* Marks                                                               */
/* ------------------------------------------------------------------ */

const Ring: React.FC<{ ink: string; reduce: boolean }> = ({ ink, reduce }) => (
  <motion.circle
    cx="40"
    cy="40"
    r="34"
    fill="none"
    stroke={ink}
    strokeWidth="4"
    strokeLinecap="round"
    initial={reduce ? false : { pathLength: 0, rotate: -90 }}
    animate={{ pathLength: 1, rotate: -90 }}
    style={{ originX: "50%", originY: "50%" }}
    transition={{ duration: 0.55, ease: [0.65, 0, 0.35, 1] }}
  />
);

const CheckMark: React.FC<{ ink: string; reduce: boolean }> = ({
  ink,
  reduce,
}) => (
  <svg viewBox="0 0 80 80" className="h-full w-full">
    <Ring ink={ink} reduce={reduce} />
    <motion.path
      d="M25 41 L35.5 51.5 L56 30"
      fill="none"
      stroke={ink}
      strokeWidth="5"
      strokeLinecap="round"
      strokeLinejoin="round"
      initial={reduce ? false : { pathLength: 0 }}
      animate={{ pathLength: 1 }}
      transition={{ duration: 0.38, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}
    />
  </svg>
);

const CrossMark: React.FC<{ ink: string; reduce: boolean }> = ({
  ink,
  reduce,
}) => (
  <svg viewBox="0 0 80 80" className="h-full w-full">
    <Ring ink={ink} reduce={reduce} />
    {["M29 29 L51 51", "M51 29 L29 51"].map((d, i) => (
      <motion.path
        key={d}
        d={d}
        fill="none"
        stroke={ink}
        strokeWidth="5"
        strokeLinecap="round"
        initial={reduce ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.24, delay: 0.45 + i * 0.16 }}
      />
    ))}
  </svg>
);

/** A burst of small pieces from the mark, for an approval. */
const Burst: React.FC = () => {
  const colors = [
    "rgb(var(--success-500))",
    "rgb(var(--brand-500))",
    "rgb(var(--warning-400))",
    "rgb(var(--brand-300))",
    "var(--tone-remote)",
  ];
  const pieces = Array.from({ length: 26 }).map((_, i) => {
    const angle = (i / 26) * Math.PI * 2 + (i % 3) * 0.21;
    const dist = 70 + ((i * 37) % 60);
    return {
      x: Math.cos(angle) * dist,
      y: Math.sin(angle) * dist - 10,
      rotate: (i * 47) % 360,
      color: colors[i % colors.length],
      round: i % 3 === 0,
      delay: 0.5 + (i % 5) * 0.03,
    };
  });
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0">
      {pieces.map((p, i) => (
        <motion.span
          key={i}
          className={`absolute left-1/2 top-1/2 h-2 ${p.round ? "w-2 rounded-full" : "w-1.5 rounded-[2px]"}`}
          style={{ background: p.color }}
          initial={{ x: 0, y: 0, opacity: 0, scale: 0.4, rotate: 0 }}
          animate={{
            x: p.x,
            y: [0, p.y, p.y + 26],
            opacity: [0, 1, 0],
            scale: [0.4, 1, 0.8],
            rotate: p.rotate,
          }}
          transition={{ duration: 1.25, delay: p.delay, ease: "easeOut" }}
        />
      ))}
    </span>
  );
};

/** The paper plane: flies up and away, then the ring settles in its place. */
const PlaneMark: React.FC<{ ink: string; reduce: boolean }> = ({
  ink,
  reduce,
}) => (
  <span className="relative block h-full w-full">
    <svg viewBox="0 0 80 80" className="absolute inset-0 h-full w-full">
      <Ring ink={ink} reduce={reduce} />
    </svg>
    <motion.span
      className="absolute inset-0 grid place-items-center"
      style={{ color: ink }}
      initial={reduce ? false : { x: -26, y: 22, opacity: 0, rotate: -12 }}
      animate={
        reduce
          ? { opacity: 1 }
          : {
              x: [-26, 0, 0],
              y: [22, 0, 0],
              opacity: [0, 1, 1],
              rotate: [-12, 0, 0],
            }
      }
      transition={{ duration: 0.9, times: [0, 0.6, 1], ease: "easeOut" }}
    >
      <PaperAirplaneIcon className="h-9 w-9 -rotate-[20deg]" />
    </motion.span>
    {!reduce && (
      <motion.span
        aria-hidden
        className="absolute left-0 top-[62%] h-[2px] w-1/2 origin-left rounded-full"
        style={{
          background: `linear-gradient(90deg, transparent, ${ink})`,
        }}
        initial={{ scaleX: 0, opacity: 0 }}
        animate={{ scaleX: [0, 1, 0], opacity: [0, 0.7, 0] }}
        transition={{ duration: 0.8 }}
      />
    )}
  </span>
);

/* ------------------------------------------------------------------ */
/* Pop                                                                 */
/* ------------------------------------------------------------------ */

const STEPS = ["Sent", "In review", "Decision"];

const OutcomePop: React.FC<Props> = ({
  outcome,
  onClose,
  nextLabel,
  onNext,
}) => {
  const reduce = !!useReducedMotion();
  const [hold, setHold] = React.useState(false);

  // Closes on its own unless the pointer is resting on it.
  React.useEffect(() => {
    if (!outcome || hold) return;
    const t = window.setTimeout(onClose, LOOK[outcome.kind].ms);
    return () => window.clearTimeout(t);
  }, [outcome, hold, onClose]);

  React.useEffect(() => {
    if (!outcome) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [outcome, onClose]);

  React.useEffect(() => setHold(false), [outcome]);

  const look = outcome ? LOOK[outcome.kind] : null;
  const days = outcome?.days ?? 0;
  const what = outcome
    ? `${days} ${days === 1 ? "day" : "days"} of ${typeLabel(outcome.leaveType).toLowerCase()} leave`
    : "";

  const line = !outcome
    ? ""
    : outcome.kind === "approved"
      ? `${outcome.name || "Their"}${outcome.name ? "'s" : ""} ${what} is confirmed. They have been told.`
      : outcome.kind === "declined"
        ? `${outcome.name || "Their"}${outcome.name ? "'s" : ""} request for ${what} was declined. They will see your reason.`
        : `Your request for ${what} is with HR. You will be notified the moment it is decided.`;

  return createPortal(
    <AnimatePresence>
      {outcome && look && (
        <motion.div
          key="outcome"
          className="fixed inset-0 z-[120] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.2 } }}
        >
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="absolute inset-0 cursor-default bg-[var(--overlay-scrim)] backdrop-blur-[3px]"
          />
          <motion.div
            role="status"
            aria-live="polite"
            onPointerEnter={() => setHold(true)}
            onPointerLeave={() => setHold(false)}
            className="relative w-full max-w-[400px] overflow-hidden rounded-[28px] border border-[var(--deck-edge)] bg-[var(--deck-card)] px-7 pb-7 pt-9 text-center shadow-[0_40px_80px_-30px_rgba(2,6,23,0.55)]"
            initial={reduce ? false : { y: 30, scale: 0.92, opacity: 0 }}
            animate={
              outcome.kind === "declined" && !reduce
                ? {
                    y: 0,
                    scale: 1,
                    opacity: 1,
                    x: [0, 0, -7, 6, -4, 2, 0],
                  }
                : { y: 0, scale: 1, opacity: 1 }
            }
            exit={reduce ? undefined : { y: 16, scale: 0.96, opacity: 0 }}
            transition={{
              type: "spring",
              stiffness: 380,
              damping: 28,
              x: { duration: 0.5, delay: 0.75 },
            }}
          >
            {/* Wash in the outcome's colour behind the mark. */}
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-40"
              style={{
                background: `radial-gradient(120% 90% at 50% 0%, ${look.soft}, transparent 70%)`,
              }}
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute right-4 top-4 grid h-8 w-8 place-items-center rounded-full text-gray-400 transition-colors hover:bg-[var(--deck-well)] hover:text-gray-700 dark:hover:text-gray-200"
            >
              <XMarkIcon className="h-4 w-4" />
            </button>

            <div className="relative mx-auto h-24 w-24">
              <motion.span
                aria-hidden
                className="absolute inset-0 rounded-full"
                style={{ background: look.soft }}
                initial={reduce ? false : { scale: 0.3, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 260, damping: 18 }}
              />
              {!reduce && (
                <motion.span
                  aria-hidden
                  className="absolute inset-0 rounded-full border-2"
                  style={{ borderColor: look.ink }}
                  initial={{ scale: 0.8, opacity: 0.6 }}
                  animate={{ scale: 1.7, opacity: 0 }}
                  transition={{ duration: 1.1, delay: 0.5, ease: "easeOut" }}
                />
              )}
              <span className="absolute inset-[6px]">
                {outcome.kind === "approved" ? (
                  <CheckMark ink={look.ink} reduce={reduce} />
                ) : outcome.kind === "declined" ? (
                  <CrossMark ink={look.ink} reduce={reduce} />
                ) : (
                  <PlaneMark ink={look.ink} reduce={reduce} />
                )}
              </span>
              {outcome.kind === "approved" && !reduce && <Burst />}
            </div>

            <motion.div
              initial={reduce ? false : { y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.35, duration: 0.4 }}
            >
              <h2 className="relative mt-5 font-display text-[22px] font-bold tracking-[-0.03em] text-gray-900 dark:text-white">
                {look.title}
              </h2>
              <p className="relative mx-auto mt-2 max-w-[32ch] text-[14px] leading-relaxed text-gray-600 dark:text-gray-300">
                {line}
              </p>

              {outcome.startDate && (
                <p
                  className="relative mx-auto mt-4 inline-flex h-8 items-center gap-2 rounded-full px-3.5 text-[12.5px] font-semibold tabular-nums"
                  style={{ background: look.soft, color: look.ink }}
                >
                  {rangeText(outcome.startDate, outcome.endDate)}
                </p>
              )}

              {outcome.kind === "declined" && outcome.reason && (
                <p className="relative mx-auto mt-3 max-w-[34ch] truncate text-[12.5px] italic text-gray-500 dark:text-gray-400">
                  "{outcome.reason}"
                </p>
              )}

              {outcome.kind === "submitted" && (
                <ol className="relative mx-auto mt-5 flex max-w-[300px] items-center">
                  {STEPS.map((s, i) => (
                    <li
                      key={s}
                      className="flex flex-1 items-center last:flex-none"
                    >
                      <span className="flex flex-col items-center gap-1.5">
                        <motion.span
                          className={`grid h-6 w-6 place-items-center rounded-full text-[11px] font-bold ${
                            i === 0
                              ? "bg-brand-600 text-white"
                              : "bg-[var(--deck-well)] text-gray-400 ring-1 ring-inset ring-[var(--deck-edge)]"
                          }`}
                          initial={reduce ? false : { scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{
                            delay: 0.9 + i * 0.15,
                            type: "spring",
                            stiffness: 400,
                            damping: 20,
                          }}
                        >
                          {i + 1}
                        </motion.span>
                        <span
                          className={`whitespace-nowrap text-[11px] font-semibold ${i === 0 ? "text-brand-700 dark:text-brand-300" : "text-gray-400"}`}
                        >
                          {s}
                        </span>
                      </span>
                      {i < STEPS.length - 1 && (
                        <span className="relative mx-1.5 mb-5 h-[2px] flex-1 overflow-hidden rounded-full bg-[var(--deck-well)]">
                          {i === 0 && (
                            <motion.span
                              className="absolute inset-y-0 left-0 rounded-full bg-brand-500"
                              initial={{ width: 0 }}
                              animate={{ width: ["0%", "60%", "35%", "60%"] }}
                              transition={{
                                delay: 1.2,
                                duration: 2.4,
                                repeat: Infinity,
                                ease: "easeInOut",
                              }}
                            />
                          )}
                        </span>
                      )}
                    </li>
                  ))}
                </ol>
              )}

              {!!outcome.warnings?.length && (
                <p className="relative mt-4 rounded-2xl bg-amber-50 px-3.5 py-2.5 text-left text-[12.5px] text-amber-800 dark:bg-amber-400/10 dark:text-amber-200">
                  Note: {outcome.warnings.join(" ")}
                </p>
              )}

              <div className="relative mt-6 flex justify-center gap-2.5">
                {onNext && nextLabel && outcome.kind !== "submitted" ? (
                  <>
                    <button
                      type="button"
                      onClick={onClose}
                      className="h-10 rounded-full px-4 text-[13px] font-semibold text-gray-600 ring-1 ring-inset ring-[var(--deck-edge)] transition-colors hover:bg-[var(--deck-well)] dark:text-gray-300"
                    >
                      Done
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onNext();
                        onClose();
                      }}
                      className="h-10 rounded-full bg-gray-900 px-4 text-[13px] font-semibold text-white transition-transform hover:-translate-y-0.5 dark:bg-white dark:text-gray-900"
                    >
                      {nextLabel}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={onClose}
                    className="h-10 rounded-full px-5 text-[13px] font-semibold text-white transition-transform hover:-translate-y-0.5"
                    style={{ background: look.ink }}
                  >
                    {outcome.kind === "submitted" ? "Got it" : "Done"}
                  </button>
                )}
              </div>
            </motion.div>

            {/* How long it stays; pauses while the pointer rests on it. */}
            <span className="absolute inset-x-0 bottom-0 h-1 bg-[var(--deck-well)]">
              <motion.span
                key={`${outcome.kind}-${hold}`}
                className="absolute inset-y-0 left-0"
                style={{ background: look.ink }}
                initial={{ width: "100%" }}
                animate={{ width: hold ? "100%" : "0%" }}
                transition={{
                  duration: hold ? 0.2 : look.ms / 1000,
                  ease: "linear",
                }}
              />
            </span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
};

export default OutcomePop;
