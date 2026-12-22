import React from "react";
import { LockClosedIcon } from "@heroicons/react/24/outline";

/**
 * Form pieces for the account page, drawn on the deck's surfaces so the
 * settings read as the same material as the dashboard cards.
 */

export const FIELD =
  "deck-focus h-11 w-full rounded-xl border border-transparent bg-[var(--deck-well)] px-3.5 text-[14px] text-gray-900 placeholder:text-gray-400 outline-none transition-[border-color,box-shadow,background] focus:border-[rgb(var(--brand-500))] focus:bg-[var(--deck-card)] focus:shadow-[0_0_0_4px_rgb(var(--brand-500)/0.12)] dark:text-gray-100";

export const Field: React.FC<{
  label: string;
  htmlFor?: string;
  hint?: React.ReactNode;
  error?: string;
  children: React.ReactNode;
  className?: string;
}> = ({ label, htmlFor, hint, error, children, className = "" }) => (
  <div className={className}>
    <label
      htmlFor={htmlFor}
      className="mb-1.5 block text-[12.5px] font-semibold text-gray-600 dark:text-gray-300"
    >
      {label}
    </label>
    {children}
    {error ? (
      <p className="mt-1.5 text-[12px] font-medium text-[rgb(var(--danger-600))] dark:text-[rgb(var(--danger-400))]">
        {error}
      </p>
    ) : hint ? (
      <p className="mt-1.5 text-[12px] text-gray-500 dark:text-gray-400">
        {hint}
      </p>
    ) : null}
  </div>
);

/**
 * A value the viewer can see but not change here, with who can change it.
 * Shown as text rather than a disabled input, so it does not look like a
 * broken field.
 */
export const Locked: React.FC<{
  label: string;
  value?: React.ReactNode;
  note: string;
  mono?: boolean;
}> = ({ label, value, note, mono = false }) => (
  <div>
    <p className="mb-1.5 text-[12.5px] font-semibold text-gray-600 dark:text-gray-300">
      {label}
    </p>
    <div
      className="flex h-11 items-center justify-between gap-3 rounded-xl border border-dashed border-[var(--deck-line)] px-3.5"
      title={note}
    >
      <span
        className={`truncate text-[14px] text-gray-800 dark:text-gray-200 ${
          mono ? "font-mono tabular-nums" : ""
        }`}
      >
        {value || "-"}
      </span>
      <LockClosedIcon className="h-4 w-4 shrink-0 text-gray-400" />
    </div>
    <p className="mt-1.5 text-[12px] text-gray-400 dark:text-gray-500">
      {note}
    </p>
  </div>
);

/** A section card with a title, a one-line purpose and an icon. */
export const Section = React.forwardRef<
  HTMLElement,
  {
    id: string;
    icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
    title: string;
    caption: string;
    action?: React.ReactNode;
    children: React.ReactNode;
  }
>(({ id, icon: Icon, title, caption, action, children }, ref) => (
  <section
    ref={ref}
    id={id}
    data-section={id}
    className="deck-card !h-auto scroll-mt-24 !p-6 sm:!p-7"
  >
    <header className="mb-6 flex items-start justify-between gap-4">
      <div className="flex items-start gap-3.5">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-400/15 dark:text-brand-200">
          <Icon className="h-5 w-5" />
        </span>
        <div>
          <h2 className="deck-title text-gray-900 dark:text-white">{title}</h2>
          <p className="mt-0.5 text-[13px] text-gray-500 dark:text-gray-400">
            {caption}
          </p>
        </div>
      </div>
      {action}
    </header>
    {children}
  </section>
));
Section.displayName = "Section";
