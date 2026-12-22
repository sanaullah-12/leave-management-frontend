import React from "react";
import { ArrowUpRightIcon } from "@heroicons/react/24/outline";
import AnimatedNumber from "../AnimatedNumber";

/**
 * Building blocks of the dashboard. Every block is a glass pane (see
 * styles/glass.css) set on the canvas; hierarchy inside a pane comes from type
 * size and order, not from boxes inside boxes.
 */

type Icon = React.ComponentType<React.SVGProps<SVGSVGElement>>;

/** One dashboard pane. */
export const PANE = "glass p-5 sm:p-6";

export interface RibbonStat {
  label: string;
  value: number | string;
  suffix?: string;
  caption?: string;
  icon?: Icon;
  onClick?: () => void;
  /** Marks the one figure that wants action (a Honey dot, used once). */
  attention?: boolean;
}

/**
 * The headline figures, one glass tile each. Each tile is a link into the list
 * it counts.
 */
export const StatRibbon: React.FC<{
  stats: RibbonStat[];
  loading?: boolean;
}> = ({ stats, loading = false }) => (
  <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
    {stats.map((s) => {
      const Icon = s.icon;
      const body = (
        <>
          <span className="flex w-full items-start justify-between gap-3">
            {Icon && (
              <span className="glass-icon">
                <Icon aria-hidden />
              </span>
            )}
            {s.attention && Number(s.value) > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[rgb(var(--gold)/0.16)] px-2 py-0.5 text-[11px] font-semibold text-[var(--warning-text)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[rgb(var(--gold))]" />
                Needs you
              </span>
            )}
            {s.onClick && !s.attention && (
              <ArrowUpRightIcon className="h-4 w-4 text-gray-400 opacity-0 transition-opacity group-hover:opacity-100 dark:text-gray-500" />
            )}
          </span>
          <span className="mt-5 text-[13px] font-medium text-gray-500 dark:text-gray-400">
            {s.label}
          </span>
          <span className="mt-1 flex items-baseline gap-1.5">
            <span className="font-display text-[34px] font-bold leading-none tracking-[-0.035em] tabular-nums text-gray-900 dark:text-white">
              {loading ? (
                "-"
              ) : typeof s.value === "number" ? (
                <AnimatedNumber value={s.value} />
              ) : (
                s.value
              )}
            </span>
            {s.suffix && (
              <span className="text-sm font-semibold tabular-nums text-gray-400 dark:text-gray-500">
                {s.suffix}
              </span>
            )}
          </span>
          {s.caption && (
            <span className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
              {s.caption}
            </span>
          )}
        </>
      );
      const cls = "glass group flex flex-col items-start p-5 text-left";
      return s.onClick ? (
        <button
          key={s.label}
          type="button"
          onClick={s.onClick}
          className={`${cls} glass-hover`}
        >
          {body}
        </button>
      ) : (
        <div key={s.label} className={cls}>
          {body}
        </div>
      );
    })}
  </div>
);

/** The title row of a pane: title, a line under it, and an action. */
export const PaneHeader: React.FC<{
  title: React.ReactNode;
  caption?: React.ReactNode;
  action?: React.ReactNode;
  icon?: Icon;
  className?: string;
}> = ({ title, caption, action, icon: IconCmp, className = "mb-5" }) => (
  <div className={`flex flex-wrap items-start justify-between gap-3 ${className}`}>
    <div className="flex min-w-0 items-center gap-3">
      {IconCmp && (
        <span className="glass-icon">
          <IconCmp aria-hidden />
        </span>
      )}
      <div className="min-w-0">
        <h2 className="font-display text-[16px] font-bold leading-tight tracking-[-0.015em] text-gray-900 dark:text-gray-100">
          {title}
        </h2>
        {caption && (
          <p className="mt-0.5 text-[13px] text-gray-500 dark:text-gray-400">
            {caption}
          </p>
        )}
      </div>
    </div>
    {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
  </div>
);

/** A titled pane. */
export const OpenSection: React.FC<{
  title: React.ReactNode;
  caption?: React.ReactNode;
  action?: React.ReactNode;
  icon?: Icon;
  children: React.ReactNode;
  className?: string;
}> = ({ title, caption, action, icon, children, className = PANE }) => (
  <section className={className}>
    <PaneHeader title={title} caption={caption} action={action} icon={icon} />
    {children}
  </section>
);

/** The quiet text link used as a pane action. */
export const SectionLink: React.FC<{
  onClick: () => void;
  children: React.ReactNode;
}> = ({ onClick, children }) => (
  <button
    type="button"
    onClick={onClick}
    className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[13px] font-semibold text-brand-700 transition-colors hover:bg-[rgb(var(--brand-500)/0.08)] hover:text-brand-900 dark:text-brand-300 dark:hover:bg-white/5 dark:hover:text-white"
  >
    {children}
    <ArrowUpRightIcon className="h-3.5 w-3.5" />
  </button>
);

/**
 * A solid raised tile. Used outside the dashboard (the leave desk), where
 * panes are not glass.
 */
export const BENTO =
  "rounded-[20px] border border-[var(--border-default)] bg-[var(--surface-raised)] p-5 sm:p-6";
