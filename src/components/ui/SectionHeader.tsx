import React from "react";
import "../../styles/section-header.css";

/**
 * The page header every screen opens with: a title, one line on what the
 * screen is for, and its actions on the right. Plain type on the page ground,
 * no banner. The cards below carry the colour.
 *
 * On a phone the app bar already names the screen, so the title is kept for
 * screen readers only and the description and actions stay visible.
 */
export interface SectionHeaderProps {
  /** The section's name. The one thing that is never optional. */
  title: React.ReactNode;
  /** A sentence on what the section is for. */
  description?: React.ReactNode;
  /** Small label above the title - a breadcrumb or a category. */
  eyebrow?: React.ReactNode;
  /** Sits beside the title, for a count or a status. */
  badge?: React.ReactNode;
  /** Actions, right-aligned on wider screens. Use `sh-action` / `sh-action-primary`. */
  action?: React.ReactNode;
  className?: string;
}

const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  description,
  eyebrow,
  badge,
  action,
  className = "",
}) => (
  <header
    className={`flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-6 ${className}`}
  >
    <div className="min-w-0">
      {eyebrow && (
        <p className="sh-eyebrow mb-1 hidden text-[11.5px] font-semibold uppercase tracking-[0.12em] text-brand-700 dark:text-brand-300 sm:block">
          {eyebrow}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <h1 className="sr-only text-[26px] font-bold leading-tight tracking-[-0.035em] text-gray-900 dark:text-gray-100 sm:not-sr-only">
          {title}
        </h1>
        {badge}
      </div>
      {description && (
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-gray-500 dark:text-gray-400">
          {description}
        </p>
      )}
    </div>
    {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
  </header>
);

export default SectionHeader;
