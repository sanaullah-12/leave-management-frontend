import React from "react";
import { Card, CardHead, EmptyNote } from "./primitives";
import { ChartBarIcon } from "@heroicons/react/24/outline";
import { CountUp, useSeen } from "./motionKit";

/**
 * Leave by type as a row of pill bars.
 *
 * Admin: requests raised this month, one bar per type, each against the
 * busiest type. Employee: each quota as a hatched pill the height of its
 * allowance, filled to what has been used, so a type that is nearly spent
 * looks nearly full.
 *
 * The busiest bar is the deep one and carries the reading; hovering or
 * focusing another moves the reading to it.
 */

export interface MixItem {
  key: string;
  name: string;
  value: number;
  /** Employee: the allowance the value is a part of. */
  total?: number;
}

interface Props {
  title: string;
  caption: string;
  items: MixItem[];
  unit: "requests" | "days";
}

const LeaveMixCard: React.FC<Props> = ({ title, caption, items, unit }) => {
  const quota = items.some((i) => i.total !== undefined);
  const scale = Math.max(
    1,
    ...items.map((i) => (quota ? (i.total ?? i.value) : i.value)),
  );
  const sum = items.reduce((a, i) => a + i.value, 0);
  const busiest = items.reduce(
    (best, i, idx) => (i.value > (items[best]?.value ?? -1) ? idx : best),
    0,
  );
  const [active, setActive] = React.useState(busiest);
  const barsRef = React.useRef<HTMLDivElement>(null);
  const grown = useSeen(barsRef);
  React.useEffect(() => setActive(busiest), [busiest]);

  const reading = (i: MixItem) =>
    quota
      ? `${i.value} of ${i.total ?? 0} days`
      : `${i.value} ${unit === "requests" ? "req" : "days"} - ${sum ? Math.round((i.value / sum) * 100) : 0}%`;

  return (
    <Card className="flex flex-col">
      <CardHead title={title} caption={caption} />

      {(sum > 0 || quota) && (
        <p className="mt-4 flex items-baseline gap-2">
          <span className="deck-figure text-[30px] text-gray-900 dark:text-white">
            <CountUp value={sum} />
          </span>
          <span className="text-[13px] text-gray-500 dark:text-gray-400">
            {quota ? "days used" : unit === "requests" ? "requests" : "days"} -{" "}
            {items[busiest]?.name} leads
          </span>
        </p>
      )}

      {sum === 0 && !quota ? (
        <div className="mt-5 flex-1">
          <EmptyNote
            icon={ChartBarIcon}
            title="No requests this month"
            text="Bars appear as leave is requested."
          />
        </div>
      ) : (
        <div
          ref={barsRef}
          className="mt-12 flex min-h-[200px] flex-1 items-stretch gap-3"
          role="list"
        >
          {items.map((item, idx) => {
            const on = idx === active;
            const trackH = quota ? ((item.total ?? 0) / scale) * 100 : 100;
            const fillH = (item.value / scale) * 100;
            return (
              <div
                key={item.key}
                role="listitem"
                tabIndex={0}
                aria-label={`${item.name}: ${reading(item)}`}
                onMouseEnter={() => setActive(idx)}
                onFocus={() => setActive(idx)}
                className="deck-focus flex min-w-0 flex-1 flex-col items-center rounded-2xl outline-none"
              >
                <div className="relative flex min-h-[150px] w-full max-w-[52px] flex-1 items-end justify-center">
                  {/* The allowance (or the busiest type), hatched. */}
                  <div
                    className="deck-hatch absolute bottom-0 w-full rounded-full"
                    style={{
                      height: grown ? `${Math.max(trackH, 12)}%` : 0,
                      transition: `height 1s cubic-bezier(0.22,1,0.36,1) ${400 + idx * 150}ms`,
                    }}
                  />
                  {/* What has been used or raised. */}
                  <div
                    className={`relative w-full rounded-full transition-colors duration-300 ${
                      on
                        ? "bg-brand-700 dark:bg-brand-400"
                        : "bg-brand-300 dark:bg-brand-500/60"
                    }`}
                    style={{
                      height:
                        grown && item.value ? `${Math.max(fillH, 12)}%` : 0,
                      transition: `height 1s cubic-bezier(0.22,1,0.36,1) ${500 + idx * 150}ms`,
                    }}
                  />
                  {on && grown && (
                    <span
                      className="deck-pop pointer-events-none absolute left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-gray-950 px-2.5 py-1 text-[11px] font-semibold text-white shadow-lg dark:bg-white dark:text-gray-950"
                      style={{
                        bottom: `calc(${Math.max(quota ? trackH : fillH, 12)}% + 8px)`,
                      }}
                    >
                      {reading(item)}
                    </span>
                  )}
                </div>
                <span
                  className={`mt-3 w-full truncate text-center text-[12px] font-semibold ${
                    on
                      ? "text-gray-900 dark:text-white"
                      : "text-gray-500 dark:text-gray-400"
                  }`}
                >
                  {item.name}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
};

export default LeaveMixCard;
