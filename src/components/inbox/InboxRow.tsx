import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRightIcon,
  BellIcon,
  CheckIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
import { Face } from "../dashboard/deck/primitives";
import { DECK_EASE } from "../dashboard/deck/motionKit";
import { NOTIFICATION_META } from "../../lib/voiceMeta";
import type { AppNotification } from "../../types/employeeVoice";
import { actionFor, timeLabel } from "./inboxParts";

/**
 * Who or what it is about: the sender's face with the kind of notification
 * as a badge, or the kind alone when nobody in particular sent it.
 */
export const Mark: React.FC<{ n: AppNotification; size?: number }> = ({
  n,
  size = 42,
}) => {
  const meta = NOTIFICATION_META[n.type];
  const Icon = meta?.icon || BellIcon;
  const tile =
    meta?.tile || "bg-gray-100 text-gray-500 dark:bg-white/10 dark:text-gray-300";
  if (!n.sender?.name)
    return (
      <span
        className={`grid shrink-0 place-items-center rounded-full ring-1 ring-inset ring-[var(--deck-line)] ${tile}`}
        style={{ width: size, height: size }}
      >
        <Icon className="h-5 w-5" />
      </span>
    );
  return (
    <span className="relative shrink-0" style={{ width: size, height: size }}>
      <Face name={n.sender.name} size={size} />
      {/* The tints are see-through in dark mode, so the badge sits on card. */}
      <span className="absolute -bottom-1.5 -right-2 rounded-full bg-[var(--deck-card)] p-[2px]">
        <span
          className={`grid h-[18px] w-[18px] place-items-center rounded-full ${tile}`}
        >
          <Icon className="h-3 w-3" />
        </span>
      </span>
    </span>
  );
};

const RowButton: React.FC<{
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}> = ({ label, onClick, children }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    onClick={onClick}
    className="deck-focus grid h-9 w-9 place-items-center rounded-full text-gray-500 transition-colors hover:bg-[var(--deck-bone)] hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
  >
    {children}
  </button>
);

/**
 * One notification. The whole row opens what it is about; the two buttons sit
 * above that link rather than inside it. With a mouse they take the time's
 * place on hover or focus; on a touch screen they sit under the message.
 */
const InboxRow: React.FC<{
  n: AppNotification;
  onOpen: (n: AppNotification) => void;
  onRead: (n: AppNotification) => void;
  onRemove: (n: AppNotification) => void;
}> = ({ n, onOpen, onRead, onRemove }) => {
  const reduce = useReducedMotion();
  const action = actionFor(n);
  const title = n.title.trim();

  return (
    <motion.li
      exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
      transition={{ duration: 0.25, ease: DECK_EASE }}
      className="overflow-hidden"
    >
      <div
        className={`group relative flex gap-3.5 rounded-2xl px-3 py-3.5 transition-colors sm:px-4 ${
          n.read
            ? "hover:bg-[var(--deck-well)]"
            : "bg-brand-50/70 hover:bg-brand-50 dark:bg-brand-400/[0.08] dark:hover:bg-brand-400/[0.13]"
        }`}
      >
        <Mark n={n} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-3">
            <button
              type="button"
              onClick={() => onOpen(n)}
              className={`min-w-0 flex-1 break-words text-left text-[14.5px] leading-snug outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-brand-500 ${
                n.read
                  ? "font-medium text-gray-700 dark:text-gray-200"
                  : "font-semibold text-gray-900 dark:text-white"
              }`}
            >
              {!n.read && <span className="sr-only">Unread: </span>}
              {title}
            </button>
            <span className="flex shrink-0 items-center gap-2 pt-0.5 transition-opacity [@media(hover:hover)]:group-focus-within:opacity-0 [@media(hover:hover)]:group-hover:opacity-0">
              <time
                dateTime={n.createdAt}
                title={new Date(n.createdAt).toLocaleString()}
                className="whitespace-nowrap text-[12px] tabular-nums text-gray-500 dark:text-gray-400"
              >
                {timeLabel(n.createdAt)}
              </time>
              <span
                aria-hidden
                className={`h-2 w-2 rounded-full ${n.read ? "" : "bg-brand-600 dark:bg-brand-300"}`}
              />
            </span>
          </div>

          <p className="mt-1 max-w-[72ch] whitespace-pre-line break-words text-[13.5px] leading-relaxed text-gray-600 dark:text-gray-400">
            {n.message}
          </p>

          <div className="flex items-center justify-between gap-3">
            {action ? (
              <span
                aria-hidden
                className="mt-2 inline-flex items-center gap-1 text-[13px] font-semibold text-brand-700 dark:text-brand-300"
              >
                {action}
                <ArrowRightIcon className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            ) : (
              <span />
            )}
            <span className="relative z-10 -mr-1.5 flex items-center transition-opacity [@media(hover:hover)]:absolute [@media(hover:hover)]:right-2 [@media(hover:hover)]:top-1.5 [@media(hover:hover)]:mr-0 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:opacity-100">
              {!n.read && (
                <RowButton
                  label={`Mark as read: ${title}`}
                  onClick={() => onRead(n)}
                >
                  <CheckIcon className="h-[18px] w-[18px]" />
                </RowButton>
              )}
              <RowButton label={`Remove: ${title}`} onClick={() => onRemove(n)}>
                <TrashIcon className="h-[17px] w-[17px]" />
              </RowButton>
            </span>
          </div>
        </div>
      </div>
    </motion.li>
  );
};

export default InboxRow;
