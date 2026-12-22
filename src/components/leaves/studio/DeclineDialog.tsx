import React from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { XMarkIcon } from "@heroicons/react/24/outline";
import Avatar from "../../Avatar";
import InlineLoader from "../../InlineLoader";
import { employeeOf, type LeaveRow } from "../leaveParts";
import { rangeText, typeInk, typeLabel } from "./studioParts";

/**
 * Declining asks for a reason, because the employee sees it. The request
 * being declined sits at the top so the reviewer never declines the wrong
 * one, and a few common reasons fill the box in one tap; the text stays
 * editable after.
 */

const QUICK = [
  "The team is short on those dates",
  "It clashes with a deadline",
  "Not enough leave balance left",
  "Please choose other dates",
];

interface Props {
  leave: LeaveRow | null;
  busy: boolean;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
}

const DeclineDialog: React.FC<Props> = ({
  leave,
  busy,
  onCancel,
  onConfirm,
}) => {
  const reduce = useReducedMotion();
  const [reason, setReason] = React.useState("");
  const [nudge, setNudge] = React.useState(0);
  const box = React.useRef<HTMLTextAreaElement>(null);

  React.useEffect(() => {
    if (leave) {
      setReason("");
      window.setTimeout(() => box.current?.focus(), 250);
    }
  }, [leave]);

  React.useEffect(() => {
    if (!leave) return;
    const onKey = (e: KeyboardEvent) =>
      e.key === "Escape" && !busy && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [leave, busy, onCancel]);

  const submit = () => {
    if (!reason.trim()) {
      setNudge((n) => n + 1);
      box.current?.focus();
      return;
    }
    onConfirm(reason.trim());
  };

  const who = leave ? employeeOf(leave) : null;

  return createPortal(
    <AnimatePresence>
      {leave && who && (
        <motion.div
          key="decline"
          className="fixed inset-0 z-[110] flex items-end justify-center p-0 sm:items-center sm:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <button
            type="button"
            aria-label="Cancel"
            onClick={() => !busy && onCancel()}
            className="absolute inset-0 cursor-default bg-[var(--overlay-scrim)] backdrop-blur-[3px]"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="decline-title"
            className="relative w-full max-w-[460px] overflow-hidden rounded-t-[28px] border border-[var(--deck-edge)] bg-[var(--deck-card)] p-6 shadow-[0_40px_80px_-30px_rgba(2,6,23,0.55)] sm:rounded-[28px]"
            initial={reduce ? false : { y: 40, opacity: 0, scale: 0.97 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={reduce ? undefined : { y: 30, opacity: 0, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="decline-title"
                  className="font-display text-[20px] font-bold tracking-[-0.03em] text-gray-900 dark:text-white"
                >
                  Decline this request?
                </h2>
                <p className="mt-1 text-[13px] text-gray-500 dark:text-gray-400">
                  {who.name || "They"} will see the reason you give.
                </p>
              </div>
              <button
                type="button"
                onClick={onCancel}
                disabled={busy}
                aria-label="Cancel"
                className="grid h-8 w-8 flex-none place-items-center rounded-full text-gray-400 hover:bg-[var(--deck-well)] hover:text-gray-700 dark:hover:text-gray-200"
              >
                <XMarkIcon className="h-4 w-4" />
              </button>
            </div>

            {/* The request, so nobody declines the wrong one. */}
            <div className="mt-4 flex items-center gap-3 rounded-2xl bg-[var(--deck-well)] p-3">
              <Avatar
                src={who.profilePicture || undefined}
                name={who.name || "Unknown"}
                size="sm"
                className="h-9 w-9 flex-none"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-semibold text-gray-900 dark:text-white">
                  {who.name || "Unknown"}
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-gray-500 dark:text-gray-400">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ background: typeInk(leave.leaveType) }}
                  />
                  {typeLabel(leave.leaveType)} - {leave.totalDays}{" "}
                  {leave.totalDays === 1 ? "day" : "days"} -{" "}
                  {rangeText(leave.startDate, leave.endDate)}
                </p>
              </div>
            </div>

            <p className="mt-5 text-[12px] font-semibold uppercase tracking-[0.12em] text-gray-400">
              Quick reasons
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK.map((q, i) => (
                <motion.button
                  key={q}
                  type="button"
                  onClick={() => setReason(q)}
                  initial={reduce ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.12 + i * 0.05 }}
                  className={`rounded-full px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
                    reason === q
                      ? "bg-rose-600 text-white"
                      : "bg-[var(--deck-well)] text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
                  }`}
                >
                  {q}
                </motion.button>
              ))}
            </div>

            <motion.div
              key={nudge}
              animate={nudge && !reduce ? { x: [0, -6, 6, -4, 4, 0] } : {}}
              transition={{ duration: 0.4 }}
              className="mt-4"
            >
              <textarea
                ref={box}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Or write your own reason..."
                rows={3}
                maxLength={500}
                className={`w-full resize-none rounded-2xl border bg-transparent p-3.5 text-[14px] text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:ring-4 focus:ring-rose-500/10 dark:text-gray-100 ${
                  nudge && !reason.trim()
                    ? "border-rose-400"
                    : "border-[var(--deck-edge)] focus:border-rose-400"
                }`}
              />
              <div className="mt-1 flex justify-between text-[11.5px] text-gray-400">
                <span
                  className={nudge && !reason.trim() ? "text-rose-500" : ""}
                >
                  {nudge && !reason.trim()
                    ? "A reason is required."
                    : "Required"}
                </span>
                <span className="tabular-nums">{reason.length}/500</span>
              </div>
            </motion.div>

            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={onCancel}
                disabled={busy}
                className="h-11 flex-1 rounded-full text-[13.5px] font-semibold text-gray-700 ring-1 ring-inset ring-[var(--deck-edge)] transition-colors hover:bg-[var(--deck-well)] disabled:opacity-60 dark:text-gray-200"
              >
                Keep it
              </button>
              <button
                type="button"
                onClick={submit}
                disabled={busy}
                className="h-11 flex-[1.6] rounded-full bg-rose-600 text-[13.5px] font-semibold text-white shadow-[0_14px_28px_-14px_rgb(225_29_72)] transition-all hover:-translate-y-0.5 hover:bg-rose-700 disabled:translate-y-0 disabled:opacity-70"
              >
                {busy ? (
                  <InlineLoader label="Declining..." />
                ) : (
                  "Decline request"
                )}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
};

export default DeclineDialog;
