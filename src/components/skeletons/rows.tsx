import React from "react";
import { Loading, Skeleton, TextLines, times, widthAt } from "../Skeletons";

/**
 * Placeholders for the lists and card grids inside a panel. Each one copies
 * the surface and grid of the row it is named after, so keep the two in step:
 * a change to a row's padding or radius belongs here too.
 */

/** The date tile most rows open with. */
const DateTile: React.FC<{ className?: string }> = ({ className = "" }) => (
  <Skeleton className={`shrink-0 rounded-2xl ${className}`} />
);

/** ActivityFeed: a status node on the left, then the request card. */
export const JourneyRowsSkeleton: React.FC<{ rows?: number }> = ({
  rows = 4,
}) => (
  <Loading label="Loading requests" className="space-y-3">
    {times(rows, (i) => (
      <div key={i} className="relative pl-9 sm:pl-11">
        <Skeleton className="!absolute left-[3px] top-5 h-[22px] w-[22px] rounded-full sm:left-[7px]" />
        <div className="flex items-center gap-3 rounded-[22px] border border-[var(--deck-line)] p-3 sm:gap-4 sm:p-3.5">
          <DateTile className="h-14 w-[52px]" />
          <TextLines i={i} />
          <Skeleton className="h-[22px] w-16 rounded-full" />
        </div>
      </div>
    ))}
  </Loading>
);

/** FeedCard: one announcement per row, collapsed. */
export const AnnouncementRowsSkeleton: React.FC<{ rows?: number }> = ({
  rows = 5,
}) => (
  <Loading label="Loading announcements" className="space-y-2.5">
    {times(rows, (i) => (
      <div
        key={i}
        className="flex items-center gap-3.5 rounded-2xl border border-[var(--deck-line)] px-3.5 py-3 sm:gap-4"
      >
        <Skeleton className="h-12 w-11 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1">
          <Skeleton className={`h-3.5 ${widthAt(i)}`} />
          <div className="mt-2 flex items-center gap-2">
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
        <Skeleton className="h-4 w-4 rounded-full" />
      </div>
    ))}
  </Loading>
);

/** FixList: a late day with its window ring and one button. */
export const LateDayCardsSkeleton: React.FC = () => (
  <Loading
    label="Loading late days"
    className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
  >
    {times(4, (i) => (
      <div key={i} className="rounded-[22px] bg-[var(--deck-well)] p-4">
        <div className="flex items-start gap-3">
          <DateTile className="h-12 w-12" />
          <TextLines i={i} className="pt-1" />
          <Skeleton className="h-9 w-9 rounded-full" />
        </div>
        <Skeleton className="mt-4 h-5 w-24" />
        <Skeleton className="mt-4 h-9 w-full rounded-full" />
      </div>
    ))}
  </Loading>
);

/** RequestLedger: date, person or weekday, the two times, the status. */
export const LedgerRowsSkeleton: React.FC<{ withNames?: boolean }> = ({
  withNames = false,
}) => (
  <Loading label="Loading requests" className="space-y-2">
    {times(4, (i) => (
      <div
        key={i}
        className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 rounded-2xl bg-[var(--deck-well)] py-3 pl-5 pr-4 md:grid-cols-[auto_minmax(150px,1fr)_minmax(170px,1fr)_auto]"
      >
        <Skeleton className="h-9 w-12 rounded-xl" />
        <div className="flex min-w-0 items-center gap-3">
          {withNames && (
            <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
          )}
          <TextLines i={i} />
        </div>
        <Skeleton className="hidden h-4 w-36 md:block" />
        <Skeleton className="h-7 w-24 rounded-full" />
      </div>
    ))}
  </Loading>
);

/** DecisionTicket: who, the two times on a track, the reason, two buttons. */
export const TicketsSkeleton: React.FC = () => (
  <Loading
    label="Loading requests"
    className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
  >
    {times(3, (i) => (
      <div key={i} className="deck-card !p-5">
        <div className="flex items-center gap-3">
          <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
          <TextLines i={i} />
          <Skeleton className="h-3 w-12" />
        </div>
        <div className="mt-6 flex items-end justify-between">
          <Skeleton className="h-6 w-20" />
          <Skeleton className="h-6 w-20" />
        </div>
        <Skeleton className="mt-3 h-2.5 w-full rounded-full" />
        <div className="mt-5 flex items-center justify-between">
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="h-3.5 w-12" />
        </div>
        <Skeleton className="mt-4 h-3 w-full" />
        <Skeleton className="mt-2 h-3 w-3/5" />
        <div className="mt-5 grid grid-cols-2 gap-2">
          <Skeleton className="h-10 rounded-full" />
          <Skeleton className="h-10 rounded-full" />
        </div>
      </div>
    ))}
  </Loading>
);

/** LiveFloor: a desk per person, with their day drawn along the bottom. */
export const DesksSkeleton: React.FC = () => (
  <Loading
    label="Loading who is home today"
    className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3"
  >
    {times(3, (i) => (
      <div key={i} className="rounded-[22px] bg-[var(--deck-well)] p-4">
        <div className="flex items-start gap-3">
          <Skeleton className="h-[42px] w-[42px] shrink-0 rounded-full" />
          <TextLines i={i} className="pt-1" />
          <div className="flex flex-col items-end gap-2">
            <Skeleton className="h-5 w-16" />
            <Skeleton className="h-3 w-12" />
          </div>
        </div>
        <Skeleton className="mt-4 h-3 w-3/5" />
        <Skeleton className="mt-4 h-2.5 w-full rounded-full" />
        <Skeleton className="mt-3 h-3 w-2/5" />
      </div>
    ))}
  </Loading>
);

/** RequestTimeline: a home day request per row. */
export const HomeDayRowsSkeleton: React.FC<{ withNames?: boolean }> = ({
  withNames = false,
}) => (
  <Loading label="Loading requests">
    <div className="mb-3 flex items-center gap-3">
      <Skeleton className="h-3.5 w-20" />
      <span className="h-px flex-1 bg-[var(--deck-line)]" />
    </div>
    <div className="space-y-2">
      {times(4, (i) => (
        <div
          key={i}
          className="flex items-center gap-3.5 rounded-[20px] bg-[var(--deck-well)] p-2.5 pr-3"
        >
          <DateTile className="h-[54px] w-[50px]" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              {withNames && (
                <Skeleton className="h-5 w-5 shrink-0 rounded-full" />
              )}
              <Skeleton className={`h-3.5 ${widthAt(i)}`} />
            </div>
            <Skeleton className={`mt-2 h-3 ${widthAt(i + 1)}`} />
          </div>
          <Skeleton className="h-6 w-20 self-start rounded-full" />
        </div>
      ))}
    </div>
  </Loading>
);

/** ReviewQueue: a request with everything needed to decide it. */
export const ReviewCardsSkeleton: React.FC = () => (
  <Loading
    label="Loading requests to review"
    className="grid gap-3 lg:grid-cols-2"
  >
    {times(2, (i) => (
      <div key={i} className="rounded-[22px] bg-[var(--deck-well)] p-4">
        <div className="flex items-start gap-3">
          <DateTile className="h-[58px] w-[54px]" />
          <TextLines i={i} className="pt-1.5" />
        </div>
        <Skeleton className="mt-4 h-3 w-4/5" />
        <div className="mt-3 flex gap-1.5">
          <Skeleton className="h-6 w-24 rounded-full" />
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Skeleton className="h-10 rounded-full" />
          <Skeleton className="h-10 rounded-full" />
        </div>
      </div>
    ))}
  </Loading>
);

/** IncidentLog: person or day, the slip past the start time, the minutes. */
export const IncidentRowsSkeleton: React.FC<{ withNames?: boolean }> = ({
  withNames = false,
}) => (
  <Loading label="Loading late arrivals">
    <div className="mb-3 flex items-center gap-3">
      <Skeleton className="h-3.5 w-32" />
      <span className="h-px flex-1 bg-[var(--deck-line)]" />
      <Skeleton className="h-3 w-10" />
    </div>
    <div className="space-y-2">
      {times(5, (i) => (
        <div
          key={i}
          className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-3 rounded-2xl bg-[var(--deck-well)] px-4 py-3 sm:grid-cols-[minmax(170px,1.1fr)_minmax(160px,1fr)_auto]"
        >
          <div className="flex min-w-0 items-center gap-3">
            <Skeleton
              className={`h-9 w-9 shrink-0 ${withNames ? "rounded-full" : "rounded-xl"}`}
            />
            <TextLines i={i} />
          </div>
          <div className="col-span-2 row-start-2 sm:col-span-1 sm:row-start-auto">
            <div className="flex justify-between">
              <Skeleton className="h-2.5 w-14" />
              <Skeleton className="h-2.5 w-14" />
            </div>
            <Skeleton className="mt-2 h-2.5 w-full rounded-full" />
          </div>
          <div className="col-start-2 row-start-1 flex flex-col items-end gap-1.5 sm:col-start-auto sm:row-start-auto">
            <Skeleton className="h-5 w-14" />
            <Skeleton className="h-2.5 w-10" />
          </div>
        </div>
      ))}
    </div>
  </Loading>
);

/** Watchlist: a rank, a face, and a bar for the time lost. */
export const WatchRowsSkeleton: React.FC = () => (
  <Loading label="Loading the watchlist" className="space-y-1">
    {times(5, (i) => (
      <div key={i} className="flex items-center gap-3 px-2 py-2.5">
        <Skeleton className="h-7 w-7 shrink-0 rounded-lg" />
        <Skeleton className="h-[34px] w-[34px] shrink-0 rounded-full" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-3">
            <Skeleton className={`h-3.5 ${widthAt(i)}`} />
            <Skeleton className="h-3.5 w-12" />
          </div>
          <Skeleton className="mt-2 h-3 w-1/3" />
          <Skeleton
            className="mt-2 h-1.5 rounded-full"
            style={{ width: `${92 - i * 16}%` }}
          />
        </div>
      </div>
    ))}
  </Loading>
);

/** PersonTile: cards, or rows when the directory is in list view. */
export const PeopleSkeleton: React.FC<{ view?: "grid" | "list" }> = ({
  view = "grid",
}) => (
  <Loading label="Loading people">
    <div className="mb-3 flex items-center gap-3 px-1">
      <Skeleton className="h-3 w-28" />
      <Skeleton className="h-5 w-7 rounded-full" />
      <span className="h-px flex-1 bg-[var(--deck-line)]" />
    </div>

    {/* Phones always get rows. */}
    <div className="space-y-2 sm:hidden">
      {times(7, (i) => (
        <div
          key={i}
          className="flex items-center gap-3 rounded-2xl bg-[var(--deck-well)] px-3 py-2.5"
        >
          <Skeleton className="h-11 w-11 shrink-0 rounded-full" />
          <TextLines i={i} />
          <Skeleton className="h-5 w-5 rounded-full" />
        </div>
      ))}
    </div>

    {view === "list" && (
      <div className="hidden space-y-2 md:block">
        {times(7, (i) => (
          <div
            key={i}
            className="grid grid-cols-[minmax(0,2.2fr)_minmax(0,1.3fr)_minmax(0,1.4fr)_auto_auto] items-center gap-4 rounded-2xl bg-[var(--deck-well)] px-4 py-3"
          >
            <div className="flex min-w-0 items-center gap-3">
              <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
              <TextLines i={i} />
            </div>
            <TextLines i={i + 2} />
            <Skeleton className="h-3.5 w-1/2" />
            <Skeleton className="h-6 w-16 rounded-full" />
            <Skeleton className="h-6 w-6 rounded-full" />
          </div>
        ))}
      </div>
    )}

    <div
      className={`hidden gap-4 sm:grid sm:grid-cols-2 xl:grid-cols-3 ${view === "list" ? "md:hidden" : ""}`}
    >
      {times(6, (i) => (
        <div key={i} className="rounded-[24px] bg-[var(--deck-well)] p-5">
          <div className="flex items-start gap-3.5">
            <Skeleton className="h-[52px] w-[52px] shrink-0 rounded-full" />
            <TextLines i={i} className="pt-1.5" />
            <Skeleton className="h-6 w-6 rounded-full" />
          </div>
          <div className="mt-4 flex gap-1.5">
            <Skeleton className="h-6 w-16 rounded-full" />
            <Skeleton className="h-6 w-14 rounded-full" />
          </div>
          <div className="mt-4 flex items-center justify-between">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-3 w-12" />
          </div>
        </div>
      ))}
    </div>
  </Loading>
);

/** Where each lane's bar starts and ends, as a share of the day. */
const LANES = [
  [14, 52],
  [16, 48],
  [18, 55],
  [15, 44],
  [22, 40],
  [17, 50],
];

/** DayLanes: a person, their day as a bar, and the hours worked. */
export const LanesSkeleton: React.FC = () => (
  <Loading label="Loading today's lanes" className="py-2">
    {LANES.map(([left, width], i) => (
      <div
        key={i}
        className="grid grid-cols-[230px_1fr_72px] items-center py-2"
      >
        <div className="flex min-w-0 items-center gap-3 pl-1 pr-4">
          <Skeleton className="h-[34px] w-[34px] shrink-0 rounded-full" />
          <TextLines i={i} />
        </div>
        <div className="relative h-8">
          <Skeleton
            className="!absolute inset-y-1 rounded-full"
            style={{ left: `${left}%`, width: `${width}%` }}
          />
        </div>
        <Skeleton className="ml-auto mr-1 h-3.5 w-11" />
      </div>
    ))}
  </Loading>
);

/** DayLedger: a week per card, a day per row. */
export const WeeksSkeleton: React.FC = () => (
  <Loading label="Loading days" className="space-y-4">
    {times(2, (w) => (
      <div
        key={w}
        className="overflow-hidden rounded-[26px] border border-[var(--deck-edge)] bg-[var(--deck-card)] shadow-[var(--deck-shadow)]"
      >
        <div className="flex items-center justify-between border-b border-dashed border-[var(--deck-line)] bg-[var(--deck-well)] px-5 py-3.5">
          <Skeleton className="h-3.5 w-40" />
          <Skeleton className="h-3 w-24" />
        </div>
        {times(5, (i) => (
          <div
            key={i}
            className="grid grid-cols-[64px_minmax(0,1fr)_minmax(140px,1.3fr)_110px_auto] items-center gap-4 border-b border-[var(--deck-line)] px-5 py-3 last:border-b-0"
          >
            <Skeleton className="h-11 w-11 rounded-xl" />
            <TextLines i={i} />
            <Skeleton className="h-1 w-full rounded-full" />
            <Skeleton className="h-6 w-20 rounded-full" />
            <Skeleton className="h-4 w-4 rounded-full" />
          </div>
        ))}
      </div>
    ))}
  </Loading>
);

/** PeopleDeck: a punch card per person, two weeks of days across it. */
export const PunchCardsSkeleton: React.FC = () => (
  <Loading
    label="Loading people"
    className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
  >
    {times(6, (i) => (
      <div
        key={i}
        className="relative overflow-hidden rounded-[26px] border border-[var(--deck-edge)] bg-[var(--deck-card)] p-5 shadow-[var(--deck-shadow)]"
      >
        <Skeleton className="!absolute inset-y-0 left-0 w-1.5 rounded-none" />
        <div className="flex items-center gap-3">
          <Skeleton className="h-11 w-11 shrink-0 rounded-full" />
          <TextLines i={i} />
          <span className="skeleton-breathe h-11 w-11 shrink-0 rounded-full border-4 border-[var(--deck-bone)]" />
        </div>
        <div className="mt-4 flex gap-[3px]">
          {times(14, (d) => (
            <Skeleton key={d} className="h-7 flex-1 rounded-[5px]" />
          ))}
        </div>
        <div className="mt-2 flex justify-between">
          <Skeleton className="h-2.5 w-16" />
          <Skeleton className="h-2.5 w-9" />
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 border-t border-dashed border-[var(--deck-line)] pt-3">
          {times(3, (k) => (
            <div key={k} className="space-y-2">
              <Skeleton className="h-2.5 w-11" />
              <Skeleton className="h-3.5 w-9" />
            </div>
          ))}
        </div>
      </div>
    ))}
  </Loading>
);

/** VoiceNote: the speech bubble, and the speaker under it. */
export const VoiceNotesSkeleton: React.FC = () => (
  <Loading
    label="Loading voices"
    className="grid grid-cols-1 gap-4 md:grid-cols-2"
  >
    {times(4, (i) => (
      <div key={i} className="deck-card !p-3">
        <div className="relative rounded-[20px] bg-[var(--deck-well)] px-4 pb-4 pt-3.5">
          <Skeleton className="h-6 w-28 rounded-full" />
          <Skeleton className={`mt-3.5 h-4 ${widthAt(i)}`} />
          <Skeleton className="mt-3 h-3 w-full" />
          <Skeleton className="mt-2 h-3 w-3/4" />
          <span className="absolute -bottom-[9px] left-7 h-[10px] w-[18px] bg-[var(--deck-well)] [clip-path:polygon(0_0,100%_0,30%_100%)]" />
        </div>
        <div className="flex items-center gap-3 px-2 pb-1 pt-4">
          <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
          <TextLines i={i + 1} />
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>
      </div>
    ))}
  </Loading>
);

/** HabitsCard: a label, its reading, and a thin meter. */
export const HabitRowsSkeleton: React.FC = () => (
  <Loading
    label="Loading habits"
    className="divide-y divide-[var(--deck-line)]"
  >
    {times(4, (i) => (
      <div key={i} className="py-3 first:pt-0 last:pb-0">
        <div className="flex items-center justify-between gap-3">
          <Skeleton className={`h-3.5 ${widthAt(i + 1)}`} />
          <Skeleton className="h-5 w-12" />
        </div>
        <Skeleton className="mt-2.5 h-1.5 w-full rounded-full" />
        <Skeleton className="mt-2 h-3 w-1/2" />
      </div>
    ))}
  </Loading>
);

/** A plain divided list of leave requests: type and dates, then a status. */
export const LeaveRowsSkeleton: React.FC<{
  rows?: number;
  className?: string;
}> = ({ rows = 4, className = "px-6 py-4" }) => (
  <div className="divide-y divide-gray-100 dark:divide-gray-700">
    {times(rows, (i) => (
      <div
        key={i}
        className={`flex items-start justify-between gap-4 ${className}`}
      >
        <TextLines i={i} />
        <Skeleton className="h-5 w-16 rounded-full" />
      </div>
    ))}
  </div>
);

/** Detail cards in a side drawer: a heading over a few label/value pairs. */
export const DrawerCardsSkeleton: React.FC<{ cards?: number }> = ({
  cards = 3,
}) => (
  <Loading label="Loading details" className="space-y-3.5">
    {times(cards, (i) => (
      <div
        key={i}
        className="rounded-[20px] border border-[var(--deck-line)] p-4"
      >
        <Skeleton className="h-4 w-32" />
        <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4">
          {times(4, (k) => (
            <div key={k} className="space-y-2">
              <Skeleton className="h-2.5 w-14" />
              <Skeleton className="h-3.5 w-24 max-w-full" />
            </div>
          ))}
        </div>
      </div>
    ))}
  </Loading>
);

/* ---------------------------- Panels with a hero -------------------------- */

/** VoiceHero: the headline, the wave beside it, and the five stages. */
export const VoiceHeroSkeleton: React.FC = () => (
  <Loading label="Loading voices" className="deck-card">
    <div className="flex items-start justify-between gap-6">
      <div className="min-w-0 max-w-[620px] flex-1">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="mt-3 h-8 w-4/5 rounded-xl" />
        <Skeleton className="mt-3 h-4 w-3/5" />
        <Skeleton className="mt-5 h-10 w-44 rounded-full" />
      </div>
      <div className="hidden h-24 items-end gap-1.5 sm:flex">
        {[34, 58, 82, 48, 96, 66, 40, 74, 52, 30].map((h, i) => (
          <Skeleton
            key={i}
            className="w-2 rounded-full"
            style={{ height: `${h}%` }}
          />
        ))}
      </div>
    </div>
    <Skeleton className="mt-7 h-2 w-full rounded-full" />
    <div className="mt-3 flex gap-1.5 overflow-hidden sm:grid sm:grid-cols-5">
      {times(5, (i) => (
        <div key={i} className="min-w-[112px] shrink-0 px-3.5 py-2.5 sm:min-w-0">
          <Skeleton className="h-3 w-20 max-w-full" />
          <Skeleton className="mt-2.5 h-6 w-8" />
        </div>
      ))}
    </div>
  </Loading>
);

/** TodayConsole: the state of the day, its clock, and the planned hours. */
export const ConsoleSkeleton: React.FC = () => (
  <Loading label="Loading today" className="deck-card !p-6 sm:!p-8">
    <div className="flex items-center justify-between gap-3">
      <Skeleton className="h-3 w-52" />
      <Skeleton className="h-7 w-28 rounded-full" />
    </div>
    <Skeleton className="mt-4 h-6 w-56 max-w-full" />
    <div className="mt-5 flex flex-wrap items-end gap-x-6 gap-y-3">
      <Skeleton className="h-16 w-72 max-w-full rounded-2xl" />
      <div className="space-y-2 pb-1">
        <Skeleton className="h-3.5 w-28" />
        <Skeleton className="h-3.5 w-36" />
      </div>
    </div>
    <Skeleton className="mt-6 h-3 w-full rounded-full" />
    <div className="mt-6 flex gap-3">
      <Skeleton className="h-12 w-36 rounded-full" />
      <Skeleton className="h-12 w-36 rounded-full" />
    </div>
  </Loading>
);

/** Dots in each column of the late chart: most are a little late. */
const STACKS = [2, 4, 5, 3, 4, 2, 3, 1, 2, 1, 0, 1, 0, 1];

/** DelaySpread: the zones along the axis, and the dots stacked in them. */
export const SpreadSkeleton: React.FC = () => (
  <Loading label="Loading late arrivals" className="relative h-40">
    <div className="absolute inset-0 grid grid-cols-[1fr_1.4fr_1.4fr_1fr] gap-1">
      {times(4, (i) => (
        <div key={i} className="rounded-2xl bg-[var(--deck-well)] p-3">
          <Skeleton className="h-3 w-16 max-w-full" />
        </div>
      ))}
    </div>
    <div className="absolute inset-x-4 bottom-3 flex items-end justify-between">
      {STACKS.map((n, i) => (
        <div key={i} className="flex w-3.5 flex-col gap-1">
          {times(n, (k) => (
            <Skeleton key={k} className="h-3.5 w-3.5 rounded-full" />
          ))}
        </div>
      ))}
    </div>
  </Loading>
);

/** Patterns, one person's mornings: the streak, then a bar per day. */
export const MorningsSkeleton: React.FC = () => (
  <Loading label="Loading mornings">
    <Skeleton className="h-10 w-14 rounded-xl" />
    <Skeleton className="mt-2 h-3 w-36" />
    <div className="mt-4 flex gap-1.5">
      {times(14, (i) => (
        <Skeleton key={i} className="h-9 flex-1 rounded-md" />
      ))}
    </div>
  </Loading>
);
