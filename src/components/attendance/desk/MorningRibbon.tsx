import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowPathIcon,
  PlayIcon,
  ClockIcon,
} from "@heroicons/react/24/outline";
import { Face } from "../../dashboard/deck/primitives";
import { DECK_EASE } from "../../dashboard/deck/motionKit";
import type { RosterDayRow, RosterTotals } from "../RosterTables";
import type { DayRow } from "../DayTable";
import { attendanceRate, toneOf } from "../rosterTone";
import useTimeAgo from "../../../hooks/useTimeAgo";
import { isoDay } from "../../../lib/attendancePeriod";
import {
  clockLabel,
  greeting,
  minutesAt,
  minutesOf,
  useNow,
  useWidth,
} from "./deskParts";

/**
 * The page's opening panel: the morning drawn as a ribbon of time.
 *
 * Every arrival lands on the ribbon at the minute it was punched - a face for
 * each colleague (admin), or one marker per recent day (employee) - stacked
 * where they crowd together. The cutoff splits the ribbon into a calm side and
 * an amber side; "now" sweeps along it. Replay runs the morning again.
 */

interface Mark {
  id: string;
  at: number;
  label: string;
  sub: string;
  status: string;
  name?: string;
  weekday?: string;
  big?: boolean;
  onClick?: () => void;
}

interface Props {
  name: string;
  picture?: string | null;
  isAdmin: boolean;
  totals: RosterTotals;
  rows: RosterDayRow[];
  ownRow?: RosterDayRow | null;
  history?: DayRow[];
  cutoff?: string | null;
  loading: boolean;
  refreshing: boolean;
  onRefresh: () => void;
  fetchedAt: string | null;
  activeStatus: string | null;
  onStatus: (status: string | null) => void;
  onOpenRow?: (row: RosterDayRow) => void;
  onOpenDay?: (row: DayRow) => void;
}

const MARK = 34;

/* ------------------------------------------------------------------ */

const FlipClock: React.FC<{ now: Date }> = ({ now }) => {
  const h = String(now.getHours() % 12 || 12).padStart(2, "0");
  const m = String(now.getMinutes()).padStart(2, "0");
  const s = String(now.getSeconds()).padStart(2, "0");
  const cell = (v: string, k: string) => (
    <span className="relative inline-grid h-[1.15em] w-[0.64em] overflow-hidden place-items-center">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={k + v}
          initial={{ y: "-90%", opacity: 0, rotateX: 80 }}
          animate={{ y: 0, opacity: 1, rotateX: 0 }}
          exit={{ y: "90%", opacity: 0, rotateX: -80 }}
          transition={{ duration: 0.4, ease: DECK_EASE }}
          className="absolute"
        >
          {v}
        </motion.span>
      </AnimatePresence>
    </span>
  );
  return (
    <span className="inline-flex items-baseline font-display font-extrabold tabular-nums tracking-tight">
      {cell(h[0], "h0")}
      {cell(h[1], "h1")}
      <motion.span
        animate={{ opacity: [1, 0.25, 1] }}
        transition={{ duration: 1, repeat: Infinity }}
        className="px-0.5"
      >
        :
      </motion.span>
      {cell(m[0], "m0")}
      {cell(m[1], "m1")}
      <span className="ml-2 self-end pb-[0.18em] text-[0.32em] font-bold text-gray-400">
        {s}
        <span className="ml-1">{now.getHours() >= 12 ? "PM" : "AM"}</span>
      </span>
    </span>
  );
};

/* ------------------------------------------------------------------ */

const Ribbon: React.FC<{
  marks: Mark[];
  cutoffMin: number | null;
  nowMin: number;
  isAdmin: boolean;
  replay: number;
  dimStatus: string | null;
}> = ({ marks, cutoffMin, nowMin, isAdmin, replay, dimStatus }) => {
  const reduce = useReducedMotion();
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = React.useState<string | null>(null);

  const times = marks.map((m) => m.at);
  // The window hugs the morning that happened: from half an hour before the
  // first arrival to a little past the last one (and the cutoff).
  const lo = times.length
    ? Math.floor((Math.min(...times, cutoffMin ?? Infinity) - 30) / 30) * 30
    : 7 * 60;
  const hiBase = times.length
    ? Math.ceil((Math.max(...times, (cutoffMin ?? 0) + 30) + 40) / 30) * 30
    : 12 * 60;
  const hi = Math.min(hiBase, 24 * 60);
  const pct = (m: number) => ((m - lo) / (hi - lo)) * 100;

  /* stack marks that would overlap into rows, lowest row first */
  const placed = React.useMemo(() => {
    const gap = width ? ((MARK + 4) / width) * 100 : 3;
    const rowsEnd: number[] = [];
    return [...marks]
      .sort((a, b) => a.at - b.at)
      .map((m, order) => {
        const x = pct(m.at);
        let row = rowsEnd.findIndex((end) => x - end >= gap);
        if (row === -1) {
          row = rowsEnd.length;
          rowsEnd.push(x);
        } else rowsEnd[row] = x;
        return { ...m, x, row, order };
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [marks, width, lo, hi]);

  const rowsUsed = Math.max(1, ...placed.map((p) => p.row + 1));
  const height = Math.max(132, rowsUsed * (MARK + 6) + 54);
  const hours: number[] = [];
  for (let h = Math.ceil(lo / 60); h * 60 <= hi; h += 1) hours.push(h);
  const cut = cutoffMin !== null ? pct(cutoffMin) : null;
  const nowX = nowMin >= lo && nowMin <= hi ? pct(nowMin) : null;

  return (
    <div ref={ref} className="relative select-none" style={{ height }}>
      {/* after-cutoff wash */}
      {cut !== null && (
        <motion.div
          aria-hidden
          className="absolute bottom-7 top-0 rounded-r-2xl"
          style={{
            left: `${cut}%`,
            right: 0,
            background:
              "repeating-linear-gradient(135deg, rgb(var(--warning-400) / 0.10) 0 8px, transparent 8px 16px)",
          }}
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.8 }}
        />
      )}

      {/* hour grid */}
      {hours.map((h) => (
        <div
          key={h}
          className="absolute bottom-0 top-0"
          style={{ left: `${pct(h * 60)}%` }}
        >
          <span className="absolute bottom-7 top-0 border-l border-dashed border-[var(--deck-line)]" />
          <span className="absolute bottom-0 -translate-x-1/2 text-[11px] font-semibold tabular-nums text-gray-400">
            {h % 12 || 12}
            <span className="text-[9px]">{h >= 12 ? "pm" : "am"}</span>
          </span>
        </div>
      ))}

      {/* the ribbon line */}
      <div className="absolute bottom-7 left-0 right-0 h-[3px] rounded-full bg-[var(--deck-line)]">
        <motion.div
          className="h-full origin-left rounded-full bg-gradient-to-r from-brand-400 to-brand-600"
          style={{ width: `${nowX ?? (nowMin > hi ? 100 : 0)}%` }}
          initial={reduce ? false : { scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 1.4, ease: DECK_EASE }}
        />
      </div>

      {/* cutoff */}
      {cut !== null && (
        <div
          className="absolute bottom-7 top-0 z-10"
          style={{ left: `${cut}%` }}
        >
          <span className="absolute bottom-0 top-3 border-l-2 border-amber-500" />
          <span className="absolute -top-1 -translate-x-1/2 whitespace-nowrap rounded-full bg-amber-500 px-2 py-0.5 text-[10.5px] font-bold text-white shadow-sm">
            Cutoff {clockLabel(cutoffMin!)}
          </span>
        </div>
      )}

      {/* now */}
      {nowX !== null && (
        <div
          className="absolute bottom-7 top-0 z-10"
          style={{ left: `${nowX}%` }}
        >
          <span className="absolute bottom-0 top-6 border-l-2 border-brand-500" />
          <span className="absolute -bottom-[5px] -left-[6px] h-3 w-3 rounded-full border-2 border-[color:var(--deck-card)] bg-brand-500" />
          {!reduce && (
            <motion.span
              className="absolute -bottom-[9px] -left-[10px] h-5 w-5 rounded-full bg-brand-400"
              animate={{ scale: [0.6, 1.6], opacity: [0.6, 0] }}
              transition={{ duration: 1.8, repeat: Infinity }}
            />
          )}
        </div>
      )}

      {/* arrivals */}
      {placed.map((p) => {
        const tone = toneOf(p.status);
        const dim = dimStatus && !sameStatus(p.status, dimStatus);
        return (
          <motion.button
            key={`${p.id}-${replay}`}
            type="button"
            onClick={p.onClick}
            onMouseEnter={() => setHover(p.id)}
            onMouseLeave={() => setHover(null)}
            onFocus={() => setHover(p.id)}
            onBlur={() => setHover(null)}
            aria-label={`${p.label}, ${p.sub}`}
            // Each mark is its own stacking context, so the hovered one has to
            // rise above its neighbours for its tooltip to clear them.
            className={`deck-focus absolute rounded-full ${hover === p.id ? "z-40" : "z-20"}`}
            style={{
              left: `calc(${p.x}% - ${MARK / 2}px)`,
              bottom: 36 + p.row * (MARK + 6),
              width: MARK,
              height: MARK,
            }}
            initial={reduce ? false : { y: -60, opacity: 0, scale: 0.4 }}
            animate={{
              y: 0,
              opacity: dim ? 0.25 : 1,
              scale: hover === p.id ? 1.18 : 1,
            }}
            transition={{
              y: {
                delay: 0.3 + p.order * 0.06,
                type: "spring",
                stiffness: 380,
                damping: 22,
              },
              opacity: {
                delay: reduce ? 0 : 0.3 + p.order * 0.06,
                duration: 0.3,
              },
              scale: { type: "spring", stiffness: 400, damping: 20 },
            }}
          >
            {isAdmin || p.big ? (
              <span
                className="block rounded-full p-[2.5px]"
                style={{ background: tone.ink }}
              >
                <span
                  className="grid place-items-center rounded-full bg-[var(--deck-card)] text-[11px] font-extrabold"
                  style={{ width: MARK - 5, height: MARK - 5, color: tone.ink }}
                >
                  {initials(p.name || p.label)}
                </span>
              </span>
            ) : (
              <span
                className="grid h-full w-full place-items-center rounded-full text-[11px] font-extrabold text-white shadow-sm"
                style={{ background: tone.ink }}
              >
                {p.weekday}
              </span>
            )}
            <AnimatePresence>
              {hover === p.id && (
                <motion.span
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.15 }}
                  className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 w-max -translate-x-1/2 rounded-xl border border-[var(--deck-edge)] bg-[var(--deck-card)] px-3 py-2 text-left shadow-[var(--deck-float-shadow)]"
                >
                  <span className="block text-[12px] font-bold text-gray-900 dark:text-white">
                    {p.label}
                  </span>
                  <span className="block text-[11px] text-gray-500 dark:text-gray-400">
                    {p.sub}
                  </span>
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        );
      })}

      {!marks.length && (
        <div className="absolute inset-x-0 bottom-12 text-center text-[13px] font-medium text-gray-400">
          No arrivals on the ribbon yet
        </div>
      )}
    </div>
  );
};

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("");

const sameStatus = (a: string, b: string) =>
  a === b ||
  (["Present", "On time"].includes(a) && ["Present", "On time"].includes(b));

/* ------------------------------------------------------------------ */

const MorningRibbon: React.FC<Props> = ({
  name,
  picture,
  isAdmin,
  totals,
  rows,
  ownRow,
  history = [],
  cutoff,
  loading,
  refreshing,
  onRefresh,
  fetchedAt,
  activeStatus,
  onStatus,
  onOpenRow,
  onOpenDay,
}) => {
  const reduce = useReducedMotion();
  const now = useNow(1000);
  const updated = useTimeAgo(fetchedAt);
  const [replay, setReplay] = React.useState(0);
  const first = name.split(/\s+/)[0] || name;
  const cutoffMin = minutesOf(cutoff);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const rate = attendanceRate(totals);
  const inNow = totals.onTime + totals.late + totals.workFromHome;

  const marks: Mark[] = React.useMemo(() => {
    if (isAdmin) {
      return rows
        .map((r) => ({ r, at: minutesAt(r.checkInAt) ?? minutesOf(r.checkIn) }))
        .filter((x): x is { r: RosterDayRow; at: number } => x.at !== null)
        .map(({ r, at }) => ({
          id: r.employeeId,
          at,
          label: r.name,
          name: r.name,
          sub: `${r.checkIn || clockLabel(at)}${r.lateDisplay ? ` - ${r.lateDisplay} late` : ""}${r.department ? ` - ${r.department}` : ""}`,
          status: r.status,
          onClick: onOpenRow ? () => onOpenRow(r) : undefined,
        }));
    }
    const out: Mark[] = history
      .filter((d) => d.arrival)
      .slice(0, 14)
      .map((d) => ({
        id: d.date,
        at: minutesOf(d.arrival)!,
        label: `${d.weekday}, ${d.dateDisplay}`,
        sub: `In at ${d.arrival}${d.lateDisplay ? ` - ${d.lateDisplay} late` : ""}`,
        status: d.status,
        weekday: d.weekday.slice(0, 2),
        onClick: onOpenDay ? () => onOpenDay(d) : undefined,
      }))
      .filter((m) => m.at !== null);
    const todayAt = minutesAt(ownRow?.checkInAt) ?? minutesOf(ownRow?.checkIn);
    if (ownRow && todayAt !== null) {
      const todayIso = isoDay(new Date());
      return [
        ...out.filter((m) => m.id !== ownRow.date && m.id !== todayIso),
        {
          id: "today",
          at: todayAt,
          label: "Today",
          name,
          sub: `In at ${ownRow.checkIn}${ownRow.lateDisplay ? ` - ${ownRow.lateDisplay} late` : ""}`,
          status: ownRow.status,
          big: true,
        },
      ];
    }
    return out;
  }, [isAdmin, rows, history, ownRow, name, onOpenRow, onOpenDay]);

  const chips = isAdmin
    ? [
        { status: "Present", label: "On time", value: totals.onTime },
        { status: "Late", label: "Late", value: totals.late },
        {
          status: "Work from home",
          label: "Remote",
          value: totals.workFromHome,
        },
        { status: "On leave", label: "On leave", value: totals.onLeave },
        { status: "Absent", label: "Absent", value: totals.absent },
      ]
    : [];

  /* who is not on the ribbon, as little face stacks */
  const offRibbon = (status: string) =>
    rows.filter((r) => r.status === status).slice(0, 4);

  const headline = isAdmin
    ? loading
      ? "Reading the morning..."
      : `${inNow} of ${totals.employees || inNow + totals.absent + totals.onLeave} are in`
    : loading
      ? "Reading your morning..."
      : ownRow?.checkIn
        ? `You were in at ${ownRow.checkIn}`
        : "No punch from you yet";

  const sub = isAdmin
    ? `${totals.late} late, ${totals.absent} absent, ${totals.onLeave} on leave${rate !== null ? ` - ${rate}% attendance` : ""}`
    : ownRow?.lateDisplay
      ? `${ownRow.lateDisplay} after the cutoff. Your last two weeks of arrivals sit on the ribbon beside today.`
      : ownRow?.checkIn
        ? "Before the cutoff. Your last two weeks of arrivals sit on the ribbon beside today."
        : "Your recent arrivals are on the ribbon. Today's appears the moment you punch in.";

  return (
    <section
      aria-label="This morning"
      className="relative isolate overflow-hidden rounded-[34px] border border-[var(--deck-edge)] bg-[var(--deck-card)] shadow-[var(--deck-shadow)]"
    >
      {/* sky: a soft dawn gradient that drifts */}
      <motion.span
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(60% 80% at 0% 0%, rgb(var(--brand-300) / 0.28), transparent 60%), radial-gradient(50% 70% at 100% 0%, rgb(var(--warning-300) / 0.22), transparent 60%), radial-gradient(70% 60% at 50% 120%, rgb(var(--brand-500) / 0.14), transparent 70%)",
        }}
        animate={reduce ? undefined : { opacity: [0.85, 1, 0.85] }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
      />
      {!reduce && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute -top-24 left-1/3 -z-10 h-56 w-56 rounded-full bg-amber-300/25 blur-3xl"
          animate={{ x: [0, 120, 0], y: [0, 30, 0] }}
          transition={{ duration: 24, repeat: Infinity, ease: "easeInOut" }}
        />
      )}

      <div className="p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="min-w-0">
            <motion.p
              initial={reduce ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2.5 text-[13px] font-semibold text-gray-500 dark:text-gray-400"
            >
              <Face name={name} src={picture || undefined} size={30} />
              {greeting(now)}, {first}
            </motion.p>
            <motion.h1
              key={headline}
              initial={
                reduce ? false : { opacity: 0, y: 14, filter: "blur(8px)" }
              }
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.6, ease: DECK_EASE }}
              className="mt-3 font-display text-[34px] font-extrabold leading-[1.05] tracking-tight text-gray-900 dark:text-white sm:text-[46px]"
            >
              {headline}
              <span className="text-brand-500">.</span>
            </motion.h1>
            <p className="mt-2 max-w-[60ch] text-[14.5px] text-gray-600 dark:text-gray-300">
              {sub}
            </p>
          </div>

          <div className="text-right">
            <div className="text-[52px] leading-none text-gray-900 dark:text-white">
              <FlipClock now={now} />
            </div>
            <p className="mt-2 text-[13px] font-semibold text-gray-500 dark:text-gray-400">
              {now.toLocaleDateString(undefined, {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
            </p>
            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReplay((n) => n + 1)}
                className="deck-focus inline-flex h-9 items-center gap-1.5 rounded-full bg-white/70 px-3.5 text-[12.5px] font-semibold text-gray-700 ring-1 ring-inset ring-[var(--deck-edge)] backdrop-blur transition-all hover:-translate-y-0.5 dark:bg-white/5 dark:text-gray-200"
              >
                <PlayIcon className="h-4 w-4" />
                Replay morning
              </button>
              <button
                type="button"
                onClick={onRefresh}
                disabled={refreshing}
                title={fetchedAt ? `Updated ${updated}` : "Refresh"}
                aria-label="Refresh"
                className="deck-focus grid h-9 w-9 place-items-center rounded-full bg-white/70 text-gray-600 ring-1 ring-inset ring-[var(--deck-edge)] backdrop-blur transition-all hover:-translate-y-0.5 dark:bg-white/5 dark:text-gray-300"
              >
                <ArrowPathIcon
                  className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
                />
              </button>
            </div>
          </div>
        </div>

        <div className="mt-6 rounded-[26px] bg-white/55 px-5 pb-3 pt-8 ring-1 ring-inset ring-[var(--deck-edge)] backdrop-blur-sm dark:bg-black/10">
          {loading ? (
            <div className="flex h-[132px] items-end gap-3 pb-8">
              {Array.from({ length: 9 }, (_, i) => (
                <span
                  key={i}
                  className="deck-shimmer h-8 w-8 rounded-full bg-[var(--deck-bone)]"
                  style={{ marginLeft: `${(i * 37) % 60}px` }}
                />
              ))}
            </div>
          ) : (
            <Ribbon
              marks={marks}
              cutoffMin={cutoffMin}
              nowMin={nowMin}
              isAdmin={isAdmin}
              replay={replay}
              dimStatus={activeStatus}
            />
          )}
        </div>

        {isAdmin ? (
          <div className="mt-5 flex flex-wrap gap-2.5">
            {chips.map((c, i) => {
              const tone = toneOf(c.status);
              const on = activeStatus === c.status;
              const faces = ["Absent", "On leave", "Work from home"].includes(
                c.status,
              )
                ? offRibbon(c.status)
                : [];
              return (
                <motion.button
                  key={c.status}
                  type="button"
                  onClick={() => onStatus(on ? null : c.status)}
                  aria-pressed={on}
                  initial={reduce ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: activeStatus && !on ? 0.5 : 1, y: 0 }}
                  whileHover={reduce ? undefined : { y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  transition={{ delay: 0.5 + i * 0.06, ease: DECK_EASE }}
                  className="deck-focus inline-flex h-12 items-center gap-3 rounded-full bg-white/75 pl-2 pr-4 ring-1 ring-inset ring-[var(--deck-edge)] backdrop-blur dark:bg-white/[0.05]"
                  style={{
                    boxShadow: on ? `inset 0 0 0 2px ${tone.ink}` : undefined,
                  }}
                >
                  <span
                    className="grid h-8 min-w-8 place-items-center rounded-full px-2 font-display text-[15px] font-extrabold tabular-nums text-white"
                    style={{ background: tone.ink }}
                  >
                    {c.value}
                  </span>
                  <span className="text-[13px] font-semibold text-gray-700 dark:text-gray-200">
                    {c.label}
                  </span>
                  {faces.length > 0 && (
                    <span className="flex -space-x-2">
                      {faces.map((r) => (
                        <Face key={r.employeeId} name={r.name} size={26} ring />
                      ))}
                    </span>
                  )}
                </motion.button>
              );
            })}
          </div>
        ) : (
          <div className="mt-5 flex flex-wrap gap-2.5">
            {[
              { k: "In", v: ownRow?.checkIn },
              { k: "Out", v: ownRow?.checkOut },
              { k: "Worked", v: ownRow?.workedDisplay },
              {
                k: "Late by",
                v: ownRow?.lateDisplay || (ownRow?.checkIn ? "On time" : null),
              },
            ].map((f, i) => (
              <motion.span
                key={f.k}
                initial={reduce ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 + i * 0.06, ease: DECK_EASE }}
                className="inline-flex h-12 items-center gap-3 rounded-full bg-white/75 pl-4 pr-5 ring-1 ring-inset ring-[var(--deck-edge)] backdrop-blur dark:bg-white/[0.05]"
              >
                <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-gray-400">
                  {f.k}
                </span>
                <span className="font-display text-[16px] font-extrabold tabular-nums text-gray-900 dark:text-white">
                  {f.v || "-"}
                </span>
              </motion.span>
            ))}
            {cutoff && (
              <span className="inline-flex h-12 items-center gap-2 rounded-full bg-amber-50 px-4 text-[12.5px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-200/70 dark:bg-amber-400/10 dark:text-amber-300 dark:ring-amber-400/20">
                <ClockIcon className="h-4 w-4" />
                Late after {cutoff}
              </span>
            )}
          </div>
        )}
      </div>
    </section>
  );
};

export default MorningRibbon;
