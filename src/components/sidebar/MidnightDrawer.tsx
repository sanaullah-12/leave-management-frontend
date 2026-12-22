import React from "react";
import { Link } from "react-router-dom";
import { LayoutGroup } from "framer-motion";
import { useTranslation } from "react-i18next";
import {
  ArrowRightOnRectangleIcon,
  BellIcon,
  ChevronRightIcon,
  LanguageIcon,
  MagnifyingGlassIcon,
  MoonIcon,
  SunIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import AppLogo from "../AppLogo";
import { StafhiveWordmark } from "../StafhiveMark";
import Avatar from "../Avatar";
import { useTheme } from "../../context/ThemeContext";
import { useLocale } from "../../i18n/LocaleProvider";
import { GroupRow, LeafRow } from "./MidnightRows";
import type { NavModel, PanelItem } from "./navTypes";

interface MidnightDrawerProps {
  model: NavModel;
  person: { name?: string; picture?: string; role: string; company?: string };
  openGroup: string | null;
  onToggleGroup: (key: string) => void;
  query: string;
  onQuery: (q: string) => void;
  results: PanelItem[];
  onClose: () => void;
  onLogout: () => void;
}

/**
 * Midnight Pill on a phone. The same dark panel and pill as the desktop
 * sidebar, rebuilt for a thumb: an ID card at the top that is the way to your
 * profile, sub-pages hanging off a track of nodes, and the four things people
 * reach for from anywhere as big controls at the bottom.
 */
const MidnightDrawer: React.FC<MidnightDrawerProps> = ({
  model,
  person,
  openGroup,
  onToggleGroup,
  query,
  onQuery,
  results,
  onClose,
  onLogout,
}) => {
  const { t } = useTranslation("nav");
  const { isDark, toggleTheme } = useTheme();
  const { language } = useLocale();

  return (
    <LayoutGroup id="mp-drawer">
      <div
        className="mp-panel mp-drawer-bg relative flex h-full w-full flex-col rounded-r-[28px] pb-safe pt-safe"

      >
        {/* Brand + close */}
        <div className="flex items-center gap-3 px-4 pt-4">
          <span className="mp-tile-logo grid h-10 w-10 shrink-0 place-items-center rounded-[14px]">
            <AppLogo size={26} tone="auto" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="leading-tight">
              <StafhiveWordmark tone="auto" size={17} />
            </div>
            <p className="truncate text-[11px] leading-tight" style={{ color: "var(--mp-muted)" }}>
              {person.company || t("brand.tagline")}
            </p>
          </div>
          <button type="button" onClick={onClose} className="mp-iconbtn h-10 w-10 shrink-0" aria-label={t("actions.closeMenu")}>
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>

        {/* ID card */}
        <div className="px-4 pt-4">
          <Link to="/profile" onClick={onClose} className="mp-idcard flex items-center gap-3">
            <span className="mp-ring shrink-0">
              <Avatar src={person.picture} name={person.name} size="md" />
            </span>
            <span className="relative z-[1] min-w-0 flex-1">
              <span className="block truncate text-[15px] font-semibold leading-tight text-white">{person.name}</span>
              <span className="mt-0.5 block truncate text-[12px] leading-tight text-white/75">{person.role}</span>
            </span>
            <span className="relative z-[1] grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/15 text-white">
              <ChevronRightIcon className="h-4 w-4" strokeWidth={2.4} />
            </span>
          </Link>
        </div>

        {/* Search */}
        <div className="px-4 pt-3">
          <label className="mp-find flex h-11 items-center gap-2 rounded-2xl px-3.5">
            <MagnifyingGlassIcon className="h-4 w-4 shrink-0" style={{ color: "var(--mp-muted)" }} />
            <input
              value={query}
              onChange={(e) => onQuery(e.target.value)}
              autoComplete="off"
              name="drawer-search"
              placeholder={t("search.placeholder")}
              style={{ color: "var(--mp-fg-strong)" }}
              className="h-full min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-[color:var(--mp-faint)]"
            />
            {query && (
              <button type="button" onClick={() => onQuery("")} className="mp-iconbtn h-7 w-7" aria-label={t("search.clear")}>
                <XMarkIcon className="h-4 w-4" />
              </button>
            )}
          </label>
        </div>

        {/* Sections */}
        <nav className="mp-scroll mt-1 min-h-0 flex-1 pl-3">
          <div className="pb-3 pr-3">
            {query ? (
              results.length ? (
                <div className="space-y-0.5 pt-3">
                  {results.map((it) => (
                    <LeafRow key={it.href} item={it} model={model} onNavigate={onClose} />
                  ))}
                </div>
              ) : (
                <p className="px-3 py-6 text-center text-sm" style={{ color: "var(--mp-muted)" }}>
                  {t("search.noResults", { query })}
                </p>
              )
            ) : (
              model.bands.map((band) => (
                <div key={band.key}>
                  <p className="mp-band">{band.label}</p>
                  <div className="space-y-0.5">
                    {band.groups.map((g) => (
                      <GroupRow
                        key={g.key}
                        group={g}
                        model={model}
                        variant="track"
                        open={openGroup === g.key}
                        onToggle={() => onToggleGroup(g.key)}
                        onNavigate={onClose}
                      />
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </nav>

        {/* Controls */}
        <div className="grid grid-cols-4 gap-2 border-t px-4 pb-3 pt-3" style={{ borderColor: "var(--mp-line)" }}>
          <button type="button" onClick={toggleTheme} className={`mp-ctl ${isDark ? "" : "is-on"}`} aria-pressed={!isDark}>
            {isDark ? <MoonIcon className="h-5 w-5" /> : <SunIcon className="h-5 w-5" />}
            <span className="max-w-full truncate px-1">{t("items.theme")}</span>
          </button>
          <Link to="/theme" onClick={onClose} className="mp-ctl">
            <LanguageIcon className="h-5 w-5" />
            <span className="font-mono text-[10.5px] uppercase">{language}</span>
          </Link>
          <Link to="/notifications" onClick={onClose} className="mp-ctl relative">
            <BellIcon className="h-5 w-5" />
            <span className="max-w-full truncate px-1">{t("sheet.alerts")}</span>
            {model.unreadCount > 0 && <span className="mp-dot" style={{ top: 8, right: 14 }} />}
          </Link>
          <button type="button" onClick={onLogout} className="mp-ctl is-danger">
            <ArrowRightOnRectangleIcon className="h-5 w-5" />
            <span className="max-w-full truncate px-1">{t("actions.logout")}</span>
          </button>
        </div>
      </div>
    </LayoutGroup>
  );
};

export default MidnightDrawer;
