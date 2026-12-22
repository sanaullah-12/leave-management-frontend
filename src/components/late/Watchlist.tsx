import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ChevronRightIcon, ShieldCheckIcon } from "@heroicons/react/24/outline";
import {
  Card,
  CardHead,
  EmptyNote,
  Face,
  Shimmer,
} from "../dashboard/deck/primitives";
import { DECK_EASE, useSeen } from "../dashboard/deck/motionKit";
import { BANDS, bandOf, duration } from "./lateParts";

/**
 * The people behind the minutes, ranked by time lost.
 *
 * The first three carry the alarm colour: this list exists so an admin knows
 * who to talk to first. Each bar is that person's lost time against the worst
 * on the list, in the colour of their usual delay.
 */

export interface WatchRow {
  employeeId: string;
  name: string | null;
  department: string | null;
  lateDays: number;
  daysConsidered: number;
  totalLateMinutes: number;
  averageLateMinutes: number;
}

const FIRST = 7;

const Watchlist: React.FC<{
  rows: WatchRow[];
  loading: boolean;
  onOpen: (employeeId: string) => void;
}> = ({ rows, loading, onOpen }) => {
  const ref = React.useRef<HTMLDivElement>(null);
  const seen = useSeen(ref);
  const reduce = useReducedMotion();
  const [all, setAll] = React.useState(false);

  const late = rows
    .filter((r) => r.lateDays > 0)
    .sort((a, b) => b.totalLateMinutes - a.totalLateMinutes);
  const top = late[0]?.totalLateMinutes || 1;
  const visible = all ? late : late.slice(0, FIRST);

  return (
    <Card className="!h-auto !p-[26px]">
      <CardHead
        title="Watchlist"
        caption="Ranked by time lost in this range"
        action={
          <span className="text-[12.5px] font-medium text-gray-500 dark:text-gray-400">
            {late.length} of {rows.length}
          </span>
        }
      />
      <div ref={ref} className="mt-5">
        {loading ? (
          <div className="space-y-2.5">
            {Array.from({ length: 5 }, (_, i) => (
              <Shimmer key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : late.length === 0 ? (
          <EmptyNote
            icon={ShieldCheckIcon}
            title="Nobody to watch"
            text="Everyone arrived on time in this range."
          />
        ) : (
          <ol className="space-y-1">
            {visible.map((r, i) => {
              const b = bandOf(r.averageLateMinutes);
              const meta = BANDS[b];
              const hot = i < 3;
              const rate = r.daysConsidered ? r.lateDays / r.daysConsidered : 0;
              return (
                <motion.li
                  key={r.employeeId}
                  initial={reduce ? false : { opacity: 0, y: 10 }}
                  animate={seen ? { opacity: 1, y: 0 } : undefined}
                  transition={{
                    delay: reduce ? 0 : 0.1 + Math.min(i, 10) * 0.05,
                    duration: 0.45,
                    ease: DECK_EASE,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => onOpen(r.employeeId)}
                    className="deck-focus group flex w-full items-center gap-3 rounded-2xl px-2 py-2.5 text-left transition-colors hover:bg-[var(--deck-well)]"
                  >
                    <span
                      className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg text-[11.5px] font-bold tabular-nums ${
                        hot
                          ? "text-white"
                          : "bg-[var(--deck-well)] text-gray-500 dark:text-gray-400"
                      }`}
                      style={
                        hot ? { background: BANDS.serious.ink } : undefined
                      }
                    >
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <Face name={r.name || `ID ${r.employeeId}`} size={34} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-[13.5px] font-semibold text-gray-900 dark:text-white">
                          {r.name || `ID ${r.employeeId}`}
                        </span>
                        <span
                          className="shrink-0 text-[13px] font-bold tabular-nums"
                          style={{ color: meta.ink }}
                        >
                          {duration(r.totalLateMinutes)}
                        </span>
                      </span>
                      <span className="mt-0.5 flex items-center justify-between gap-2 text-[11.5px] text-gray-500 dark:text-gray-400">
                        <span className="truncate">
                          {r.lateDays}x late, avg{" "}
                          {duration(r.averageLateMinutes)}
                        </span>
                        <span className="shrink-0 tabular-nums">
                          {Math.round(rate * 100)}% of days
                        </span>
                      </span>
                      <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-[var(--deck-line)]">
                        <motion.span
                          className="block h-full rounded-full"
                          style={{
                            background: `linear-gradient(90deg, ${BANDS.minor.ink}, ${meta.ink})`,
                          }}
                          initial={{ width: 0 }}
                          animate={{
                            width: seen
                              ? `${(r.totalLateMinutes / top) * 100}%`
                              : 0,
                          }}
                          transition={{
                            duration: reduce ? 0 : 0.9,
                            delay: reduce ? 0 : 0.25 + Math.min(i, 10) * 0.05,
                            ease: DECK_EASE,
                          }}
                        />
                      </span>
                    </span>
                    <ChevronRightIcon className="h-4 w-4 shrink-0 text-gray-300 transition-transform group-hover:translate-x-0.5 dark:text-gray-600" />
                  </button>
                </motion.li>
              );
            })}
          </ol>
        )}
        {late.length > FIRST && (
          <button
            type="button"
            onClick={() => setAll((v) => !v)}
            className="deck-focus mt-3 h-9 w-full rounded-full bg-[var(--deck-well)] text-[13px] font-semibold text-gray-700 hover:text-gray-900 dark:text-gray-200 dark:hover:text-white"
          >
            {all ? "Show the top 7" : `Show all ${late.length}`}
          </button>
        )}
      </div>
    </Card>
  );
};

export default Watchlist;
