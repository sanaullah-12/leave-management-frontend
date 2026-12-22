import React from "react";
import { CalendarDaysIcon, PlusIcon } from "@heroicons/react/24/outline";
import PushNotificationToggle from "../../notifications/PushNotificationToggle";

/**
 * The page's greeting: the date, who you are, one sentence about what today
 * holds for you, and the page's two actions.
 */

interface Props {
  today: string;
  greeting: string;
  line: React.ReactNode;
  primary: { label: string; onClick: () => void };
  secondary?: { label: string; onClick: () => void };
  compact?: boolean;
}

const DeckHeader: React.FC<Props> = ({
  today,
  greeting,
  line,
  primary,
  secondary,
  compact = false,
}) => (
  <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
    <div className="min-w-0">
      <p className="inline-flex items-center gap-2 text-[13px] font-medium text-gray-500 dark:text-gray-400">
        <CalendarDaysIcon className="h-4 w-4 text-brand-600 dark:text-brand-300" />
        {today}
      </p>
      <h1
        className={`mt-2 font-display font-bold leading-[1.08] tracking-[-0.04em] text-gray-900 dark:text-white ${
          compact ? "text-[28px]" : "text-[34px] xl:text-[38px]"
        }`}
      >
        {greeting}
      </h1>
      <p className="mt-2 max-w-[60ch] text-pretty text-[14.5px] leading-relaxed text-gray-500 dark:text-gray-400">
        {line}
      </p>
    </div>

    <div className="flex flex-wrap items-center gap-2.5">
      <PushNotificationToggle compact={compact} />
      {secondary && (
        <button
          type="button"
          onClick={secondary.onClick}
          className="deck-focus inline-flex h-10 items-center gap-2 rounded-full border border-[var(--deck-edge)] bg-[var(--deck-card)] px-4 text-[13px] font-semibold text-gray-800 shadow-[var(--deck-shadow)] transition-colors hover:text-brand-700 dark:text-gray-100 dark:hover:text-white"
        >
          {secondary.label}
        </button>
      )}
      <button
        type="button"
        onClick={primary.onClick}
        className="deck-focus inline-flex h-10 items-center gap-1.5 rounded-full bg-brand-600 px-4 text-[13px] font-semibold text-white shadow-[0_14px_28px_-14px_rgb(var(--brand-600))] transition-all hover:-translate-y-0.5 hover:bg-brand-700"
      >
        <PlusIcon className="h-4 w-4" />
        {primary.label}
      </button>
    </div>
  </header>
);

export default DeckHeader;
