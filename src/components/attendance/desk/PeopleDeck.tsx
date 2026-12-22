import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  MagnifyingGlassIcon,
  UserGroupIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { EmptyNote, Face } from "../../dashboard/deck/primitives";
import { DECK_EASE } from "../../dashboard/deck/motionKit";
import { toneOf } from "../rosterTone";

/**
 * The roster as timecards. Each card is one person over the loaded range:
 * their punctuality as a ring, their last two working weeks as a strip of
 * tiles, and the latest punch. Search, a department and a status narrow the
 * deck; a card opens the person in full.
 */

export interface PersonRow {
  employee: any;
  checkIn: string | null;
  lateDisplay: string | null;
  presentDays: number | null;
  status: string;
}

interface Props {
  rows: PersonRow[];
  attendance: Record<string, any>;
  endDate: string;
  fetched: boolean;
  loading: boolean;
  statusFilter: string | null;
  onStatusFilter: (next: string | null) => void;
  onOpen: (employee: any) => void;
}

const PAGE = 9;
const pad = (n: number) => String(n).padStart(2, "0");
const isoOf = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** The last `n` working days up to `end` (never past today), oldest first. */
const lastWorkingDays = (end: string, n: number) => {
  const today = isoOf(new Date());
  const [y, m, d] = (end < today ? end : today).split("-").map(Number);
  const cur = new Date(y, m - 1, d);
  const out: string[] = [];
  while (out.length < n) {
    if (cur.getDay() !== 0 && cur.getDay() !== 6) out.unshift(isoOf(cur));
    cur.setDate(cur.getDate() - 1);
  }
  return out;
};

const Ring: React.FC<{ value: number | null; delay: number }> = ({
  value,
  delay,
}) => {
  const reduce = useReducedMotion();
  const r = 19;
  const ink =
    value === null
      ? "var(--deck-line)"
      : value >= 85
        ? "var(--success)"
        : value >= 65
          ? "var(--warning)"
          : "var(--danger)";
  return (
    <span className="relative grid h-12 w-12 shrink-0 place-items-center">
      <svg viewBox="0 0 48 48" className="absolute inset-0 -rotate-90">
        <circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          strokeWidth="4"
          style={{ stroke: "var(--deck-well)" }}
        />
        {value !== null && (
          <motion.circle
            cx="24"
            cy="24"
            r={r}
            fill="none"
            strokeWidth="4"
            strokeLinecap="round"
            style={{ stroke: ink }}
            initial={reduce ? false : { pathLength: 0 }}
            animate={{ pathLength: Math.max(value / 100, 0.01) }}
            transition={{ delay, duration: 1, ease: DECK_EASE }}
          />
        )}
      </svg>
      <span className="font-display text-[12px] font-extrabold tabular-nums text-gray-900 dark:text-white">
        {value === null ? "-" : `${value}%`}
      </span>
    </span>
  );
};

const PeopleDeck: React.FC<Props> = ({
  rows,
  attendance,
  endDate,
  fetched,
  loading,
  statusFilter,
  onStatusFilter,
  onOpen,
}) => {
  const reduce = useReducedMotion();
  const [query, setQuery] = React.useState("");
  const [dept, setDept] = React.useState<string>("All");
  const [sort, setSort] = React.useState<"name" | "punctual" | "late">("name");
  const [shown, setShown] = React.useState(PAGE);

  const strip = React.useMemo(() => lastWorkingDays(endDate, 14), [endDate]);
  const depts = React.useMemo(
    () => [
      "All",
      ...Array.from(
        new Set(rows.map((r) => r.employee?.department).filter(Boolean)),
      ).sort(),
    ],
    [rows],
  );

  const cards = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows
      .map((row) => {
        const data = attendance[String(row.employee?.employeeId)];
        const byDate = new Map<string, any>(
          (data?.records || []).map((r: any) => [r.date, r]),
        );
        const modes: Record<string, string> = data?.workModes || {};
        const present = data?.summary?.presentDays ?? 0;
        const late = data?.summary?.lateDays ?? 0;
        const punctual =
          data && present
            ? Math.round(((present - late) / present) * 100)
            : null;
        const days = strip.map((date) => {
          const rec = byDate.get(date);
          const status = !data
            ? "none"
            : rec
              ? rec.isLate
                ? "Late"
                : "On time"
              : modes[date] === "work_from_home"
                ? "Work from home"
                : modes[date] === "on_leave"
                  ? "On leave"
                  : "Absent";
          return { date, status, time: rec?.timeDisplay || rec?.time || null };
        });
        return { row, punctual, late, present, days };
      })
      .filter(({ row }) => !statusFilter || row.status === statusFilter)
      .filter(({ row }) => dept === "All" || row.employee?.department === dept)
      .filter(({ row }) => {
        if (!q) return true;
        const e = row.employee || {};
        return (
          String(e.name || "")
            .toLowerCase()
            .includes(q) ||
          String(e.employeeId || "")
            .toLowerCase()
            .includes(q)
        );
      })
      .sort((a, b) =>
        sort === "name"
          ? String(a.row.employee?.name).localeCompare(
              String(b.row.employee?.name),
            )
          : sort === "punctual"
            ? (b.punctual ?? -1) - (a.punctual ?? -1)
            : b.late - a.late,
      );
  }, [rows, attendance, strip, statusFilter, dept, query, sort]);

  const statuses = ["On time", "Late", "Absent"];

  return (
    <div className="space-y-4">
      {/* filter bar */}
      <div className="deck-card flex flex-wrap items-center gap-2 !p-3">
        <label className="relative min-w-[200px] flex-1">
          <MagnifyingGlassIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name or ID"
            className="h-10 w-full rounded-full bg-[var(--deck-well)] pl-10 pr-4 text-[13px] text-gray-900 outline-none ring-1 ring-inset ring-transparent placeholder:text-gray-400 focus:ring-brand-400 dark:text-white"
          />
        </label>
        <div className="flex max-w-full gap-1 overflow-x-auto rounded-full bg-[var(--deck-well)] p-1">
          {depts.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDept(d)}
              className={`relative h-8 shrink-0 rounded-full px-3 text-[12.5px] font-semibold ${
                dept === d
                  ? "text-gray-900 dark:text-white"
                  : "text-gray-500 hover:text-gray-800 dark:hover:text-gray-200"
              }`}
            >
              {dept === d && (
                <motion.span
                  layoutId="people-dept"
                  className="absolute inset-0 rounded-full bg-white shadow-sm dark:bg-white/10"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              )}
              <span className="relative">{d}</span>
            </button>
          ))}
        </div>
        <div className="flex gap-1">
          {statuses.map((s) => {
            const on = statusFilter === s;
            const tone = toneOf(s);
            return (
              <button
                key={s}
                type="button"
                onClick={() => onStatusFilter(on ? null : s)}
                aria-pressed={on}
                className="deck-focus inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold transition-colors"
                style={{
                  background: on ? tone.ink : tone.soft,
                  color: on ? "white" : tone.ink,
                }}
              >
                {s}
                {on && <XMarkIcon className="h-3.5 w-3.5" />}
              </button>
            );
          })}
        </div>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as any)}
          aria-label="Sort"
          className="h-10 rounded-full bg-[var(--deck-well)] px-4 text-[12.5px] font-semibold text-gray-700 outline-none dark:text-gray-200"
        >
          <option value="name">A - Z</option>
          <option value="punctual">Most punctual</option>
          <option value="late">Most late days</option>
        </select>
      </div>

      {loading && !cards.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <span
              key={i}
              className="deck-shimmer block h-[190px] rounded-[26px] bg-[var(--deck-well)]"
            />
          ))}
        </div>
      ) : !cards.length ? (
        <EmptyNote
          icon={UserGroupIcon}
          title={rows.length ? "Nobody matches" : "No roster yet"}
          text={
            rows.length
              ? "Try another search or clear a filter."
              : "Connect to the device to read who is enrolled."
          }
        />
      ) : (
        <>
          <motion.div
            layout={!reduce}
            className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
          >
            <AnimatePresence initial={false}>
              {cards
                .slice(0, shown)
                .map(({ row, punctual, late, present, days }, i) => {
                  const e = row.employee || {};
                  const tone = toneOf(row.status);
                  return (
                    <motion.button
                      key={e.employeeId}
                      type="button"
                      layout={!reduce}
                      onClick={() => onOpen(e)}
                      initial={
                        reduce ? false : { opacity: 0, y: 18, scale: 0.97 }
                      }
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      whileHover={reduce ? undefined : { y: -4 }}
                      transition={{
                        delay: Math.min(i, 9) * 0.04,
                        duration: 0.45,
                        ease: DECK_EASE,
                      }}
                      className="deck-focus group relative overflow-hidden rounded-[26px] border border-[var(--deck-edge)] bg-[var(--deck-card)] p-5 text-left shadow-[var(--deck-shadow)] transition-shadow hover:shadow-[var(--deck-shadow-hover)]"
                    >
                      {/* punch-card notch stripe */}
                      <span
                        aria-hidden
                        className="absolute inset-y-0 left-0 w-1.5"
                        style={{ background: tone.ink }}
                      />
                      <span
                        aria-hidden
                        className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100"
                        style={{ background: tone.soft }}
                      />
                      <span className="relative flex items-center gap-3">
                        <Face name={e.name} size={44} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[14.5px] font-bold text-gray-900 dark:text-white">
                            {e.name}
                          </span>
                          <span className="block truncate text-[12px] text-gray-500 dark:text-gray-400">
                            {e.department || "No department"} - ID{" "}
                            {e.employeeId}
                          </span>
                        </span>
                        <Ring
                          value={punctual}
                          delay={0.2 + Math.min(i, 9) * 0.05}
                        />
                      </span>

                      <span className="relative mt-4 flex gap-[3px]">
                        {days.map((d, k) => (
                          <motion.span
                            key={d.date}
                            title={`${d.date}: ${d.status === "none" ? "not loaded" : d.status}${d.time ? ` at ${d.time}` : ""}`}
                            className="h-7 flex-1 origin-bottom rounded-[5px]"
                            style={{
                              background:
                                d.status === "none"
                                  ? "var(--deck-well)"
                                  : toneOf(d.status).ink,
                              opacity: d.status === "Absent" ? 0.85 : 1,
                            }}
                            initial={reduce ? false : { scaleY: 0 }}
                            animate={{ scaleY: 1 }}
                            transition={{
                              delay: 0.25 + k * 0.025 + Math.min(i, 9) * 0.03,
                              duration: 0.4,
                              ease: DECK_EASE,
                            }}
                          />
                        ))}
                      </span>
                      <span className="relative mt-1.5 flex justify-between text-[10px] font-semibold text-gray-400">
                        <span>2 weeks ago</span>
                        <span>latest</span>
                      </span>

                      <span className="relative mt-4 grid grid-cols-3 gap-2 border-t border-dashed border-[var(--deck-line)] pt-3">
                        <span>
                          <span className="block text-[10px] font-bold uppercase tracking-[0.1em] text-gray-400">
                            Last in
                          </span>
                          <span className="block font-display text-[14px] font-bold tabular-nums text-gray-900 dark:text-white">
                            {row.checkIn || "-"}
                          </span>
                        </span>
                        <span>
                          <span className="block text-[10px] font-bold uppercase tracking-[0.1em] text-gray-400">
                            Present
                          </span>
                          <span className="block font-display text-[14px] font-bold tabular-nums text-gray-900 dark:text-white">
                            {fetched ? `${present}d` : "-"}
                          </span>
                        </span>
                        <span>
                          <span className="block text-[10px] font-bold uppercase tracking-[0.1em] text-gray-400">
                            Late
                          </span>
                          <span className="block font-display text-[14px] font-bold tabular-nums text-amber-600 dark:text-amber-400">
                            {fetched ? `${late}d` : "-"}
                          </span>
                        </span>
                      </span>
                    </motion.button>
                  );
                })}
            </AnimatePresence>
          </motion.div>
          {cards.length > shown && (
            <div className="text-center">
              <button
                type="button"
                onClick={() => setShown((n) => n + PAGE)}
                className="deck-focus inline-flex h-10 items-center rounded-full bg-[var(--deck-card)] px-5 text-[13px] font-semibold text-brand-700 shadow-[var(--deck-shadow)] ring-1 ring-inset ring-[var(--deck-edge)] transition-transform hover:-translate-y-0.5 dark:text-brand-300"
              >
                Show {Math.min(PAGE, cards.length - shown)} more of{" "}
                {cards.length - shown}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default PeopleDeck;
