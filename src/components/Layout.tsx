import React, { useState, useRef, useEffect, useMemo, Suspense } from "react";
import {
  Navigate,
  Link,
  useLocation,
  useNavigate,
  useOutlet,
} from "react-router-dom";

/**
 * The routed page, captured when its transition wrapper mounts.
 *
 * A plain <Outlet /> always renders the current location, so while the old
 * screen fades out its wrapper would already be rendering the new page: that
 * page mounts once inside the leaving wrapper, runs its effects (consuming
 * navigation state, opening pop-ups), then unmounts and mounts again in the
 * arriving one. Freezing the element per wrapper means each page mounts once.
 */
const FrozenOutlet: React.FC = () => {
  const outlet = useOutlet();
  const [frozen] = React.useState(outlet);
  return frozen;
};
import { useAuth } from "../context/AuthContext";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "./LanguageSwitcher";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import MobileTabBar from "./MobileTabBar";
import { MidnightRail, MidnightSidebar } from "./sidebar/MidnightSidebar";
import MidnightDrawer from "./sidebar/MidnightDrawer";
import MoreSheet from "./sidebar/MoreSheet";
import type { NavGroup, NavModel, PanelItem } from "./sidebar/navTypes";
import ThemeToggle from "./ThemeToggle";
import ThemeVariantMenu from "./ThemeVariantMenu";
import GetAppButton from "./pwa/GetAppButton";
import BrandedLoader from "./BrandedLoader";
import { RouteFallback } from "./skeletons/pages";
import AppLogo from "./AppLogo";
import GlobalSearch, { type SearchEntry } from "./header/GlobalSearch";
import ThemeModal from "./ThemeModal";
import VoiceNotificationToaster from "./voice/VoiceNotificationToaster";
import NexoraAssistant from "./assistant/NexoraAssistant";
import { TimeChangeProvider } from "../providers/TimeChangeProvider";
import { useNotifications } from "../hooks/useNotifications";
import { companyNameOf } from "../lib/company";
import { DUR, EASE, panelSpring, routeVariants } from "../lib/motion";
import {
  Squares2X2Icon,
  ClipboardDocumentListIcon,
  ClipboardDocumentCheckIcon,
  PlusCircleIcon,
  CalendarDaysIcon,
  ClockIcon,
  UserGroupIcon,
  IdentificationIcon,
  BuildingOffice2Icon,
  ShieldCheckIcon,
  ChartBarIcon,
  BellIcon,
  Cog6ToothIcon,
  SwatchIcon,
  Bars3Icon,
  PlusIcon,
  EllipsisHorizontalIcon,
  MegaphoneIcon,
  HomeIcon,
  HomeModernIcon,
  DocumentDuplicateIcon,
  NewspaperIcon,
  BanknotesIcon,
  CurrencyDollarIcon,
  PlayCircleIcon,
  DocumentTextIcon,
  ArchiveBoxIcon,
  ExclamationTriangleIcon,
  PencilSquareIcon,
} from "@heroicons/react/24/outline";
import "../styles/design-system.css";
import "../styles/midnight.css";

/**
 * Extra search terms per route, for the words people use that the page titles
 * do not contain. Keyed by href so it survives the titles being translated -
 * the nav labels come from i18n, these do not.
 */
const SEARCH_KEYWORDS: Record<string, string> = {
  "/": "home overview summary kpi",
  "/apply-leave": "request time off holiday vacation book",
  "/leaves": "requests approvals time off holiday",
  "/leave-calendar": "schedule month who is out",
  "/leave-policies": "allocation entitlement rules days",
  "/my-leave-activity": "my requests history balance",
  "/attendance": "punch clock in out hours present",
  "/attendance/late-time": "late arrivals tardy punctuality",
  "/attendance/time-changes":
    "time change correction check-in late request approve",
  "/work-from-home": "wfh remote home office",
  "/employees": "staff people team members roster invite manage",
  // "my team" stays searchable: these two screens were called that until
  // recently, and a search box that cannot find a page by the name it had
  // last week is how people conclude the page was removed.
  "/team": "staff people colleagues my team profiles directory",
  "/departments": "org structure divisions teams",
  "/payroll": "salary pay wages compensation",
  "/payroll/salaries": "salary structure ctc compensation",
  "/payroll/run": "process generate payslips run",
  "/payroll/payslips": "payslip salary slip payment",
  "/payroll/history": "past runs archive payroll",
  "/payroll/settings": "tax deductions allowances payroll config",
  "/document-studio": "letter offer contract certificate template hr docs",
  "/announcements": "news updates company post",
  "/employee-voice": "feedback idea complaint suggestion appreciation report",
  "/notifications": "alerts activity inbox",
  "/reports": "analytics export pdf excel insights",
  "/profile": "account me my details password",
  "/theme": "appearance colour dark mode language settings customize",
};

const Layout: React.FC = () => {
  const { user, logout, isAuthenticated, isLoading } = useAuth();
  // "nav" is preloaded at init, so these resolve without suspending.
  const { t } = useTranslation("nav");
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  // The tab bar's More opens its own sheet; the header's menu button opens
  // the drawer. Two doors, because they answer two questions: "what else is
  // there" and "where am I in the whole product".
  const [moreOpen, setMoreOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  // The one expanded section, or none. Opening a section closes the last one:
  // with several open at a time the panel grows past the height of the screen
  // and every section looks equally current, which is the opposite of what the
  // expansion is for.
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const globalSearchRef = useRef<HTMLInputElement>(null);
  const { unreadCount } = useNotifications({ limit: 12 });
  const reduceMotion = useReducedMotion();

  const isAdmin = user?.role === "admin";
  /** The signed-in user's company, as the API serialises it (a display name). */
  const companyName = companyNameOf(user);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        // The header field is the global search; it only exists on desktop.
        globalSearchRef.current?.focus();
        globalSearchRef.current?.select();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  // The drawer is an overlay, so the page behind it must not scroll - on iOS a
  // scrim without this lets a drag over the scrim scroll the page underneath,
  // and the drawer then closes onto a screen that has moved. Escape closes it
  // for anyone on a keyboard-attached tablet.
  useEffect(() => {
    if (!mobileOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [mobileOpen]);

  // Navigating from inside the drawer, from the tab bar, or with the back
  // gesture all end on a new screen; leaving the drawer open over it is never
  // what was meant.
  useEffect(() => {
    setMobileOpen(false);
    setMoreOpen(false);
  }, [location.pathname]);

  // Areas → each rail icon opens a panel listing its pages.
  const groups: NavGroup[] = useMemo(() => {
    if (isAdmin) {
      return [
        {
          key: "home",
          short: t("short.home"),
          label: t("groups.home"),
          icon: HomeIcon,
          items: [
            { name: t("items.dashboard"), href: "/", icon: Squares2X2Icon },
            {
              name: t("items.announcements"),
              href: "/announcements",
              icon: NewspaperIcon,
            },
            { name: t("items.reports"), href: "/reports", icon: ChartBarIcon },
            {
              name: t("items.notifications"),
              href: "/notifications",
              icon: BellIcon,
              badge: "notifications",
            },
          ],
        },
        {
          key: "leave",
          short: t("short.leave"),
          label: t("groups.leave"),
          icon: CalendarDaysIcon,
          items: [
            {
              name: t("items.leaveRequests"),
              href: "/leaves",
              icon: ClipboardDocumentListIcon,
            },
            {
              name: t("items.leaveCalendar"),
              href: "/leave-calendar",
              icon: CalendarDaysIcon,
            },
          ],
        },
        {
          key: "team",
          short: t("short.team"),
          label: t("groups.team"),
          icon: UserGroupIcon,
          items: [
            { name: t("items.myTeam"), href: "/team", icon: UserGroupIcon },
            {
              name: t("items.employees"),
              href: "/employees",
              icon: IdentificationIcon,
            },
            {
              name: t("items.departments"),
              href: "/departments",
              icon: BuildingOffice2Icon,
            },
            {
              name: t("items.leavePolicies"),
              href: "/leave-policies",
              icon: ShieldCheckIcon,
            },
          ],
        },
        {
          key: "attendance",
          short: t("short.attendance"),
          label: t("groups.attendance"),
          icon: ClockIcon,
          items: [
            {
              name: t("items.attendance"),
              href: "/attendance",
              icon: ClockIcon,
              exact: true,
            },
            {
              name: t("items.lateTime"),
              href: "/attendance/late-time",
              icon: ExclamationTriangleIcon,
            },
            {
              name: t("items.timeChanges"),
              href: "/attendance/time-changes",
              icon: PencilSquareIcon,
            },
          ],
        },
        {
          // Its own area rather than a page under Leave: remote days are
          // reviewed and tracked daily, and a leave type they are not.
          key: "wfh",
          short: t("short.workFromHome"),
          label: t("groups.workFromHome"),
          icon: HomeModernIcon,
          items: [
            {
              name: t("items.wfhRequests"),
              href: "/work-from-home",
              icon: HomeModernIcon,
            },
          ],
        },
        {
          key: "payroll",
          short: t("short.payroll"),
          label: t("groups.payroll"),
          icon: BanknotesIcon,
          items: [
            {
              name: t("items.payrollDashboard"),
              href: "/payroll",
              icon: Squares2X2Icon,
              exact: true,
            },
            {
              name: t("items.employeeSalaries"),
              href: "/payroll/salaries",
              icon: CurrencyDollarIcon,
            },
            {
              name: t("items.runPayroll"),
              href: "/payroll/run",
              icon: PlayCircleIcon,
            },
            {
              name: t("items.payslips"),
              href: "/payroll/payslips",
              icon: DocumentTextIcon,
            },
            {
              name: t("items.payrollHistory"),
              href: "/payroll/history",
              icon: ArchiveBoxIcon,
            },
            {
              name: t("items.payrollSettings"),
              href: "/payroll/settings",
              icon: Cog6ToothIcon,
            },
          ],
        },
        {
          key: "documents",
          short: t("short.documents"),
          label: t("groups.documents"),
          icon: DocumentDuplicateIcon,
          items: [
            {
              name: t("items.documentStudio"),
              href: "/document-studio",
              icon: DocumentDuplicateIcon,
            },
          ],
        },
        {
          key: "voice",
          short: t("short.voice"),
          label: t("groups.voice"),
          icon: MegaphoneIcon,
          items: [
            {
              name: t("items.employeeVoice"),
              href: "/employee-voice",
              icon: MegaphoneIcon,
            },
          ],
        },
        {
          key: "settings",
          short: t("short.settings"),
          label: t("groups.settings"),
          icon: Cog6ToothIcon,
          items: [
            {
              name: t("items.profileSettings"),
              href: "/profile",
              icon: Cog6ToothIcon,
            },
            { name: t("items.theme"), href: "/theme", icon: SwatchIcon },
          ],
        },
      ];
    }
    return [
      {
        key: "home",
        short: t("short.home"),
        label: t("groups.home"),
        icon: HomeIcon,
        items: [
          { name: t("items.dashboard"), href: "/", icon: Squares2X2Icon },
          {
            name: t("items.announcements"),
            href: "/announcements",
            icon: NewspaperIcon,
          },
          {
            name: t("items.notifications"),
            href: "/notifications",
            icon: BellIcon,
            badge: "notifications",
          },
        ],
      },
      {
        key: "leave",
        short: t("short.leave"),
        label: t("groups.leave"),
        icon: CalendarDaysIcon,
        items: [
          {
            name: t("items.leaveRequests"),
            href: "/leaves",
            icon: ClipboardDocumentListIcon,
          },
          {
            name: t("items.applyLeave"),
            href: "/apply-leave",
            icon: PlusCircleIcon,
          },
          {
            name: t("items.leaveCalendar"),
            href: "/leave-calendar",
            icon: CalendarDaysIcon,
          },
          {
            name: t("items.myLeaveActivity"),
            href: "/my-leave-activity",
            icon: ClipboardDocumentCheckIcon,
          },
        ],
      },
      {
        key: "attendance",
        short: t("short.attendance"),
        label: t("groups.attendance"),
        icon: ClockIcon,
        items: [
          {
            name: t("items.attendance"),
            href: "/attendance",
            icon: ClockIcon,
            exact: true,
          },
          {
            name: t("items.lateTime"),
            href: "/attendance/late-time",
            icon: ExclamationTriangleIcon,
          },
          {
            name: t("items.timeChanges"),
            href: "/attendance/time-changes",
            icon: PencilSquareIcon,
          },
        ],
      },
      {
        key: "wfh",
        short: t("short.workFromHome"),
        label: t("groups.workFromHome"),
        icon: HomeModernIcon,
        items: [
          {
            name: t("items.workFromHome"),
            href: "/work-from-home",
            icon: HomeModernIcon,
          },
        ],
      },
      {
        key: "voice",
        short: t("short.voice"),
        label: t("groups.voice"),
        icon: MegaphoneIcon,
        items: [
          {
            name: t("items.employeeVoice"),
            href: "/employee-voice",
            icon: MegaphoneIcon,
          },
        ],
      },
      {
        key: "settings",
        short: t("short.settings"),
        label: t("groups.settings"),
        icon: Cog6ToothIcon,
        items: [
          {
            name: t("items.profileSettings"),
            href: "/profile",
            icon: Cog6ToothIcon,
          },
          { name: t("items.theme"), href: "/theme", icon: SwatchIcon },
        ],
      },
    ];
    // `t` is a dependency: its identity changes when the language changes, and
    // without it every label here would stay frozen in the language that was
    // active when the sidebar first mounted.
  }, [isAdmin, t]);

  const isActive = (path: string, exact = false) => {
    if (path === "/" || exact) return location.pathname === path;
    return location.pathname.startsWith(path);
  };

  const itemActive = (it: PanelItem) => isActive(it.href, it.exact);

  // The active area = the group that owns the current route. Sub-routes count
  // here (unlike the per-item check) so /payroll/run still highlights Payroll.
  const activeGroup =
    groups.find((g) => g.items.some((i) => isActive(i.href))) ?? groups[0];

  // The specific page within that group, used as the mobile app-bar title.
  // Falls back to the group label for routes with no exact item match.
  const activeItem = activeGroup.items.find((i) => itemActive(i));

  const toggleGroup = (key: string) =>
    setOpenGroup((prev) => (prev === key ? null : key));

  // The section owning the current route is the open one. This covers the
  // first paint, a deep link, and arriving from anywhere that is not the panel
  // itself (a search result, the bottom tab bar, a link inside a page) - in all
  // of those the panel would otherwise show a highlighted section header with
  // its pages folded away under it, and leave the section you came from hanging
  // open behind it.
  useEffect(() => {
    setOpenGroup(activeGroup.key);
  }, [activeGroup.key]);

  // The bar holds three groups plus "More". Slicing the live `groups` array
  // (rather than hardcoding keys) keeps role-based groups respected: an
  // employee who never sees Payroll simply gets a different three.
  const tabGroups = groups.slice(0, 3);
  // "More" is highlighted when the current screen lives in one of the groups
  // the bar does not show, so the bar never looks like nothing is selected.
  const moreHasActive = !tabGroups.some((g) => g.key === activeGroup.key);

  const tabItems = [
    ...tabGroups.map((g) => ({
      key: g.key,
      label: g.short,
      icon: g.icon,
      badge:
        g.items.some((i) => i.badge === "notifications") && unreadCount > 0
          ? unreadCount > 9
            ? "9+"
            : String(unreadCount)
          : null,
      active: g.key === activeGroup.key,
      onClick: () => navigate(g.items[0].href),
    })),
    {
      key: "__more",
      label: t("actions.more"),
      icon: EllipsisHorizontalIcon,
      badge: null,
      active: moreOpen || moreHasActive,
      onClick: () => setMoreOpen(true),
    },
  ];

  /**
   * What the header's search can find.
   *
   * Built from the same `groups` the rail and panel are built from, so a page
   * added to the navigation is searchable the moment it appears - there is no
   * second list to keep in step.
   *
   * `SEARCH_KEYWORDS` covers the gap between what a page is called and what
   * somebody types looking for it. "Salary" is not in the word "Payroll" and
   * "wfh" is not in "Work From Home", but both are what people search for.
   */
  const searchEntries: SearchEntry[] = useMemo(
    () =>
      groups.flatMap((g) =>
        g.items.map((i) => ({
          name: i.name,
          href: i.href,
          icon: i.icon,
          group: g.label,
          keywords: SEARCH_KEYWORDS[i.href],
        })),
      ),
    [groups],
  );

  // Global search across all pages.
  const searchResults: PanelItem[] = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return groups
      .flatMap((g) => g.items)
      .filter((i) => i.name.toLowerCase().includes(q));
  }, [query, groups]);

  if (isLoading) return <BrandedLoader message="Preparing your workspace..." />;
  if (!isAuthenticated) {
    // The bare root URL is the public front door - send anonymous visitors to
    // the marketing site instead of straight to the login form. Deep links
    // into the app (e.g. /leaves) still redirect to /login as before, so the
    // post-login redirect-back behavior is unaffected.
    return (
      <Navigate
        to={location.pathname === "/" ? "/landing" : "/login"}
        replace
      />
    );
  }

  const roleLabel =
    user?.position ||
    (isAdmin ? t("header.administrator") : t("header.employee"));

  const leftOffset = collapsed ? "lg:left-20" : "lg:left-[17.5rem]";
  const mainOffset = collapsed ? "lg:ml-20" : "lg:ml-[17.5rem]";

  const badgeFor = (it: PanelItem) =>
    it.badge === "notifications" && unreadCount > 0
      ? unreadCount > 9
        ? "9+"
        : String(unreadCount)
      : null;

  // The accordion carries the sections a person works in. Notifications and
  // the settings pair are pinned to the foot of the panel instead: they are
  // reached from everywhere, they are never what somebody is "working in",
  // and a two-item group that existed only to hold them made Settings read as
  // a place like Payroll.
  const navGroups = groups
    .filter((g) => g.key !== "settings")
    .map((g) => ({
      ...g,
      items: g.items.filter((i) => i.badge !== "notifications"),
    }));

  // Eight collapsed section headers in an undifferentiated column is a list to
  // be read top to bottom every time. These three bands are what turn it into
  // a map: somebody looking for Payroll looks in Operations, not at item six.
  // Bands with nothing in them (an employee has no Payroll) do not render.
  // A group listed in no band is not drawn in the sidebar at all, so every
  // new group key needs a place here.
  const navBands = [
    { key: "workspace", label: t("bands.workspace"), keys: ["home"] },
    {
      key: "people",
      label: t("bands.people"),
      keys: ["leave", "team", "attendance", "wfh"],
    },
    {
      key: "operations",
      label: t("bands.operations"),
      keys: ["payroll", "documents", "voice"],
    },
  ]
    .map((band) => ({
      ...band,
      groups: navGroups.filter((g) => band.keys.includes(g.key)),
    }))
    .filter((band) => band.groups.length > 0);

  const navModel: NavModel = {
    groups,
    bands: navBands,
    activeGroupKey: activeGroup.key,
    isItemActive: itemActive,
    badgeFor,
    unreadCount,
  };
  const person = {
    name: user?.name,
    picture: user?.profilePicture,
    role: roleLabel,
    company: companyName || undefined,
  };

  return (
    <TimeChangeProvider>
      <div className="min-h-screen">
        <VoiceNotificationToaster />
        {/* In-app guide. Mounted here so it exists on every authenticated
          screen and never on the public marketing or auth pages. */}
        <NexoraAssistant />
        <ThemeModal open={themeOpen} onClose={() => setThemeOpen(false)} />

        {/* ============ Desktop sidebar ============ */}
        {/* One solid panel rather than a rail plus a second pane. The two-pane
          version only ever showed the pages of the area you were already in,
          so reaching anything else was a click to switch rail icons and then a
          click to pick the page. Sections expand in place here: every area in
          the product is on screen at once, and the one you are in is the one
          that is open. */}
        {/* The frame carries the glass, not the panel inside it, so the width
          animation reads as the pane narrowing rather than as its contents
          sliding off a blank strip. */}
        <div
          className={`mp-glass fixed inset-y-0 left-0 z-40 hidden overflow-hidden transition-[width] duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] lg:block ${
            collapsed ? "w-20" : "w-[17.5rem]"
          }`}
        >
          <div aria-hidden className="mp-glass-blur" />
          {/* The inner panel keeps its full width while the frame narrows -
            without that, every label re-wraps on each frame of the collapse,
            which is both expensive and visibly wrong. */}
          <div className={collapsed ? "h-full w-20" : "h-full w-[17.5rem]"}>
            {collapsed ? (
              <MidnightRail
                model={navModel}
                person={person}
                onLogout={logout}
                onExpand={(key) => {
                  setCollapsed(false);
                  setQuery("");
                  if (key) setOpenGroup(key);
                }}
              />
            ) : (
              <MidnightSidebar
                model={navModel}
                person={person}
                openGroup={openGroup}
                onToggleGroup={toggleGroup}
                onCollapse={() => setCollapsed(true)}
                onLogout={logout}
              />
            )}
          </div>
        </div>

        {/* ============ Mobile drawer ============ */}
        {/* Mounted only while open, and animated in and out together with its
          scrim. Keeping the panel in the tree permanently left its search field
          and every nav link in the tab order behind the page.

          It drags: a leftward flick past a third of the width, or thrown
          quickly, dismisses it. That is the gesture people already use to put a
          drawer away, and having it do nothing is what makes a web app feel
          like a web app. */}
        <AnimatePresence>
          {mobileOpen && (
            <div className="fixed inset-0 z-[90] lg:hidden">
              <motion.div
                className="absolute inset-0 bg-[var(--overlay-scrim)] backdrop-blur-[2px]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: DUR.base }}
                onClick={() => setMobileOpen(false)}
              />
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-label={t("brand.name")}
                initial={reduceMotion ? { opacity: 0 } : { x: "-100%" }}
                animate={
                  reduceMotion
                    ? { opacity: 1 }
                    : { x: 0, transition: panelSpring }
                }
                exit={
                  reduceMotion
                    ? { opacity: 0 }
                    : {
                        x: "-100%",
                        transition: { duration: DUR.base, ease: EASE.in },
                      }
                }
                drag={reduceMotion ? false : "x"}
                dragDirectionLock
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={{ left: 0.4, right: 0 }}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -70 || info.velocity.x < -450) {
                    setMobileOpen(false);
                  }
                }}
                /* 17.5rem is 87% of a 320px screen. Capping at 86vw keeps a strip
                 of the page visible, which is what tells you the drawer is over
                 the page rather than a new screen. */
                className="absolute inset-y-0 left-0 flex w-[min(18.5rem,84vw)] touch-pan-y"
              >
                <MidnightDrawer
                  model={navModel}
                  person={person}
                  openGroup={openGroup}
                  onToggleGroup={toggleGroup}
                  query={query}
                  onQuery={setQuery}
                  results={searchResults}
                  onClose={() => setMobileOpen(false)}
                  onLogout={logout}
                />
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* ============ Mobile header ============ */}
        {/* Title-first, like a native app bar: the current screen is what a user
          needs to see, not the brand on every page. The brand mark stays as a
          compact home affordance. Icon buttons are 44px hit areas (negative
          margins keep them visually aligned), and the bar reserves the iOS
          status-bar inset so it is not drawn under the clock. */}
        <header className="shell-bar fixed left-0 right-0 top-0 z-30 border-b px-safe pt-safe lg:hidden">
          <div className="flex h-14 items-center gap-1 px-2">
            <Link
              to="/"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full active:bg-black/5 dark:active:bg-white/10"
              aria-label={t("brand.name")}
            >
              <AppLogo size={26} />
            </Link>

            <h1 className="min-w-0 flex-1 truncate text-[17px] font-semibold tracking-tight text-gray-900 dark:text-gray-100">
              {activeItem?.name || activeGroup.label}
            </h1>

            {/* Two controls, not five. Five 44px targets plus the logo is 300px
              of a 320px screen, which squeezes the screen title - the one
              thing the bar exists to tell you - down to a few characters and
              leaves nothing to aim between the buttons. Language and
              notifications are reachable from the drawer, so the bar keeps
              only appearance, which is changed often enough and from any
              screen, and the way to everything else. */}
            <div className="flex shrink-0 items-center gap-0.5">
              <ThemeToggle size="md" />
              {/* Renders nothing once installed. Icon-only: the mobile header
                has to hold at 320px. */}
              <GetAppButton compact className="!px-2.5 !py-2" />
              <button
                onClick={() => setMobileOpen(true)}
                className="flex h-11 w-11 items-center justify-center rounded-full text-gray-600 active:bg-black/5 dark:text-gray-300 dark:active:bg-white/10"
                aria-label={t("actions.openMenu")}
              >
                <Bars3Icon className="h-6 w-6" />
              </button>
            </div>
          </div>
        </header>

        {/* ============ Desktop header ============ */}
        {/* Search leads, utilities trail. The bar carries no greeting and no
          account block: both restate what the sidebar's account card already
          shows, on every screen, forever. The space goes to the one control
          that earns permanent residence - a field that reaches every page in
          the product. */}
        <header
          className={`shell-bar fixed right-0 top-0 z-30 hidden h-16 items-center gap-4 border-b px-6 transition-[left] duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] lg:flex ${leftOffset}`}
        >
          <GlobalSearch
            entries={searchEntries}
            inputRef={globalSearchRef}
            className="w-full max-w-sm xl:max-w-md"
          />

          {/* One gap for the whole cluster, so the utilities read as a set
            rather than as three unrelated buttons. */}
          <div className="ml-auto flex shrink-0 items-center gap-1">
            {/* Renders nothing once installed, or where the browser cannot
              install at all. */}
            <GetAppButton />
            <LanguageSwitcher />
            <ThemeVariantMenu />
            <ThemeToggle />
          </div>
        </header>

        {/* ============ Mobile bottom tabs ============ */}
        {/* Applying for leave is the single most frequent action in the product
          and previously sat two taps deep inside the Leave group. Promoting it
          to the bar's centre action is what the elevated button is for. */}
        <MoreSheet
          open={moreOpen}
          onClose={() => setMoreOpen(false)}
          model={navModel}
          tabGroupKeys={tabGroups.map((g) => g.key)}
          onOpenTheme={() => setThemeOpen(true)}
          onLogout={logout}
        />
        <MobileTabBar
          items={tabItems}
          center={{
            label: t("items.applyLeave"),
            icon: PlusIcon,
            onClick: () => navigate("/apply-leave"),
          }}
        />

        {/* ============ Main content ============ */}
        {/* pt matches the 56px mobile app bar (64px from lg up). The bottom pad
          clears the tab bar plus the iOS home indicator, so the last row of a
          list is never trapped underneath it. */}
        <main
          className={`min-h-[100dvh] pt-[calc(var(--app-bar-h)+var(--safe-top))] transition-[margin] duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] lg:pt-16 ${mainOffset}`}
        >
          <div className="px-[max(0.75rem,var(--safe-left))] py-4 pb-[calc(var(--tab-bar-h)+1rem+var(--safe-bottom))] sm:px-4 lg:p-8 lg:pb-8">
            <div className="mx-auto max-w-7xl">
              {/* The screen leaves before the next one arrives. `mode="wait"` is
                the whole reason this reads as navigation rather than as a
                repaint: two dashboards cross-dissolving through each other is
                legible on a phone and unreadable at 1600px, where the eye has
                nowhere to settle while both are half-present.

                The exit is a bare fade lasting a tenth of a second. The screen
                being left is already irrelevant, and giving it the same weight
                as the arrival would double how long every navigation feels -
                see `routeVariants`. */}
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={location.pathname}
                  variants={routeVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                >
                  {/* Routes are lazily loaded (see App.tsx). Keeping the boundary
                    here means only the content area swaps to a skeleton - the
                    rail, panel and header never unmount during navigation. */}
                  <Suspense fallback={<RouteFallback />}>
                    <FrozenOutlet />
                  </Suspense>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </main>
      </div>
    </TimeChangeProvider>
  );
};

export default Layout;
