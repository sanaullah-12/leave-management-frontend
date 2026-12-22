import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useTranslation } from "react-i18next";
import {
  ArrowRightIcon,
  ArrowRightOnRectangleIcon,
  CheckIcon,
  LanguageIcon,
  MagnifyingGlassIcon,
  PaintBrushIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { useLocale } from "../../i18n/LocaleProvider";
import { DUR, EASE, panelSpring } from "../../lib/motion";
import { GROUP_TINT, type NavGroup, type NavIcon, type NavModel, type PanelItem } from "./navTypes";

interface MoreSheetProps {
  open: boolean;
  onClose: () => void;
  model: NavModel;
  /** The groups the tab bar already shows; their sub-pages become jump chips. */
  tabGroupKeys: string[];
  onOpenTheme: () => void;
  onLogout: () => void;
}

type CardSize = "hero" | "wide" | "sq";

interface CardProps {
  to?: string;
  onClick?: () => void;
  icon: NavIcon;
  title: string;
  sub?: string;
  size: CardSize;
  tint: string;
  active?: boolean;
  badge?: string | null;
  full?: boolean;
}

/** A keycap card. Every card in the sheet is one of these at one of three sizes. */
const Card: React.FC<CardProps> = ({ to, onClick, icon: Icon, title, sub, size, tint, active, badge, full }) => {
  const cls = `mp-card is-${size} ${full ? "is-full" : ""} ${active ? "is-on" : ""}`;
  const body = (
    <>
      <span className="mp-card-clip" aria-hidden="true">
        <span className="mp-wm">
          <Icon />
        </span>
      </span>
      <span className="mp-card-ic">
        <Icon />
      </span>
      <span className="mp-card-txt min-w-0">
        <b className={size === "sq" ? "" : "truncate"}>{title}</b>
        {sub && size !== "sq" && <small className="truncate">{sub}</small>}
      </span>
      {size !== "sq" && (
        <span className="mp-card-go" aria-hidden="true">
          <ArrowRightIcon strokeWidth={2.4} />
        </span>
      )}
      <span className="mp-card-ok" aria-hidden="true">
        <CheckIcon strokeWidth={3} />
      </span>
      {badge && <span className="mp-card-num">{badge}</span>}
    </>
  );
  const style = { ["--tint" as string]: tint } as React.CSSProperties;
  return to ? (
    <Link to={to} onClick={onClick} className={cls} style={style} aria-current={active ? "page" : undefined}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={`${cls} text-left`} style={style}>
      {body}
    </button>
  );
};

/**
 * Bento for one area. One page is a full-width card, two are a pair, three or
 * more lead with a hero and set the rest as square keys - so each area has a
 * shape you learn, and the sheet is not a uniform grid of identical tiles.
 */
const sizesFor = (n: number): CardSize[] =>
  n === 1 ? ["wide"] : n === 2 ? ["wide", "wide"] : ["hero", ...Array<CardSize>(n - 1).fill("sq")];

/**
 * The tab bar's "More": everything the four tabs do not hold, as a dark sheet
 * that rises over the bar. The tab bar itself is untouched; this only replaces
 * what its More button opens.
 */
const MoreSheet: React.FC<MoreSheetProps> = ({ open, onClose, model, tabGroupKeys, onOpenTheme, onLogout }) => {
  const { t } = useTranslation("nav");
  const { language } = useLocale();
  const reduce = useReducedMotion();
  const [q, setQ] = useState("");

  useEffect(() => {
    if (!open) {
      setQ("");
      return;
    }
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const settings = model.groups.find((g) => g.key === "settings");
  const restGroups: NavGroup[] = model.groups.filter(
    (g) => !tabGroupKeys.includes(g.key) && g.key !== "settings"
  );
  // Pages inside the tabbed areas that the tab itself does not land on.
  const jumps: { item: PanelItem; tint: string }[] = model.groups
    .filter((g) => tabGroupKeys.includes(g.key))
    .flatMap((g) =>
      g.items
        .slice(1)
        .filter((item) => item.badge !== "notifications")
        .map((item) => ({ item, tint: GROUP_TINT[g.key] ?? "#9aa6bd" }))
    );

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return model.groups.flatMap((g) =>
      g.items
        .filter((i) => i.name.toLowerCase().includes(s) || g.label.toLowerCase().includes(s))
        .map((i) => ({ item: i, group: g }))
    );
  }, [q, model.groups]);

  const notifications = model.groups.flatMap((g) => g.items).find((i) => i.badge === "notifications");

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[90] lg:hidden">
          <motion.div
            className="absolute inset-0 bg-[var(--overlay-scrim)] backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: DUR.base }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={t("actions.more")}
            initial={reduce ? { opacity: 0 } : { y: "100%" }}
            animate={reduce ? { opacity: 1 } : { y: 0, transition: panelSpring }}
            exit={reduce ? { opacity: 0 } : { y: "100%", transition: { duration: DUR.base, ease: EASE.in } }}
            drag={reduce ? false : "y"}
            dragDirectionLock
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.5 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 90 || info.velocity.y > 500) onClose();
            }}
            className="mp-sheet absolute inset-x-0 bottom-0 flex max-h-[88dvh] flex-col rounded-t-[30px] px-safe"
          >
            {/* Grabber + title */}
            <div className="flex flex-col items-center pt-2.5">
              <span className="mp-grab" />
            </div>
            <div className="flex items-center gap-3 px-4 pb-1 pt-3">
              <h2 className="font-display min-w-0 flex-1 truncate text-[20px] font-bold tracking-[-0.02em] text-white">
                {t("actions.more")}
              </h2>
              <button type="button" onClick={onClose} className="mp-iconbtn h-10 w-10 bg-white/5" aria-label={t("actions.closeMenu")}>
                <XMarkIcon className="h-5 w-5" />
              </button>
            </div>

            <div className="px-4 pt-2">
              <label className="mp-find flex h-11 items-center gap-2 rounded-2xl px-3.5">
                <MagnifyingGlassIcon className="h-4 w-4 shrink-0" style={{ color: "var(--mp-muted)" }} />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  autoComplete="off"
                  name="more-search"
                  placeholder={t("search.placeholder")}
                  className="h-full min-w-0 flex-1 bg-transparent text-[15px] text-white outline-none placeholder:text-[color:var(--mp-faint)]"
                />
                {q && (
                  <button type="button" onClick={() => setQ("")} className="mp-iconbtn h-7 w-7" aria-label={t("search.clear")}>
                    <XMarkIcon className="h-4 w-4" />
                  </button>
                )}
              </label>
            </div>

            {/* Body. touch-pan-y + its own scroller so the drag-to-dismiss on
                the sheet does not fight scrolling the cards. */}
            <div className="scroll-pane min-h-0 flex-1 overflow-y-auto px-4 pb-[calc(1.25rem+var(--safe-bottom))]" onPointerDownCapture={(e) => e.stopPropagation()}>
              {q ? (
                results.length ? (
                  <div className="space-y-2 pt-4">
                    {results.map(({ item, group }) => {
                      const on = model.isItemActive(item);
                      return (
                        <Link
                          key={item.href}
                          to={item.href}
                          onClick={onClose}
                          className={`mp-result flex items-center gap-3 rounded-2xl p-2.5 ${on ? "is-on" : ""}`}
                        >
                          <span
                            className="mp-chip-ic grid h-9 w-9 shrink-0 place-items-center rounded-xl"
                            style={{ ["--tint" as string]: GROUP_TINT[group.key] ?? "#9aa6bd" }}
                          >
                            <item.icon className="h-[18px] w-[18px]" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[14px] font-semibold text-white">{item.name}</span>
                            <span className="block truncate text-[12px]" style={{ color: on ? "#fff" : "var(--mp-muted)" }}>
                              {group.label}
                            </span>
                          </span>
                          <ArrowRightIcon className="h-4 w-4 shrink-0 text-white/60" />
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  <p className="py-10 text-center text-sm" style={{ color: "var(--mp-muted)" }}>
                    {t("search.noResults", { query: q })}
                  </p>
                )
              ) : (
                <>
                  {jumps.length > 0 && (
                    <>
                      <p className="mp-label" style={{ ["--tint" as string]: "#3b6cf1" }}>
                        {t("sheet.jumpTo")}
                      </p>
                      <div className="mp-chips">
                        {jumps.map(({ item, tint }) => {
                          const on = model.isItemActive(item);
                          return (
                            <Link
                              key={item.href}
                              to={item.href}
                              onClick={onClose}
                              className={`mp-chip flex shrink-0 items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3.5 text-[13px] font-medium text-[#dfe5f0] ${on ? "is-on" : ""}`}
                              style={{ ["--tint" as string]: tint }}
                            >
                              <span className="mp-chip-ic grid h-7 w-7 place-items-center rounded-full">
                                <item.icon className="h-4 w-4" />
                              </span>
                              {item.name}
                            </Link>
                          );
                        })}
                      </div>
                    </>
                  )}

                  {restGroups.map((g) => {
                    const tint = GROUP_TINT[g.key] ?? "#9aa6bd";
                    const sizes = sizesFor(g.items.length);
                    return (
                      <section key={g.key}>
                        <p className="mp-label" style={{ ["--tint" as string]: tint }}>
                          {g.label}
                          {g.items.length > 1 && <i>{g.items.length}</i>}
                        </p>
                        <div className="mp-bento">
                          {g.items.map((it, i) => (
                            <Card
                              key={it.href}
                              to={it.href}
                              onClick={onClose}
                              icon={i === 0 && g.items.length > 2 ? g.icon : it.icon}
                              title={g.items.length === 1 ? g.label : it.name}
                              sub={sizes[i] === "hero" ? g.label : undefined}
                              size={sizes[i]}
                              full={g.items.length === 1}
                              tint={tint}
                              active={model.isItemActive(it)}
                              badge={model.badgeFor(it)}
                            />
                          ))}
                        </div>
                      </section>
                    );
                  })}

                  {/* Account */}
                  <p className="mp-label" style={{ ["--tint" as string]: GROUP_TINT.settings }}>
                    {t("sheet.account")}
                  </p>
                  <div className="mp-bento">
                    {settings?.items
                      .filter((it) => it.href !== "/theme")
                      .map((it) => (
                        <Card
                          key={it.href}
                          to={it.href}
                          onClick={onClose}
                          icon={it.icon}
                          title={it.name}
                          size="wide"
                          full
                          tint="#9aa6bd"
                          active={model.isItemActive(it)}
                        />
                      ))}
                    {notifications && (
                      <Card
                        to={notifications.href}
                        onClick={onClose}
                        icon={notifications.icon}
                        title={notifications.name}
                        size="wide"
                        full
                        tint={GROUP_TINT.home}
                        active={model.isItemActive(notifications)}
                        badge={model.badgeFor(notifications)}
                      />
                    )}
                    <Card
                      onClick={() => {
                        onClose();
                        onOpenTheme();
                      }}
                      icon={PaintBrushIcon}
                      title={t("items.theme")}
                      size="sq"
                      tint="#d86bff"
                    />
                    <Card
                      to="/theme"
                      onClick={onClose}
                      icon={LanguageIcon}
                      title={`${t("items.language")} · ${language.toUpperCase()}`}
                      size="sq"
                      tint="#00b8c4"
                    />
                    <Card
                      onClick={() => {
                        onClose();
                        onLogout();
                      }}
                      icon={ArrowRightOnRectangleIcon}
                      title={t("actions.logout")}
                      size="wide"
                      tint="#ff5d6c"
                    />
                  </div>
                </>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default MoreSheet;
