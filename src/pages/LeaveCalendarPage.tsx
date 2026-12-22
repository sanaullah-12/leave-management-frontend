import React from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import { leavesAPI } from "../services/api";
import useMediaQuery from "../hooks/useMediaQuery";
import LogoLoader from "../components/LogoLoader";
import type { LeaveRow } from "../components/leaves/leaveParts";
import { typeInk, typeLabel } from "../components/leaves/studio/studioParts";
import CalendarHero from "../components/calendar/CalendarHero";
import MonthBoard from "../components/calendar/MonthBoard";
import TimelineBoard from "../components/calendar/TimelineBoard";
import { AgendaList, CalendarSide } from "../components/calendar/CalendarSide";
import {
  HOLIDAY_STRIPES,
  addMonths,
  isAbsence,
  monthStart,
  soft,
  type CalendarView,
} from "../components/calendar/calendarParts";

/**
 * Leave Calendar: every booked day, month by month. One design on every
 * screen size - the hero steps the month and switches the view (month grid,
 * a timeline of people, or an agenda), and the side panel answers whichever
 * day or request was picked.
 */

const TYPE_ORDER = [
  "annual",
  "sick",
  "casual",
  "emergency",
  "maternity",
  "paternity",
  "unpaid",
];

const LeaveCalendarPage: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const navigate = useNavigate();
  const isPhone = useMediaQuery("(max-width: 1023px)");
  const sideRef = React.useRef<HTMLDivElement>(null);

  const [cursor, setCursor] = React.useState(() => monthStart(new Date()));
  const [direction, setDirection] = React.useState(0);
  const [view, setView] = React.useState<CalendarView>("month");
  const [day, setDay] = React.useState(() => new Date());
  const [leaveId, setLeaveId] = React.useState<string | null>(null);
  const [hidden, setHidden] = React.useState<Set<string>>(() => new Set());
  const [showPending, setShowPending] = React.useState(true);

  const { data, isLoading } = useQuery({
    queryKey: ["calendar-leaves"],
    queryFn: () => leavesAPI.getLeaves(1, 200),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const all = React.useMemo(
    () => (((data as any)?.data?.leaves || []) as LeaveRow[]).filter(isAbsence),
    [data],
  );
  const types = React.useMemo(() => {
    const present = new Set(
      all.map((l) => String(l.leaveType || "").toLowerCase()),
    );
    return [
      ...TYPE_ORDER.filter((t) => present.has(t)),
      ...[...present].filter((t) => t && !TYPE_ORDER.includes(t)),
    ];
  }, [all]);
  const leaves = React.useMemo(
    () =>
      all.filter(
        (l) =>
          !hidden.has(String(l.leaveType).toLowerCase()) &&
          (showPending || l.status === "approved"),
      ),
    [all, hidden, showPending],
  );
  const selectedLeave = leaves.find((l) => l._id === leaveId) || null;

  const step = (n: number) => {
    setDirection(n);
    setCursor((c) => addMonths(c, n));
    setLeaveId(null);
  };
  const jump = (d: Date) => {
    const target = monthStart(d);
    if (target.getTime() !== cursor.getTime()) {
      setDirection(target > cursor ? 1 : -1);
      setCursor(target);
    }
    setDay(d);
    setLeaveId(null);
  };
  const reveal = () => {
    if (isPhone)
      window.setTimeout(
        () =>
          sideRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          }),
        60,
      );
  };
  const selectDay = (d: Date) => {
    jump(d);
    reveal();
  };
  const selectLeave = (l: LeaveRow) => {
    setLeaveId(l._id);
    reveal();
  };

  const toggleType = (t: string) =>
    setHidden((prev) => {
      const next = new Set(prev);
      if (next.has(t)) next.delete(t);
      else next.add(t);
      return next;
    });

  if (isLoading) return <LogoLoader label="Loading calendar..." />;

  return (
    <div className="space-y-5 pb-6 sm:space-y-6">
      <CalendarHero
        cursor={cursor}
        direction={direction}
        onStep={step}
        onToday={() => jump(new Date())}
        view={view}
        onView={setView}
        leaves={leaves}
        isAdmin={isAdmin}
      />

      {/* Filters and the key to the marks. */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {types.map((t) => {
            const on = !hidden.has(t);
            const ink = typeInk(t);
            return (
              <motion.button
                key={t}
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => toggleType(t)}
                aria-pressed={on}
                className="deck-focus inline-flex h-9 shrink-0 items-center gap-2 rounded-full px-3.5 text-[12.5px] font-semibold ring-1 ring-inset transition-colors"
                style={{
                  background: on ? soft(ink, 13) : "transparent",
                  color: on ? ink : "rgb(var(--gray-400))",
                  // ring colour through the CSS variable Tailwind's ring reads
                  ["--tw-ring-color" as string]: on
                    ? soft(ink, 30)
                    : "var(--deck-edge)",
                }}
              >
                <span
                  className="h-2 w-2 rounded-full transition-transform"
                  style={{
                    background: on ? ink : "rgb(var(--gray-300))",
                    transform: on ? "scale(1)" : "scale(0.7)",
                  }}
                />
                {typeLabel(t)}
              </motion.button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px] text-gray-500 dark:text-gray-400">
          <button
            type="button"
            role="switch"
            aria-checked={showPending}
            onClick={() => setShowPending((v) => !v)}
            className="deck-focus inline-flex items-center gap-2 rounded-full font-semibold text-gray-700 dark:text-gray-200"
          >
            <span
              className={`relative h-5 w-9 rounded-full transition-colors ${showPending ? "bg-brand-600" : "bg-gray-300 dark:bg-white/20"}`}
            >
              <motion.span
                layout
                transition={{ type: "spring", stiffness: 500, damping: 32 }}
                className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow ${showPending ? "right-0.5" : "left-0.5"}`}
              />
            </span>
            Show pending
          </button>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-5 rounded-full bg-brand-600" /> Approved
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-5 rounded-full border-[1.5px] border-dashed border-brand-600 bg-brand-600/15" />{" "}
            Pending
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-5 rounded-[4px] ring-1 ring-inset ring-rose-500/30"
              style={{ background: HOLIDAY_STRIPES }}
            />{" "}
            Holiday
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
        <div className="min-w-0 lg:col-span-8">
          {view === "month" && (
            <MonthBoard
              cursor={cursor}
              direction={direction}
              leaves={leaves}
              isAdmin={isAdmin}
              compact={isPhone}
              selectedDay={day}
              onSelectDay={selectDay}
              selectedLeaveId={leaveId}
              onSelectLeave={selectLeave}
            />
          )}
          {view === "timeline" && (
            <TimelineBoard
              cursor={cursor}
              direction={direction}
              leaves={leaves}
              isAdmin={isAdmin}
              selectedLeaveId={leaveId}
              onSelectLeave={selectLeave}
              onSelectDay={selectDay}
              compact={isPhone}
            />
          )}
          {view === "agenda" && (
            <AgendaList
              cursor={cursor}
              leaves={leaves}
              isAdmin={isAdmin}
              selectedLeaveId={leaveId}
              onSelectLeave={selectLeave}
            />
          )}
        </div>

        <div
          ref={sideRef}
          className="scroll-mt-20 lg:sticky lg:top-24 lg:col-span-4 lg:self-start"
        >
          <CalendarSide
            day={day}
            cursor={cursor}
            leaves={leaves}
            isAdmin={isAdmin}
            selectedLeave={selectedLeave}
            onSelectLeave={selectLeave}
            onClearLeave={() => setLeaveId(null)}
            onOpenRequests={(l) =>
              navigate(
                isAdmin && l.status === "pending"
                  ? "/leaves?status=pending"
                  : "/leaves",
              )
            }
            onJump={(d) => {
              jump(d);
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default LeaveCalendarPage;
