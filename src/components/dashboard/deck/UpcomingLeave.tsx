import React from "react";
import { CalendarDaysIcon, PlusIcon } from "@heroicons/react/24/outline";
import { useFormatters } from "../../../i18n/useFormatters";
import { Card, CardHead, EmptyNote, HeadLink } from "./primitives";

/**
 * An employee's booked time off that has not happened yet: approved first,
 * then anything still waiting on a decision, each with how far away it is.
 */

interface Props {
  leaves: any[];
  onOpen: () => void;
  onRequest: () => void;
}

const DAY = 24 * 60 * 60 * 1000;
const midnight = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const cap = (s: string) => s.replace(/^\w/, (c) => c.toUpperCase());

const UpcomingLeave: React.FC<Props> = ({ leaves, onOpen, onRequest }) => {
  const fmt = useFormatters();
  const today = midnight(new Date());

  const ahead = leaves
    .filter(
      (l) => (l.status === "approved" || l.status === "pending") && l.endDate,
    )
    .filter((l) => midnight(new Date(l.endDate)) >= today)
    .sort(
      (a, b) =>
        new Date(a.startDate).getTime() - new Date(b.startDate).getTime(),
    )
    .slice(0, 3);

  return (
    <Card className="flex flex-col">
      <CardHead
        title="Coming up"
        caption="Your booked time off"
        action={<HeadLink onClick={onOpen}>All</HeadLink>}
      />

      <div className="mt-4 flex-1">
        {ahead.length === 0 ? (
          <EmptyNote
            icon={CalendarDaysIcon}
            title="Nothing booked yet"
            text="Approved and pending leave shows up here."
          />
        ) : (
          <ul className="space-y-2.5">
            {ahead.map((l) => {
              const start = new Date(l.startDate);
              const inDays = Math.round((midnight(start) - today) / DAY);
              const when =
                inDays <= 0
                  ? "Now"
                  : inDays === 1
                    ? "Tomorrow"
                    : `In ${inDays} days`;
              const pending = l.status === "pending";
              return (
                <li
                  key={l._id}
                  className="flex items-center gap-3 rounded-2xl bg-[var(--deck-well)] p-3"
                >
                  <span className="w-11 shrink-0 rounded-xl bg-white py-1.5 text-center shadow-sm dark:bg-white/10">
                    <span className="block text-[10px] font-bold uppercase tracking-[0.1em] text-brand-600 dark:text-brand-300">
                      {fmt.monthShort(start.getMonth())}
                    </span>
                    <span className="block font-display text-[17px] font-bold leading-none text-gray-900 dark:text-white">
                      {start.getDate()}
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-semibold text-gray-900 dark:text-gray-100">
                      {cap(String(l.leaveType || "leave"))} leave -{" "}
                      {l.totalDays ?? 1}d
                    </span>
                    <span
                      className={`block text-[12px] ${pending ? "text-amber-700 dark:text-amber-300" : "text-gray-500 dark:text-gray-400"}`}
                    >
                      {pending ? "Waiting for approval" : when}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <button
        type="button"
        onClick={onRequest}
        className="deck-focus mt-4 inline-flex h-10 items-center gap-1.5 self-start rounded-full border border-[var(--deck-line)] px-4 text-[13px] font-semibold text-gray-800 transition-colors hover:bg-[var(--deck-well)] dark:text-gray-100 sm:h-9"
      >
        <PlusIcon className="h-3.5 w-3.5" />
        Plan time off
      </button>
    </Card>
  );
};

export default UpcomingLeave;
