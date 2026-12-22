import React from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronDownIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import { DUR, EASE } from "../../lib/motion";
import type { NavGroup, NavModel, PanelItem } from "./navTypes";

/**
 * The active page's pill. One shared layout id per surface, so moving between
 * pages slides the pill to the new row instead of blinking it in place.
 */
const Pill: React.FC = () => {
  const reduce = useReducedMotion();
  return (
    <>
      <motion.span
        layoutId={reduce ? undefined : "mp-pill"}
        transition={{ type: "spring", stiffness: 520, damping: 42 }}
        className="mp-pill"
        aria-hidden="true"
      />
      <span className="mp-go" aria-hidden="true">
        <ChevronRightIcon className="h-3 w-3" strokeWidth={2.6} />
      </span>
    </>
  );
};

interface LeafRowProps {
  item: PanelItem;
  model: NavModel;
  onNavigate?: () => void;
  /** Draw the section's icon instead of the page's (top-level single-page rows). */
  icon?: PanelItem["icon"];
  label?: string;
}

export const LeafRow: React.FC<LeafRowProps> = ({ item, model, onNavigate, icon, label }) => {
  const active = model.isItemActive(item);
  const badge = model.badgeFor(item);
  const Icon = icon ?? item.icon;
  return (
    <Link
      to={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`mp-row ${active ? "is-active" : ""}`}
    >
      {active && <Pill />}
      <span className="mp-ic">
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <span className="min-w-0 flex-1 truncate">{label ?? item.name}</span>
      {badge && <span className="mp-badge">{badge}</span>}
    </Link>
  );
};

interface GroupRowProps {
  group: NavGroup;
  model: NavModel;
  open: boolean;
  onToggle: () => void;
  onNavigate?: () => void;
  /** "kids": sub-pages in a tinted box (desktop). "track": a node line (drawer). */
  variant: "kids" | "track";
}

/**
 * A section. A section with one page is that page - a row with a chevron that
 * opened a list of one would be a click that does nothing new - so it draws
 * as a link carrying the section's name and icon.
 */
export const GroupRow: React.FC<GroupRowProps> = ({
  group,
  model,
  open,
  onToggle,
  onNavigate,
  variant,
}) => {
  const reduce = useReducedMotion();

  if (group.items.length === 1) {
    return (
      <LeafRow
        item={group.items[0]}
        model={model}
        onNavigate={onNavigate}
        icon={group.icon}
        label={group.label}
      />
    );
  }

  const current = model.activeGroupKey === group.key;
  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={`mp-row ${current ? "is-current" : ""}`}
      >
        <span className="mp-ic">
          <group.icon className="h-[18px] w-[18px]" />
        </span>
        <span className="min-w-0 flex-1 truncate">{group.label}</span>
        <ChevronDownIcon
          className="mp-chev h-4 w-4 flex-none"
          style={{ transform: open ? "rotate(180deg)" : undefined }}
        />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
            transition={reduce ? { duration: 0 } : { duration: DUR.base, ease: EASE.out }}
          >
            <div className={variant === "kids" ? "mp-kids" : "mp-track"}>
              {/* The sub-pages slide in one after another as the section opens. */}
              {group.items.map((it, i) => (
                <motion.div
                  key={it.href}
                  initial={reduce ? false : { opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: DUR.base, ease: EASE.out, delay: 0.05 + i * 0.045 }}
                >
                  <LeafRow item={it} model={model} onNavigate={onNavigate} />
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
