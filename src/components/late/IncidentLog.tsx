import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ChevronRightIcon,
  ClockIcon,
  MagnifyingGlassIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import {
  Card,
  CardHead,
  EmptyNote,
  Face,
  Shimmer,
} from "../dashboard/deck/primitives";
import { DECK_EASE } from "../dashboard/deck/motionKit";
import { LateDayTimeChange } from "../attendance/TimeChangeAction";
import {
  BANDS,
  bandOf,
  clockMinutes,
  dayLabel,
  shortClock,
  type Band,
  type Incident,
} from "./lateParts";

/**
 * The late arrivals themselves, newest first, a day to a group.
 *
 * Each row shows the gap it is about: a short track from when the person was
 * due to when they punched in, hatched in the band's colour. An admin reads a
 * row as a person and opens them; an employee reads it as a day and can ask
 * for a time change on it.
 */

const PAGE = 14;
/** Minutes of delay a row's track spans before it reads as full. */
const TRACK = 45;

/** One of the viewer's own late days, in the shape the time change reads. */
const ownLateDay = (row: Incident) => ({
  date: row.date,
  dateDisplay: row.dateDisplay,
  isLate: row.isLate,
  arrival: row.punchIn,
  lateMinutes: row.lateMinutes,
  cutoffTime: row.officeCutoff,
  corrected: row.timeCorrected,
  machineCheckInDisplay: row.machineCheckInDisplay,
});

const Slip: React.FC<{ row: Incident; delay: number }> = ({ row, delay }) => {
  const reduce = useReducedMotion();
  const due = clockMinutes(row.expected);
  const inAt = clockMinutes(row.punchIn);
  const b = bandOf(row.lateMinutes);
  const share = Math.min(1, row.lateMinutes / TRACK);
  return (
    <div className="w-full" style={{ ["--lw-ink" as string]: BANDS[b].ink }}>
      <div className="flex justify-between text-[11px] font-medium tabular-nums text-gray-400 dark:text-gray-500">
        <span>due {due != null ? shortClock(due) : row.expected}</span>
        <span className="font-semibold" style={{ color: BANDS[b].ink }}>
          in {inAt != null ? shortClock(inAt) : row.punchInDisplay}
        </span>
      </div>
      <div className="relative mt-1.5 h-2.5 rounded-full bg-[var(--deck-line)]">
        <motion.span
          className="lw-gap absolute inset-y-0 left-0 rounded-full"
          initial={reduce ? false : { width: 0 }}
          animate={{ width: `${Math.max(share * 100, 6)}%` }}
          transition={{ duration: 0.8, delay: 0.1 + delay, ease: DECK_EASE }}
        />
        <span className="absolute -top-1 left-0 h-[18px] w-[3px] -translate-x-1/2 rounded-full bg-gray-900 dark:bg-white" />
        <motion.span
          className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full ring-[3px] ring-[color:var(--deck-card)]"
          style={{ background: BANDS[b].ink }}
          initial={reduce ? false : { left: "0%" }}
          animate={{ left: `${Math.max(share * 100, 6)}%` }}
          transition={{ duration: 0.8, delay: 0.1 + delay, ease: DECK_EASE }}
        />
      </div>
    </div>
  );
};

const IncidentLog: React.FC<{
  incidents: Incident[];
  loading: boolean;
  withNames: boolean;
  band: Band | null;
  onBand: (band: Band | null) => void;
  onOpen?: (employeeId: string) => void;
  /** The viewer's own record: each row offers a time change. */
  withTimeChange?: boolean;
}> = ({
  incidents,
  loading,
  withNames,
  band,
  onBand,
  onOpen,
  withTimeChange,
}) => {
  const reduce = useReducedMotion();
  const [query, setQuery] = React.useState("");
  const [shown, setShown] = React.useState(PAGE);

  React.useEffect(() => setShown(PAGE), [band, query, incidents]);

  const filtered = incidents.filter(
    (row) =>
      (!band || bandOf(row.lateMinutes) === band) &&
      (!query ||
        `${row.name || ""} ${row.employeeId || ""} ${row.department || ""}`
          .toLowerCase()
          .includes(query.trim().toLowerCase())),
  );
  const visible = filtered.slice(0, shown);

  const groups: { date: string; rows: Incident[] }[] = [];
  visible.forEach((row) => {
    const last = groups[groups.length - 1];
    if (last && last.date === row.date) last.rows.push(row);
    else groups.push({ date: row.date, rows: [row] });
  });
  const perDay = filtered.reduce<Record<string, number>>((acc, r) => {
    acc[r.date] = (acc[r.date] || 0) + 1;
    return acc;
  }, {});

  let index = 0;

  return (
    <Card className="!h-auto !p-[26px]">
      <CardHead
        title="Incident log"
        caption="Every late arrival, newest first. Pick a zone in the chart above to narrow it."
        action={
          <span className="text-[12.5px] font-medium text-gray-500 dark:text-gray-400">
            {filtered.length} {filtered.length === 1 ? "incident" : "incidents"}
          </span>
        }
      />

      <div className="mt-5 flex flex-wrap items-center gap-2.5 empty:hidden">
        {band && (
          <button
            type="button"
            onClick={() => onBand(null)}
            className="deck-focus inline-flex h-8 items-center gap-2 rounded-full pl-3 pr-2.5 text-[12.5px] font-semibold"
            style={{ background: BANDS[band].soft, color: BANDS[band].ink }}
          >
            {BANDS[band].label} only
            <XMarkIcon className="h-4 w-4" />
          </button>
        )}
        {withNames && (
          <label className="relative ml-auto flex h-9 w-full items-center sm:w-60">
            <MagnifyingGlassIcon className="pointer-events-none absolute left-3 h-4 w-4 text-gray-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find someone"
              className="deck-focus h-full w-full rounded-full border-0 bg-[var(--deck-well)] pl-9 pr-3 text-[13px] text-gray-800 placeholder:text-gray-400 focus:ring-0 dark:text-gray-100"
            />
          </label>
        )}
      </div>

      <div className="mt-5">
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }, (_, i) => (
              <Shimmer key={i} className="h-[68px] w-full" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyNote
            icon={ClockIcon}
            title={
              incidents.length ? "Nothing in this zone" : "No late arrivals"
            }
            text={
              incidents.length
                ? "No late arrival matches what you picked."
                : "Every punch in this range was inside the arrival time."
            }
          />
        ) : (
          <div className="space-y-5">
            {groups.map((g) => (
              <section key={g.date}>
                <div className="mb-2 flex items-center gap-3">
                  <span className="text-[12.5px] font-bold text-gray-900 dark:text-white">
                    {dayLabel(g.date, {
                      weekday: "long",
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                  <span className="h-px flex-1 bg-[var(--deck-line)]" />
                  <span className="text-[11.5px] font-semibold text-gray-500 dark:text-gray-400">
                    {perDay[g.date]} late
                  </span>
                </div>
                <ul className="space-y-2">
                  <AnimatePresence initial={false}>
                    {g.rows.map((row) => {
                      const b = bandOf(row.lateMinutes);
                      const meta = BANDS[b];
                      const i = index++;
                      const clickable = Boolean(onOpen && row.employeeId);
                      const Tag = clickable ? "button" : "div";
                      return (
                        <motion.li
                          key={`${row.employeeId ?? "me"}-${row.date}`}
                          layout={!reduce}
                          initial={reduce ? false : { opacity: 0, x: -14 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, scale: 0.97 }}
                          transition={{
                            duration: 0.4,
                            delay: Math.min(i, 12) * 0.035,
                            ease: DECK_EASE,
                          }}
                        >
                          <Tag
                            {...(clickable
                              ? {
                                  type: "button" as const,
                                  onClick: () =>
                                    onOpen!(String(row.employeeId)),
                                }
                              : {})}
                            className="deck-focus group relative grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-3 overflow-hidden rounded-2xl bg-[var(--deck-well)] py-3 pl-4 pr-4 text-left transition-[background,transform] hover:bg-[color-mix(in_srgb,var(--deck-well)_40%,var(--deck-line))] sm:grid-cols-[minmax(170px,1.1fr)_minmax(160px,1fr)_auto]"
                          >
                            <span className="flex min-w-0 items-center gap-3">
                              {withNames ? (
                                <Face
                                  name={row.name || `ID ${row.employeeId}`}
                                  size={36}
                                />
                              ) : (
                                <span
                                  className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[13px] font-bold"
                                  style={{
                                    background: meta.soft,
                                    color: meta.ink,
                                  }}
                                >
                                  {dayLabel(row.date, { day: "numeric" })}
                                </span>
                              )}
                              <span className="min-w-0">
                                <span className="block truncate text-[13.5px] font-semibold text-gray-900 dark:text-white">
                                  {withNames
                                    ? row.name || `ID ${row.employeeId}`
                                    : dayLabel(row.date, { weekday: "long" })}
                                </span>
                                <span className="block truncate text-[12px] text-gray-500 dark:text-gray-400">
                                  {withNames
                                    ? row.department || `ID ${row.employeeId}`
                                    : row.timeCorrected
                                      ? `Corrected, machine read ${row.machineCheckInDisplay || "-"}`
                                      : dayLabel(row.date, {
                                          month: "long",
                                          year: "numeric",
                                        })}
                                </span>
                              </span>
                            </span>

                            <span className="col-span-2 row-start-2 sm:col-span-1 sm:row-start-auto">
                              <Slip row={row} delay={Math.min(i, 12) * 0.035} />
                            </span>

                            <span className="col-start-2 row-start-1 flex items-center gap-3 sm:col-start-auto sm:row-start-auto">
                              <span className="text-right">
                                <span
                                  className="block text-[19px] font-bold leading-none tabular-nums"
                                  style={{ color: meta.ink }}
                                >
                                  +{row.lateDisplay || `${row.lateMinutes}m`}
                                </span>
                                <span className="mt-1 block text-[10.5px] font-bold uppercase tracking-[0.08em] text-gray-400 dark:text-gray-500">
                                  {meta.label}
                                </span>
                              </span>
                              {clickable && (
                                <ChevronRightIcon className="h-4 w-4 text-gray-400 transition-transform group-hover:translate-x-0.5" />
                              )}
                            </span>
                          </Tag>
                          {withTimeChange && (
                            <div className="flex justify-end px-2 pt-1.5 empty:hidden">
                              <LateDayTimeChange day={ownLateDay(row)} />
                            </div>
                          )}
                        </motion.li>
                      );
                    })}
                  </AnimatePresence>
                </ul>
              </section>
            ))}
          </div>
        )}

        {filtered.length > shown && (
          <div className="mt-5 flex justify-center">
            <button
              type="button"
              onClick={() => setShown((n) => n + PAGE)}
              className="deck-focus h-9 rounded-full bg-[var(--deck-well)] px-4 text-[13px] font-semibold text-gray-700 hover:text-gray-900 dark:text-gray-200 dark:hover:text-white"
            >
              Show {Math.min(PAGE, filtered.length - shown)} more of{" "}
              {filtered.length - shown}
            </button>
          </div>
        )}
      </div>
    </Card>
  );
};

export default IncidentLog;
