import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { XMarkIcon } from "@heroicons/react/24/outline";
import type { LeaveRow } from "../leaves/leaveParts";
import { Card } from "../dashboard/deck/primitives";
import { DECK_EASE } from "../dashboard/deck/motionKit";
import { typeInk, typeLabel } from "../leaves/studio/studioParts";
import { CORE, MONTHS_LONG, monthOf, soft } from "./activityParts";

/**
 * The year as twelve columns, one per month, each a stack of the days booked
 * in it by type: approved solid, pending as a hatched outline. A column is a
 * button that narrows the request list below to its month.
 */

interface Props {
  leaves: LeaveRow[];
  year: number;
  month: number | null;
  onMonth: (m: number | null) => void;
}

const BAR = 132;

const YearStrip: React.FC<Props> = ({ leaves, year, month, onMonth }) => {
  const reduce = useReducedMotion();
  const today = new Date();
  const live = leaves.filter((l) => l.status !== "rejected");

  const cols = MONTHS_LONG.map((_, m) => {
    const mine = live.filter((l) => monthOf(l) === m);
    const parts = CORE.flatMap((t) =>
      (["approved", "pending"] as const).map((s) => ({
        type: t,
        status: s,
        days: mine
          .filter(
            (l) => String(l.leaveType).toLowerCase() === t && l.status === s,
          )
          .reduce((a, l) => a + (l.totalDays || 0), 0),
      })),
    ).filter((p) => p.days > 0);
    return { m, parts, days: parts.reduce((a, p) => a + p.days, 0) };
  });
  const max = Math.max(4, ...cols.map((c) => c.days));
  const busiest = cols.reduce((a, c) => (c.days > a.days ? c : a), cols[0]);

  return (
    <Card className="!h-auto">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-[17px] font-bold text-gray-900 dark:text-white">
            Your year at a glance
          </h2>
          <p className="mt-0.5 text-[13px] text-gray-500 dark:text-gray-400">
            {busiest.days
              ? `${MONTHS_LONG[busiest.m]} is your busiest month, with ${busiest.days} ${busiest.days === 1 ? "day" : "days"} off.`
              : `No days booked in ${year}. Tap a month to see its requests.`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11.5px] font-medium text-gray-500 dark:text-gray-400">
          {CORE.map((t) => (
            <span key={t} className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-[4px]"
                style={{ background: typeInk(t) }}
              />
              {typeLabel(t)}
            </span>
          ))}
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-[4px] border border-dashed border-gray-400"
              style={{ background: "var(--deck-hatch)" }}
            />
            Pending
          </span>
        </div>
      </div>

      <div className="relative mt-6">
        <div
          className="pointer-events-none absolute inset-x-0 top-0"
          style={{ height: BAR }}
        >
          {[0.25, 0.5, 0.75].map((f) => (
            <span
              key={f}
              className="absolute inset-x-0 border-t border-dashed border-[var(--deck-line)]"
              style={{ top: BAR * f }}
            />
          ))}
        </div>

        <div className="relative grid grid-cols-12 gap-1 sm:gap-2.5">
          {cols.map((c, i) => {
            const isNow =
              today.getFullYear() === year && today.getMonth() === c.m;
            const picked = month === c.m;
            const faded = month !== null && !picked;
            const h = (c.days / max) * BAR;
            return (
              <button
                key={c.m}
                type="button"
                onClick={() => onMonth(picked ? null : c.m)}
                aria-pressed={picked}
                aria-label={`${MONTHS_LONG[c.m]}: ${c.days} ${c.days === 1 ? "day" : "days"}`}
                className="deck-focus group flex min-w-0 flex-col items-center rounded-xl transition-opacity"
                style={{ opacity: faded ? 0.4 : 1 }}
              >
                <div
                  className={`relative flex w-full items-end justify-center rounded-xl transition-colors ${
                    picked
                      ? "bg-brand-500/10"
                      : "group-hover:bg-gray-500/[0.06]"
                  }`}
                  style={{ height: BAR }}
                >
                  <span
                    className={`absolute -top-1 left-1/2 -translate-x-1/2 -translate-y-full text-[11px] font-bold tabular-nums text-gray-700 transition-opacity dark:text-gray-200 ${
                      c.days && (picked || c.m === busiest.m)
                        ? "opacity-100"
                        : "opacity-0 group-hover:opacity-100"
                    }`}
                  >
                    {c.days || ""}
                  </span>
                  <motion.div
                    className="flex w-[62%] max-w-[30px] flex-col-reverse overflow-hidden rounded-[8px]"
                    style={{ originY: 1 }}
                    initial={reduce ? false : { scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{
                      delay: 0.15 + i * 0.045,
                      duration: 0.7,
                      ease: DECK_EASE,
                    }}
                  >
                    {c.days === 0 ? (
                      <span className="h-1.5 w-full rounded-full bg-gray-300/50 dark:bg-white/10" />
                    ) : (
                      c.parts.map((p) => {
                        const ink = typeInk(p.type);
                        const ph = Math.max(4, (p.days / c.days) * h);
                        return p.status === "approved" ? (
                          <span
                            key={p.type + p.status}
                            style={{ height: ph, background: ink }}
                          />
                        ) : (
                          <span
                            key={p.type + p.status}
                            style={{
                              height: ph,
                              background: `repeating-linear-gradient(135deg, ${soft(ink, 45)} 0 3px, ${soft(ink, 15)} 3px 6px)`,
                              boxShadow: `inset 0 0 0 1px ${soft(ink, 60)}`,
                            }}
                          />
                        );
                      })
                    )}
                  </motion.div>
                </div>
                <span
                  className={`mt-2 text-[11px] font-semibold sm:text-[12px] ${
                    isNow || picked
                      ? "text-brand-600 dark:text-brand-400"
                      : "text-gray-500 dark:text-gray-400"
                  }`}
                >
                  <span className="sm:hidden">
                    {MONTHS_LONG[c.m].charAt(0)}
                  </span>
                  <span className="hidden sm:inline">
                    {MONTHS_LONG[c.m].slice(0, 3)}
                  </span>
                </span>
                {isNow && (
                  <span className="mt-1 h-[3px] w-4 rounded-full bg-brand-500" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {month !== null && (
        <motion.button
          type="button"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          onClick={() => onMonth(null)}
          className="deck-focus mt-4 inline-flex h-8 items-center gap-1.5 rounded-full bg-brand-500/10 pl-3 pr-2 text-[12.5px] font-semibold text-brand-700 dark:text-brand-300"
        >
          Showing {MONTHS_LONG[month]} only
          <XMarkIcon className="h-4 w-4" />
        </motion.button>
      )}
    </Card>
  );
};

export default YearStrip;
