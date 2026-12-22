import React from "react";
import { CheckCircleIcon, ClockIcon } from "@heroicons/react/24/outline";
import { useFormatters } from "../../../i18n/useFormatters";
import type { RosterDayRow } from "../../attendance/RosterTables";
import {
  Card,
  CardHead,
  EmptyNote,
  Face,
  HeadLink,
  Shimmer,
  StatusPill,
  TONES,
  toneOf,
  type ToneKey,
} from "./primitives";

/* =========================================================================
   Who's out today (admin)

   The roster turned around: instead of everyone, the people who are not
   simply in on time - late, absent, remote, on leave - with the reason
   beside each name. Everyone who is in on time is one row of faces at the
   foot of the card, because they are the people nobody needs to look for.
   ========================================================================= */

export interface PersonToday {
  id: string;
  name: string;
  department?: string | null;
  src?: string | null;
  tone: ToneKey;
  detail?: string;
}

const SHOWN = 4;

export const OutTodayCard: React.FC<{
  out: PersonToday[];
  onTime: PersonToday[];
  loading: boolean;
  reported: boolean;
  onOpenPerson: (id: string) => void;
  onOpenAll: () => void;
}> = ({ out, onTime, loading, reported, onOpenPerson, onOpenAll }) => {
  const [open, setOpen] = React.useState(false);
  const shown = open ? out : out.slice(0, SHOWN);
  const faces = onTime.slice(0, 6);

  return (
    <Card className="flex flex-col">
      <CardHead
        title={
          <span className="inline-flex items-center gap-2">
            Who's out today
            {!loading && out.length > 0 && (
              <span className="grid h-6 min-w-[24px] place-items-center rounded-full bg-gray-950 px-1.5 text-[11.5px] font-bold text-white dark:bg-white dark:text-gray-950">
                {out.length}
              </span>
            )}
          </span>
        }
        caption="Late, away or not in yet, with the reason"
        action={<HeadLink onClick={onOpenAll}>Roster</HeadLink>}
      />

      <div className="mt-4 flex-1">
        {loading ? (
          <div className="space-y-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <Shimmer className="h-9 w-9 !rounded-full" />
                <Shimmer className="h-4 flex-1" />
                <Shimmer className="h-6 w-20 !rounded-full" />
              </div>
            ))}
          </div>
        ) : !reported && out.length === 0 ? (
          <EmptyNote
            icon={ClockIcon}
            title="No punches yet today"
            text="People appear here as the device reports who is in."
          />
        ) : out.length === 0 ? (
          <EmptyNote
            icon={CheckCircleIcon}
            title="Everyone expected is in"
            text="No late arrivals, absences or leave today."
          />
        ) : (
          <ul className="deck-divide">
            {shown.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => onOpenPerson(p.id)}
                  className="deck-focus -mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-2xl px-2 py-2.5 text-left transition-colors hover:bg-[var(--deck-well)]"
                >
                  <Face name={p.name} src={p.src} size={38} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-semibold text-gray-900 dark:text-gray-100">
                      {p.name}
                    </span>
                    <span className="block truncate text-[12px] text-gray-500 dark:text-gray-400">
                      {p.department || "No department"}
                    </span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1">
                    <StatusPill tone={p.tone} />
                    {p.detail && (
                      <span className="text-[11.5px] tabular-nums text-gray-500 dark:text-gray-400">
                        {p.detail}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {!loading && out.length > SHOWN && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="deck-focus mt-2 text-[13px] font-semibold text-brand-700 hover:text-brand-900 dark:text-brand-300 dark:hover:text-white"
          >
            {open ? "Show fewer" : `Show ${out.length - SHOWN} more`}
          </button>
        )}
      </div>

      {!loading && onTime.length > 0 && (
        <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl bg-[var(--deck-well)] px-3.5 py-3">
          <div className="flex items-center">
            <div className="flex -space-x-2">
              {faces.map((p) => (
                <Face
                  key={p.id}
                  name={p.name}
                  src={p.src}
                  size={32}
                  ring
                  single
                />
              ))}
            </div>
            {onTime.length > faces.length && (
              <span className="ml-2 text-[12px] font-semibold text-gray-500 dark:text-gray-400">
                +{onTime.length - faces.length}
              </span>
            )}
          </div>
          <span className="flex items-center gap-1.5 text-[12.5px] font-semibold text-gray-700 dark:text-gray-200">
            <span className={`h-2 w-2 rounded-full ${TONES.onTime.dot}`} />
            {onTime.length} in on time
          </span>
        </div>
      )}
    </Card>
  );
};

/* =========================================================================
   Your last two weeks (employee)

   Each working day as a tile in the colour of how it counted, with the
   arrival time on it. Ten tiles is two working weeks, which is long enough
   to see a habit and short enough to read at a glance.
   ========================================================================= */

const localDay = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};

export const WeekStrip: React.FC<{
  rows: RosterDayRow[];
  loading: boolean;
  onOpen: () => void;
}> = ({ rows, loading, onOpen }) => {
  const fmt = useFormatters();
  const days = [...rows]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-10);
  const used = new Set(days.map((d) => toneOf(d.status)));
  const legend = (
    ["onTime", "late", "remote", "leave", "absent"] as ToneKey[]
  ).filter((k) => used.has(k));

  return (
    <Card className="flex flex-col">
      <CardHead
        title="Your last two weeks"
        caption="Each working day, as the device saw it"
        action={<HeadLink onClick={onOpen}>History</HeadLink>}
      />

      <div className="mt-5 flex flex-1 flex-col">
        {loading ? (
          <div className="grid grid-cols-5 gap-2.5">
            {Array.from({ length: 10 }).map((_, i) => (
              <Shimmer key={i} className="h-[86px]" />
            ))}
          </div>
        ) : days.length === 0 ? (
          <EmptyNote
            icon={ClockIcon}
            title="No days recorded yet"
            text="Your days appear here once the device records your punches."
          />
        ) : (
          <ol className="grid flex-1 auto-rows-fr grid-cols-5 gap-2.5">
            {days.map((d) => {
              const tone = toneOf(d.status);
              const date = localDay(d.date);
              return (
                <li
                  key={d.date}
                  className={`flex min-h-[86px] flex-col justify-between rounded-2xl px-3 py-3 ${TONES[tone].pill}`}
                  title={`${fmt.date(date, { weekday: "long", month: "long", day: "numeric" })}: ${d.status}`}
                >
                  <span className="text-[11px] font-semibold uppercase tracking-[0.08em] opacity-75">
                    {fmt
                      .date(date, { weekday: "short" })
                      .replace(".", "")
                      .slice(0, 2)}
                  </span>
                  <span className="deck-figure mt-1 text-[24px]">
                    {date.getDate()}
                  </span>
                  <span className="mt-1.5 truncate text-[11px] font-semibold tabular-nums">
                    {d.checkIn
                      ? d.checkIn.replace(/\s?(AM|PM)$/i, "")
                      : TONES[tone].label}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      {legend.length > 0 && !loading && (
        <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2">
          {legend.map((k) => (
            <span
              key={k}
              className="flex items-center gap-1.5 text-[12px] text-gray-600 dark:text-gray-300"
            >
              <span className={`h-2 w-2 rounded-full ${TONES[k].dot}`} />
              {TONES[k].label}
            </span>
          ))}
        </div>
      )}
    </Card>
  );
};
