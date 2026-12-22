import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { resolveValue, toast, type Toast } from "react-hot-toast";
import { ArrowPathIcon, XMarkIcon } from "@heroicons/react/24/outline";

/**
 * Every popup in the app, drawn once.
 *
 * The Toaster in App.tsx hands each toast here, so the helpers in
 * utils/toastHelpers only decide what is said and which kind it is. Toasts
 * rise from the bottom centre - under the thumb on a phone, just above the
 * tab bar, and out of the way of the header and its menus on a desktop - as a
 * compact dark card that reads against both the light and the dark page. No
 * outline and no coloured rail: the kind is carried by the tinted disc around
 * the icon and a short heading.
 */

export type ToastKind = "success" | "error" | "warning" | "info" | "loading";

const KIND: Record<ToastKind, { title: string; soft: string; ink: string }> = {
  success: {
    title: "Done",
    soft: "rgb(16 185 129 / 0.2)",
    ink: "rgb(52 211 153)",
  },
  error: {
    title: "That did not go through",
    soft: "rgb(244 63 94 / 0.2)",
    ink: "rgb(251 113 133)",
  },
  warning: {
    title: "Heads up",
    soft: "rgb(245 158 11 / 0.2)",
    ink: "rgb(251 191 36)",
  },
  info: {
    title: "For your information",
    soft: "rgb(var(--brand-400) / 0.2)",
    ink: "rgb(var(--brand-300))",
  },
  loading: {
    title: "Working on it",
    soft: "rgb(255 255 255 / 0.1)",
    ink: "rgb(255 255 255 / 0.75)",
  },
};

/** The kind a toast was raised as; see toastStyle in utils/toastHelpers. */
const kindOf = (t: Toast): ToastKind => {
  const marked = (t.style as Record<string, unknown> | undefined)?.[
    "--toast-kind"
  ];
  if (typeof marked === "string" && marked in KIND) return marked as ToastKind;
  if (t.type === "success" || t.type === "error" || t.type === "loading")
    return t.type;
  return "info";
};

const ToastCard: React.FC<{ t: Toast }> = ({ t }) => {
  const reduce = useReducedMotion();
  const kind = kindOf(t);
  const tone = KIND[kind];
  const icon =
    kind === "loading" ? (
      <ArrowPathIcon className="h-5 w-5 animate-spin" />
    ) : (
      t.icon
    );

  return (
    <motion.div
      {...t.ariaProps}
      initial={reduce ? false : { opacity: 0, y: 28, scale: 0.94 }}
      animate={
        t.visible
          ? { opacity: 1, y: 0, scale: 1 }
          : { opacity: 0, y: 16, scale: 0.96 }
      }
      transition={{ type: "spring", stiffness: 420, damping: 32 }}
      className="pointer-events-auto flex w-[min(460px,calc(100vw-1.5rem))] items-center gap-3 rounded-[22px] bg-[rgb(var(--charcoal-900))] py-3 pl-3 pr-2.5 text-white shadow-[0_24px_48px_-16px_rgb(15_23_42/0.45),0_4px_12px_rgb(15_23_42/0.12)] dark:bg-[rgb(var(--gray-700))] dark:shadow-[0_24px_48px_-16px_rgb(0_0_0/0.8)]"
    >
      <span
        className="grid h-10 w-10 shrink-0 place-items-center rounded-full"
        style={{ background: tone.soft, color: tone.ink }}
      >
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[13.5px] font-bold text-white">{tone.title}</p>
        <div className="mt-0.5 break-words text-[13px] leading-snug text-white/70">
          {resolveValue(t.message, t)}
        </div>
      </div>
      {kind !== "loading" && (
        <button
          type="button"
          onClick={() => toast.dismiss(t.id)}
          aria-label="Dismiss"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-white/50 transition-colors hover:bg-white/10 hover:text-white"
        >
          <XMarkIcon className="h-4 w-4" />
        </button>
      )}
    </motion.div>
  );
};

export default ToastCard;
