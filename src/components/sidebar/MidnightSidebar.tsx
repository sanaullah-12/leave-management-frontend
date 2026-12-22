import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LayoutGroup } from "framer-motion";
import { useTranslation } from "react-i18next";
import {
  ArrowRightOnRectangleIcon,
  BellIcon,
  ChevronDoubleLeftIcon,
  ChevronDoubleRightIcon,
  Cog6ToothIcon,
  PlusIcon,
} from "@heroicons/react/24/outline";
import AppLogo from "../AppLogo";
import { StafhiveWordmark } from "../StafhiveMark";
import Avatar from "../Avatar";
import { GroupRow } from "./MidnightRows";
import type { NavModel } from "./navTypes";

interface Person {
  name?: string;
  picture?: string;
  role: string;
  company?: string;
}

interface MidnightSidebarProps {
  model: NavModel;
  person: Person;
  openGroup: string | null;
  onToggleGroup: (key: string) => void;
  onCollapse: () => void;
  onLogout: () => void;
}

/**
 * Midnight Pill, expanded. A dark panel in both modes; the page you are on is
 * a solid brand pill with an arrow chip, kept inside the panel.
 */
export const MidnightSidebar: React.FC<MidnightSidebarProps> = ({
  model,
  person,
  openGroup,
  onToggleGroup,
  onCollapse,
  onLogout,
}) => {
  const { t } = useTranslation("nav");
  const navigate = useNavigate();

  return (
    <LayoutGroup id="mp-desktop">
      <div
        className="mp-panel relative flex h-full w-full flex-col"

      >
        {/* Brand */}
        <div className="flex items-center gap-3 px-4 pt-5">
          <Link
            to="/"
            className="mp-tile-logo grid h-10 w-10 shrink-0 place-items-center rounded-[14px]"
            title={t("brand.name")}
          >
            <AppLogo size={26} tone="auto" />
          </Link>
          <div className="min-w-0 flex-1">
            <div className="leading-tight">
              <StafhiveWordmark tone="auto" size={17} />
            </div>
            <p
              className="truncate text-[11px] leading-tight"
              style={{ color: "var(--mp-muted)" }}
              title={person.company || undefined}
            >
              {person.company || t("brand.tagline")}
            </p>
          </div>
          <button
            type="button"
            onClick={onCollapse}
            className="mp-iconbtn h-8 w-8 shrink-0"
            title={t("actions.collapse")}
            aria-label={t("actions.collapse")}
          >
            <ChevronDoubleLeftIcon className="h-4 w-4" />
          </button>
        </div>

        {/* Sections */}
        <nav className="mp-scroll mt-3 min-h-0 flex-1 pl-3">
          <div className="pb-2 pr-3">
            {model.bands.map((band, b) => (
              <div
                key={band.key}
                className="mp-enter"
                style={{ "--i": b } as React.CSSProperties}
              >
                <p className="mp-band">{band.label}</p>
                <div className="space-y-0.5">
                  {band.groups.map((g, i) => (
                    <div
                      key={g.key}
                      className="mp-enter"
                      style={{ "--i": b * 3 + i + 1 } as React.CSSProperties}
                    >
                    <GroupRow
                      key={g.key}
                      group={g}
                      model={model}
                      variant="kids"
                      open={openGroup === g.key}
                      onToggle={() => onToggleGroup(g.key)}
                    />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </nav>

        {/* Quick actions, then the account. */}
        <div className="border-t px-4 pb-4 pt-3" style={{ borderColor: "var(--mp-line)" }}>
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              className="mp-qa is-primary"
              onClick={() => navigate("/apply-leave")}
              title={t("items.applyLeave")}
              aria-label={t("items.applyLeave")}
            >
              <PlusIcon className="h-5 w-5" strokeWidth={2.2} />
            </button>
            <Link
              to="/notifications"
              className="mp-qa relative"
              title={t("items.notifications")}
              aria-label={t("items.notifications")}
            >
              <BellIcon className="h-5 w-5" />
              {model.unreadCount > 0 && <span className="mp-dot" style={{ top: 8, right: 8 }} />}
            </Link>
            <Link
              to="/profile"
              className="mp-qa"
              title={t("items.profileSettings")}
              aria-label={t("items.profileSettings")}
            >
              <Cog6ToothIcon className="h-5 w-5" />
            </Link>
          </div>

          <div className="mp-account flex items-center gap-3 rounded-2xl p-2.5">
            <Link to="/profile" className="relative shrink-0">
              <Avatar src={person.picture} name={person.name} size="sm" />
              <span
                className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 bg-emerald-400"
                style={{ borderColor: "var(--mp-bg)" }}
              />
            </Link>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold leading-tight" style={{ color: "var(--mp-fg-strong)" }}>{person.name}</p>
              <p className="truncate text-[11.5px] leading-tight" style={{ color: "var(--mp-muted)" }}>
                {person.role}
              </p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="mp-iconbtn h-8 w-8 shrink-0 hover:!text-[#ff8f9a]"
              title={t("actions.logout")}
              aria-label={t("actions.logout")}
            >
              <ArrowRightOnRectangleIcon className="h-[18px] w-[18px]" />
            </button>
          </div>
        </div>
      </div>
    </LayoutGroup>
  );
};

interface MidnightRailProps {
  model: NavModel;
  person: Person;
  onExpand: (groupKey?: string) => void;
  onLogout: () => void;
}

/**
 * Midnight Pill, collapsed: section icons with a tooltip on hover. The tip is
 * position:fixed so the rail's own scroller cannot clip it.
 */
export const MidnightRail: React.FC<MidnightRailProps> = ({ model, person, onExpand, onLogout }) => {
  const { t } = useTranslation("nav");
  const navigate = useNavigate();
  const [tip, setTip] = useState<{ label: string; top: number } | null>(null);

  const showTip = (label: string) => (e: React.SyntheticEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setTip({ label, top: r.top + r.height / 2 });
  };
  const tipProps = (label: string) => ({
    onMouseEnter: showTip(label),
    onFocus: showTip(label),
    onMouseLeave: () => setTip(null),
    onBlur: () => setTip(null),
    "aria-label": label,
  });

  const navGroups = model.bands.flatMap((b) => b.groups);

  return (
    <div className="mp-panel relative flex h-full w-20 flex-col items-center">
      <Link to="/" className="mp-tile-logo mt-5 grid h-10 w-10 place-items-center rounded-[14px]" {...tipProps(t("brand.name"))}>
        <AppLogo size={26} tone="auto" />
      </Link>
      <button
        type="button"
        onClick={() => onExpand()}
        className="mp-iconbtn mt-3 h-9 w-9"
        {...tipProps(t("actions.expand"))}
      >
        <ChevronDoubleRightIcon className="h-4 w-4" />
      </button>

      <nav className="scroll-pane mt-3 flex min-h-0 w-full flex-1 flex-col items-center gap-1.5 px-2 py-1">
        {navGroups.map((g) => {
          const active = model.activeGroupKey === g.key;
          return (
            <button
              key={g.key}
              type="button"
              onClick={() => {
                if (g.items.length === 1) navigate(g.items[0].href);
                else onExpand(g.key);
              }}
              className={`mp-crow ${active ? "is-active" : ""}`}
              aria-current={active ? "page" : undefined}
              {...tipProps(g.label)}
            >
              <g.icon className="h-[21px] w-[21px]" />
            </button>
          );
        })}
      </nav>

      <div className="flex w-full flex-col items-center gap-1.5 border-t py-3" style={{ borderColor: "var(--mp-line)" }}>
        <Link to="/notifications" className="mp-crow" {...tipProps(t("items.notifications"))}>
          <BellIcon className="h-[21px] w-[21px]" />
          {model.unreadCount > 0 && <span className="mp-dot" />}
        </Link>
        <Link to="/profile" className="relative my-1" {...tipProps(person.name || t("items.profileSettings"))}>
          <Avatar src={person.picture} name={person.name} size="sm" />
          <span
            className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 bg-emerald-400"
            style={{ borderColor: "var(--mp-bg)" }}
          />
        </Link>
        <button type="button" onClick={onLogout} className="mp-iconbtn h-9 w-9 hover:!text-[#ff8f9a]" {...tipProps(t("actions.logout"))}>
          <ArrowRightOnRectangleIcon className="h-5 w-5" />
        </button>
      </div>

      {tip && (
        <div className="mp-tip" style={{ top: tip.top, left: 92 }} role="tooltip">
          {tip.label}
        </div>
      )}
    </div>
  );
};
