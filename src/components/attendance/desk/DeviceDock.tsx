import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowPathIcon,
  CheckCircleIcon,
  CpuChipIcon,
  LockClosedIcon,
  LockOpenIcon,
  XCircleIcon,
} from "@heroicons/react/24/outline";
import { Card, CardHead } from "../../dashboard/deck/primitives";
import { DECK_EASE } from "../../dashboard/deck/motionKit";

/**
 * The attendance unit at a glance: whether it is reachable, and the two things
 * it can be told to do from here - open the door, and re-read its roster.
 * The address and the arrival rule are configured further down the page.
 */

interface Props {
  ip: string;
  connected: boolean;
  connecting: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
  enrolled: number;
  onRefresh: () => void;
  refreshing: boolean;
  onUnlock: () => void;
  unlocking: boolean;
  countdown: number;
  doorMessage: { type: "success" | "error"; text: string } | null;
  statusText?: string;
  statusError?: boolean;
  onIpChange: (ip: string) => void;
}

const DeviceDock: React.FC<Props> = ({
  ip,
  connected,
  connecting,
  onConnect,
  onDisconnect,
  enrolled,
  onRefresh,
  refreshing,
  onUnlock,
  unlocking,
  countdown,
  doorMessage,
  statusText,
  statusError,
  onIpChange,
}) => {
  const reduce = useReducedMotion();
  const ring = 2 * Math.PI * 20;
  const held = countdown > 0;
  // The longest hold seen this unlock, so the ring empties from full.
  const peak = React.useRef(0);
  if (countdown > peak.current) peak.current = countdown;
  if (countdown === 0) peak.current = 0;

  return (
    <Card className="!h-auto overflow-hidden" label="Device">
      <CardHead
        title="Device"
        caption="The punch unit at the door"
        action={
          enrolled ? (
            <span className="inline-flex h-8 items-center rounded-full bg-[var(--deck-well)] px-3 text-[12px] font-semibold text-gray-600 dark:text-gray-300">
              {enrolled} enrolled
            </span>
          ) : undefined
        }
      />

      <div className="mt-5 flex items-center gap-4 rounded-[22px] bg-[var(--deck-well)] p-4">
        <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white text-gray-700 shadow-sm dark:bg-white/10 dark:text-gray-200">
          <CpuChipIcon className="h-6 w-6" />
          <span className="absolute -right-1 -top-1 flex h-3.5 w-3.5">
            {connected && !reduce && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
            )}
            <span
              className={`relative inline-flex h-3.5 w-3.5 rounded-full border-2 border-[color:var(--deck-card)] ${
                connected
                  ? "bg-emerald-500"
                  : connecting
                    ? "bg-amber-400"
                    : "bg-gray-400"
              }`}
            />
          </span>
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[13.5px] font-bold text-gray-900 dark:text-white">
            {connecting
              ? "Connecting..."
              : connected
                ? "Connected"
                : "Not connected"}
          </p>
          <input
            value={ip}
            onChange={(e) => onIpChange(e.target.value)}
            aria-label="Device IP address"
            placeholder="192.168.1.201"
            spellCheck={false}
            className="mt-0.5 h-7 w-full max-w-[180px] rounded-lg bg-transparent px-1.5 -ml-1.5 font-mono text-[12.5px] text-gray-600 outline-none ring-1 ring-inset ring-transparent transition hover:ring-[var(--deck-line)] focus:bg-white focus:ring-brand-400 dark:text-gray-300 dark:focus:bg-white/5"
          />
        </div>
        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          onClick={connected ? onDisconnect : onConnect}
          disabled={connecting || !ip}
          className={`deck-focus h-9 shrink-0 rounded-full px-3.5 text-[12.5px] font-semibold transition-colors disabled:opacity-50 ${
            connected
              ? "bg-white text-gray-700 ring-1 ring-inset ring-[var(--deck-edge)] hover:text-rose-600 dark:bg-white/10 dark:text-gray-200"
              : "bg-brand-600 text-white hover:bg-brand-700"
          }`}
        >
          {connected ? "Disconnect" : "Connect"}
        </motion.button>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <motion.button
          type="button"
          onClick={onUnlock}
          disabled={unlocking}
          whileHover={reduce ? undefined : { y: -2 }}
          whileTap={{ scale: 0.97 }}
          className="deck-focus group relative flex flex-col items-start gap-3 overflow-hidden rounded-[20px] bg-white p-3.5 text-left ring-1 ring-inset ring-[var(--deck-edge)] transition-shadow hover:shadow-[var(--deck-shadow)] disabled:cursor-wait dark:bg-white/[0.04]"
        >
          <span className="relative grid h-11 w-11 place-items-center">
            <svg viewBox="0 0 48 48" className="absolute inset-0 -rotate-90">
              <circle
                cx="24"
                cy="24"
                r="20"
                fill="none"
                strokeWidth="3"
                style={{ stroke: "var(--deck-line)" }}
              />
              {held && (
                <motion.circle
                  cx="24"
                  cy="24"
                  r="20"
                  fill="none"
                  strokeWidth="3"
                  strokeLinecap="round"
                  style={{ stroke: "rgb(var(--brand-500))" }}
                  strokeDasharray={ring}
                  animate={{
                    strokeDashoffset:
                      ring * (1 - countdown / Math.max(peak.current, 1)),
                  }}
                  transition={{ duration: 0.9, ease: "linear" }}
                />
              )}
            </svg>
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={unlocking || held ? "open" : "shut"}
                initial={{ rotate: -30, opacity: 0, scale: 0.6 }}
                animate={{ rotate: 0, opacity: 1, scale: 1 }}
                exit={{ rotate: 30, opacity: 0, scale: 0.6 }}
                transition={{ duration: 0.25 }}
                className={
                  unlocking || held
                    ? "text-brand-600 dark:text-brand-300"
                    : "text-gray-600 dark:text-gray-300"
                }
              >
                {unlocking || held ? (
                  <LockOpenIcon className="h-5 w-5" />
                ) : (
                  <LockClosedIcon className="h-5 w-5" />
                )}
              </motion.span>
            </AnimatePresence>
          </span>
          <span>
            <span className="block text-[13px] font-bold text-gray-900 dark:text-white">
              {unlocking || held ? "Door open" : "Unlock door"}
            </span>
            <span className="block text-[11.5px] text-gray-500 dark:text-gray-400">
              {held
                ? `Closes in ${countdown}s`
                : unlocking
                  ? "Opening..."
                  : "Hold it open for a visitor"}
            </span>
          </span>
        </motion.button>

        <motion.button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          whileHover={reduce ? undefined : { y: -2 }}
          whileTap={{ scale: 0.97 }}
          className="deck-focus flex flex-col items-start gap-3 rounded-[20px] bg-white p-3.5 text-left ring-1 ring-inset ring-[var(--deck-edge)] transition-shadow hover:shadow-[var(--deck-shadow)] disabled:cursor-wait dark:bg-white/[0.04]"
        >
          <span className="grid h-11 w-11 place-items-center rounded-full bg-brand-50 text-brand-600 dark:bg-brand-400/15 dark:text-brand-200">
            <ArrowPathIcon
              className={`h-5 w-5 ${refreshing ? "animate-spin" : ""}`}
            />
          </span>
          <span>
            <span className="block text-[13px] font-bold text-gray-900 dark:text-white">
              {refreshing ? "Reading..." : "Re-read roster"}
            </span>
            <span className="block text-[11.5px] text-gray-500 dark:text-gray-400">
              Pull the enrolled people again
            </span>
          </span>
        </motion.button>
      </div>

      <AnimatePresence initial={false}>
        {(doorMessage || statusText) && !unlocking && (
          <motion.p
            key={(doorMessage?.text || "") + (statusText || "")}
            initial={{ opacity: 0, height: 0, marginTop: 0 }}
            animate={{ opacity: 1, height: "auto", marginTop: 12 }}
            exit={{ opacity: 0, height: 0, marginTop: 0 }}
            transition={{ duration: 0.3, ease: DECK_EASE }}
            className={`flex items-start gap-2 overflow-hidden rounded-2xl px-3 py-2.5 text-[12.5px] font-medium ${
              (doorMessage ? doorMessage.type === "error" : statusError)
                ? "bg-rose-50 text-rose-700 dark:bg-rose-400/10 dark:text-rose-300"
                : "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
            }`}
          >
            {(doorMessage ? doorMessage.type === "error" : statusError) ? (
              <XCircleIcon className="mt-px h-4 w-4 shrink-0" />
            ) : (
              <CheckCircleIcon className="mt-px h-4 w-4 shrink-0" />
            )}
            <span className="min-w-0">{doorMessage?.text || statusText}</span>
          </motion.p>
        )}
      </AnimatePresence>
    </Card>
  );
};

export default DeviceDock;
