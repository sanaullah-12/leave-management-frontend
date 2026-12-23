import React from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { CARD } from "../../lib/surfaces";
import {
  CardHeadSkeleton,
  ChartSkeleton,
  GaugeSkeleton,
  HeaderSkeleton,
  Loading,
  RingSkeleton,
  Skeleton,
  TextLines,
  times,
  widthAt,
} from "../Skeletons";
import { LeaveRowsSkeleton, PeopleSkeleton } from "./rows";

/**
 * Placeholders for whole screens. Each keeps its page's own grid, so the
 * cards are already where they will be when the data arrives. RouteFallback
 * picks the matching one while a page's code is still downloading, so opening
 * a page shows one skeleton from the click to the content, not two.
 */

const PHONE = "(max-width: 1023px)";

/** The large rounded panel the leave and calendar screens open with. */
const HeroShell: React.FC<{
  className?: string;
  children: React.ReactNode;
}> = ({ className = "p-6 sm:p-8", children }) => (
  <section
    className={`rounded-[32px] border border-[var(--deck-edge)] bg-[var(--deck-card)] shadow-[var(--deck-shadow)] ${className}`}
  >
    {children}
  </section>
);

/** A small figure in a hero: icon and label, then the reading. */
const HeroTile: React.FC = () => (
  <div className="min-w-0 rounded-[20px] border border-[var(--deck-edge)] p-4">
    <div className="flex items-center gap-2">
      <Skeleton className="h-7 w-7 shrink-0 rounded-lg" />
      <Skeleton className="h-3 w-20" />
    </div>
    <Skeleton className="mt-3 h-6 w-16" />
    <Skeleton className="mt-2 h-3 w-24 max-w-full" />
  </div>
);

/* ------------------------------- Dashboard ------------------------------- */

const TodaySkeleton = () => (
  <div className="deck-card flex h-full flex-col">
    <div className="flex items-start justify-between">
      <div>
        <Skeleton className="h-3 w-14" />
        <Skeleton className="mt-2 h-3.5 w-36" />
      </div>
      <Skeleton className="h-7 w-28 rounded-full" />
    </div>
    <div className="mt-5 flex items-center justify-between gap-4">
      <div>
        <Skeleton className="h-11 w-28 rounded-xl" />
        <Skeleton className="mt-2.5 h-3.5 w-24" />
      </div>
      <RingSkeleton size={92} />
    </div>
    <div className="mt-4 grid grid-cols-2 gap-2">
      {times(4, (i) => (
        <div
          key={i}
          className="flex items-center gap-2 rounded-2xl bg-[var(--deck-well)] px-2 py-2"
        >
          <Skeleton className="h-7 w-7 shrink-0 rounded-full" />
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-6" />
            <Skeleton className="h-2.5 w-12" />
          </div>
        </div>
      ))}
    </div>
    <div className="mt-auto pt-4">
      <Skeleton className="h-9 w-44 rounded-full" />
    </div>
  </div>
);

const TrendSkeleton = () => (
  <div className="deck-card deck-card--tint flex h-full flex-col">
    <div className="flex items-center justify-between gap-4">
      <div className="flex gap-6">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-4 w-16" />
      </div>
      <Skeleton className="h-8 w-32 rounded-full" />
    </div>
    <Skeleton className="mt-5 h-8 w-24" />
    <Skeleton className="mt-2 h-3.5 w-36" />
    <ChartSkeleton className="mt-6 h-[200px]" />
  </div>
);

const BandSkeleton = () => (
  <div className="deck-card h-full">
    <CardHeadSkeleton action />
    <Skeleton className="mt-5 h-2.5 w-full rounded-full" />
    <div className="mt-3 flex gap-5">
      {times(3, (i) => (
        <Skeleton key={i} className="h-3 w-20" />
      ))}
    </div>
    <div className="mt-5 grid grid-cols-2 overflow-hidden rounded-2xl border border-[var(--deck-line)] lg:grid-cols-4">
      {times(4, (i) => (
        <div
          key={i}
          className={`border-[var(--deck-line)] p-4 sm:p-5 ${i % 2 ? "border-l" : ""} ${i > 1 ? "border-t lg:border-t-0" : ""} ${i ? "lg:border-l" : ""}`}
        >
          <div className="flex items-center gap-2">
            <Skeleton className="h-7 w-7 shrink-0 rounded-lg" />
            <Skeleton className="h-3 w-16" />
          </div>
          <Skeleton className="mt-3 h-8 w-14" />
          <Skeleton className="mt-2 h-3 w-24 max-w-full" />
        </div>
      ))}
    </div>
  </div>
);

const PeopleTodaySkeleton = () => (
  <div className="deck-card h-full">
    <CardHeadSkeleton action />
    <div className="mt-5 space-y-3.5">
      {times(5, (i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
          <TextLines i={i} />
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>
      ))}
    </div>
  </div>
);

export const DashboardSkeleton: React.FC<{ isAdmin?: boolean }> = ({
  isAdmin = true,
}) => {
  const isPhone = useMediaQuery(PHONE);
  const header = (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0 flex-1 basis-72">
        <Skeleton className="h-3.5 w-44" />
        <Skeleton className="mt-3 h-9 w-72 max-w-full rounded-xl" />
        <Skeleton className="mt-3 h-4 w-96 max-w-full" />
      </div>
      <div className="flex gap-2.5">
        {!isPhone && <Skeleton className="h-10 w-24 rounded-full" />}
        <Skeleton className="h-10 w-40 rounded-full" />
      </div>
    </div>
  );

  if (isPhone)
    return (
      <Loading label="Loading your dashboard">
        {header}
        <div className="mb-4 mt-6 flex justify-around border-b border-[var(--deck-line)] pb-3">
          {times(3, (i) => (
            <Skeleton key={i} className="h-4 w-16" />
          ))}
        </div>
        <div className="grid gap-4 pb-4">
          <TodaySkeleton />
          <TrendSkeleton />
          <PeopleTodaySkeleton />
        </div>
      </Loading>
    );

  return (
    <Loading label="Loading your dashboard" className="space-y-7 pb-6">
      {header}
      <div className="grid grid-cols-12 gap-6">
        <div className="col-span-12 lg:col-span-5 xl:col-span-4">
          <TodaySkeleton />
        </div>
        <div className="col-span-12 lg:col-span-7 xl:col-span-8">
          <TrendSkeleton />
        </div>
        <div
          className={
            isAdmin ? "col-span-12" : "col-span-12 lg:col-span-7 xl:col-span-8"
          }
        >
          <BandSkeleton />
        </div>
        {!isAdmin && (
          <div className="deck-card col-span-12 lg:col-span-5 xl:col-span-4">
            <CardHeadSkeleton />
            <Skeleton className="mt-5 h-10 w-28 rounded-xl" />
            <div className="mt-6 space-y-5">
              {times(3, (i) => (
                <div key={i}>
                  <div className="flex justify-between">
                    <Skeleton className="h-3.5 w-24" />
                    <Skeleton className="h-3.5 w-10" />
                  </div>
                  <Skeleton className="mt-2 h-2 w-full rounded-full" />
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="col-span-12 lg:col-span-7 xl:col-span-5">
          <PeopleTodaySkeleton />
        </div>
        <div className="deck-card col-span-12 lg:col-span-5 xl:col-span-4">
          <CardHeadSkeleton />
          <div className="mt-8">
            <GaugeSkeleton />
          </div>
          <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-3">
            {times(4, (i) => (
              <Skeleton key={i} className="h-3.5" />
            ))}
          </div>
        </div>
        <div className="deck-card deck-card--accent col-span-12 lg:col-span-5 xl:col-span-3">
          <CardHeadSkeleton />
          <Skeleton className="mt-6 h-14 w-20 rounded-xl" />
          <Skeleton className="mt-4 h-4 w-32" />
          <div className="mt-6 space-y-4">
            <TextLines />
            <TextLines i={2} />
          </div>
        </div>
        <div className="deck-card col-span-12 lg:col-span-7 xl:col-span-8">
          <CardHeadSkeleton action />
          <div className="mt-5 space-y-2.5">
            {times(5, (i) => (
              <div
                key={i}
                className="flex items-center gap-3.5 rounded-2xl border border-[var(--deck-line)] px-3 py-2.5"
              >
                <Skeleton className="h-12 w-11 shrink-0 rounded-xl" />
                <TextLines i={i} />
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
            ))}
          </div>
        </div>
        <div className="deck-card flex flex-col col-span-12 lg:col-span-5 xl:col-span-4">
          <CardHeadSkeleton />
          <div className="mt-6 flex min-h-[200px] flex-1 items-end gap-4">
            {[88, 60, 42, 26].map((h) => (
              <Skeleton
                key={h}
                className="flex-1 rounded-2xl"
                style={{ height: `${h}%` }}
              />
            ))}
          </div>
        </div>
      </div>
    </Loading>
  );
};

/* ----------------------------- Leave requests ---------------------------- */

const SectionRule = () => (
  <div className="mb-3 flex items-center gap-3 px-1">
    <Skeleton className="h-3 w-28" />
    <Skeleton className="h-5 w-7 rounded-full" />
    <span className="h-px flex-1 bg-[var(--deck-line)]" />
  </div>
);

export const LeavesSkeleton: React.FC = () => (
  <Loading label="Loading leave requests" className="space-y-6">
    <HeroShell>
      <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 flex-1">
          <Skeleton className="h-7 w-56 rounded-full" />
          <Skeleton className="mt-4 h-10 w-72 max-w-full rounded-xl" />
          <Skeleton className="mt-4 h-4 w-full max-w-md" />
          <Skeleton className="mt-2 h-4 w-3/5 max-w-xs" />
          <div className="mt-6 flex gap-2.5">
            <Skeleton className="h-11 w-40 rounded-full" />
            <Skeleton className="h-11 w-11 rounded-full" />
          </div>
        </div>
        <div className="shrink-0">
          <GaugeSkeleton />
          <div className="mt-4 flex justify-center gap-4">
            {times(3, (i) => (
              <Skeleton key={i} className="h-3 w-16" />
            ))}
          </div>
        </div>
      </div>
      <div className="mt-8 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {times(4, (i) => (
          <HeroTile key={i} />
        ))}
      </div>
    </HeroShell>

    {/* Phones and tablets: the status pills, then one ticket per request. */}
    <div className="xl:hidden">
      <Skeleton className="mb-4 h-11 w-full rounded-full" />
      <SectionRule />
      <div className="flex flex-col gap-3">
        {times(4, (i) => (
          <div
            key={i}
            className="flex overflow-hidden rounded-[20px] border border-[var(--deck-edge)] bg-[var(--deck-card)]"
          >
            <div className="flex w-[68px] flex-none flex-col items-center justify-center gap-2 bg-[var(--deck-well)] py-6">
              <Skeleton className="h-2.5 w-7" />
              <Skeleton className="h-6 w-8" />
            </div>
            <div className="min-w-0 flex-1 px-4 py-4">
              <TextLines i={i} />
              <Skeleton className="mt-3 h-[22px] w-20 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </div>

    {/* Desktop: the filter dock, the tickets, and the selected request. */}
    <div className="hidden xl:block">
      <div className="flex items-center gap-3 rounded-full border border-[var(--deck-edge)] bg-[var(--deck-card)] p-2 shadow-[var(--deck-shadow)]">
        <Skeleton className="h-10 w-96 rounded-full" />
        <Skeleton className="ml-auto h-10 w-32 rounded-full" />
        <Skeleton className="h-10 w-60 rounded-full" />
      </div>
      <div className="mt-6 grid grid-cols-[minmax(0,1fr)_minmax(380px,430px)] items-start gap-6">
        <div>
          <SectionRule />
          <div className="space-y-3">
            {times(5, (i) => (
              <div
                key={i}
                className="flex overflow-hidden rounded-[22px] border border-[var(--deck-edge)] bg-[var(--deck-card)]"
              >
                <div className="flex w-[92px] flex-none flex-col items-center justify-center gap-2 bg-[var(--deck-well)] py-6">
                  <Skeleton className="h-2.5 w-8" />
                  <Skeleton className="h-7 w-10" />
                </div>
                <div className="flex min-w-0 flex-1 items-center gap-3.5 px-5 py-4">
                  <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
                  <TextLines i={i} />
                  <Skeleton className="h-7 w-24 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="min-h-[460px] rounded-[28px] border border-[var(--deck-edge)] bg-[var(--deck-card)] p-6 shadow-[var(--deck-shadow)]">
          <div className="flex items-center gap-3.5">
            <Skeleton className="h-12 w-12 shrink-0 rounded-full" />
            <TextLines />
            <Skeleton className="h-6 w-20 rounded-full" />
          </div>
          <div className="mt-6 grid grid-cols-[1fr_auto_1fr] items-center gap-4 rounded-[20px] bg-[var(--deck-well)] p-4">
            <TextLines i={1} />
            <Skeleton className="h-6 w-14 rounded-full" />
            <TextLines i={1} />
          </div>
          <Skeleton className="mt-6 h-3 w-16" />
          <Skeleton className="mt-3 h-3.5 w-full" />
          <Skeleton className="mt-2 h-3.5 w-4/5" />
          <div className="mt-6 space-y-5">
            {times(3, (i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-7 w-7 shrink-0 rounded-full" />
                <TextLines i={i} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  </Loading>
);

/* ----------------------------- Leave calendar ---------------------------- */

/** Bars laid over the month, as [week, first column, days]. */
const SPANS = [
  [0, 2, 3],
  [1, 0, 2],
  [1, 4, 1],
  [2, 1, 4],
  [3, 3, 2],
  [4, 0, 3],
];

export const CalendarSkeleton: React.FC = () => (
  <Loading
    label="Loading the calendar"
    className="space-y-5 pb-6 sm:space-y-6"
  >
    <HeroShell className="p-5 sm:p-8">
      <div className="flex flex-col gap-8 xl:flex-row xl:items-center xl:justify-between">
        <div className="min-w-0 flex-1">
          <Skeleton className="h-7 w-36 rounded-full" />
          <Skeleton className="mt-4 h-11 w-80 max-w-full rounded-xl sm:h-14" />
          <Skeleton className="mt-3 h-4 w-full max-w-md" />
          <div className="mt-6 flex flex-wrap gap-2.5">
            <Skeleton className="h-11 w-11 rounded-full" />
            <Skeleton className="h-11 w-11 rounded-full" />
            <Skeleton className="h-11 w-20 rounded-full" />
            <Skeleton className="h-11 w-60 rounded-full" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 xl:w-[460px] xl:shrink-0">
          {times(4, (i) => (
            <HeroTile key={i} />
          ))}
        </div>
      </div>
    </HeroShell>

    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex gap-2 overflow-hidden">
        {times(4, (i) => (
          <Skeleton key={i} className="h-9 w-24 shrink-0 rounded-full" />
        ))}
      </div>
      <div className="flex gap-4">
        {times(3, (i) => (
          <Skeleton key={i} className="h-4 w-20" />
        ))}
      </div>
    </div>

    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
      <section className="min-w-0 overflow-hidden rounded-[28px] border border-[var(--deck-edge)] bg-[var(--deck-card)] shadow-[var(--deck-shadow)] lg:col-span-8">
        <div className="grid grid-cols-7 border-b border-[var(--deck-line)] px-1.5 sm:px-3">
          {times(7, (i) => (
            <div key={i} className="py-3.5">
              <Skeleton className="mx-auto h-3 w-5 sm:w-8" />
            </div>
          ))}
        </div>
        <div className="p-1.5 sm:p-3">
          {times(5, (week) => (
            <div key={week} className="relative h-[66px] lg:h-[124px]">
              <div className="grid h-full grid-cols-7 gap-1 py-0.5 sm:gap-1.5">
                {times(7, (day) => (
                  <div
                    key={day}
                    className={`rounded-[14px] pt-1.5 sm:rounded-[16px] lg:px-2.5 lg:pt-2 ${day > 4 ? "bg-[var(--deck-well)]" : ""}`}
                  >
                    <Skeleton className="mx-auto h-6 w-6 rounded-full lg:mx-0" />
                  </div>
                ))}
              </div>
              {SPANS.filter(([w]) => w === week).map(([, col, days]) => (
                <Skeleton
                  key={col}
                  className="!absolute top-9 h-[5px] rounded-full lg:top-10 lg:h-[22px] lg:rounded-[10px]"
                  style={{
                    left: `calc(${(col / 7) * 100}% + 8px)`,
                    width: `calc(${(days / 7) * 100}% - 16px)`,
                  }}
                />
              ))}
            </div>
          ))}
        </div>
      </section>

      <div className="space-y-5 lg:col-span-4">
        {[3, 4].map((rows, panel) => (
          <section
            key={panel}
            className="rounded-[28px] border border-[var(--deck-edge)] bg-[var(--deck-card)] p-5 shadow-[var(--deck-shadow)] sm:p-6"
          >
            <Skeleton className="h-3 w-24" />
            {panel === 0 && <Skeleton className="mt-3 h-7 w-44" />}
            <div className="mt-5 space-y-4">
              {times(rows, (i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="h-11 w-11 shrink-0 rounded-[14px]" />
                  <TextLines i={i} />
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  </Loading>
);

/* ------------------------------ Leave policy ----------------------------- */

export const PolicySkeleton: React.FC = () => (
  <Loading label="Loading leave policies" className="space-y-6">
    <HeaderSkeleton />
    <div className={`${CARD} overflow-hidden`}>
      <div className="flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7">
        <div className="flex items-center gap-5">
          <Skeleton className="h-20 w-20 shrink-0 rounded-2xl" />
          <div>
            <Skeleton className="h-3 w-36" />
            <Skeleton className="mt-2.5 h-6 w-48" />
            <Skeleton className="mt-2.5 h-3.5 w-56 max-w-full" />
          </div>
        </div>
        <div className="flex gap-3">
          {times(3, (i) => (
            <Skeleton key={i} className="h-[66px] w-[72px] rounded-xl" />
          ))}
        </div>
      </div>
      <Skeleton className="h-2 w-full rounded-none" />
    </div>
    <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
      {times(3, (i) => (
        <div key={i} className={`${CARD} p-6`}>
          <div className="flex items-start justify-between">
            <Skeleton className="h-12 w-12 rounded-xl" />
            <div className="flex flex-col items-end">
              <Skeleton className="h-10 w-14" />
              <Skeleton className="mt-2 h-3 w-16" />
            </div>
          </div>
          <Skeleton className="mt-5 h-5 w-32" />
          <Skeleton className="mt-2.5 h-3.5 w-full" />
          <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-4 dark:border-white/5">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
        </div>
      ))}
    </div>
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
      <div className={`${CARD} p-6 xl:col-span-2`}>
        <Skeleton className="h-5 w-52" />
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {times(3, (i) => (
            <Skeleton key={i} className="h-[84px] rounded-xl" />
          ))}
        </div>
      </div>
      <div className={`${CARD} p-6`}>
        <Skeleton className="h-4 w-36" />
        <Skeleton className="mt-4 h-3.5 w-full" />
        <Skeleton className="mt-2.5 h-3.5 w-full" />
        <Skeleton className="mt-2.5 h-3.5 w-2/3" />
      </div>
    </div>
  </Loading>
);

/* ------------------------------ Notifications ---------------------------- */

export const NotificationsSkeleton: React.FC = () => (
  <Loading label="Loading notifications" className="space-y-6 pb-12">
    <HeaderSkeleton />
    <div className="grid grid-cols-12 items-start gap-6">
      <div className="deck-card hidden lg:order-2 lg:col-span-5 lg:block xl:col-span-4">
        <CardHeadSkeleton />
        <div className="mt-4 space-y-1.5">
          {times(5, (i) => (
            <div
              key={i}
              className="flex h-11 items-center gap-2.5 px-3"
            >
              <Skeleton className="h-5 w-5 shrink-0 rounded-md" />
              <Skeleton className={`h-3.5 ${widthAt(i)}`} />
              <Skeleton className="ml-auto h-3.5 w-5" />
            </div>
          ))}
        </div>
      </div>
      <div className="deck-card col-span-12 !px-3 sm:!px-5 lg:order-1 lg:col-span-7 xl:col-span-8">
        <div className="flex flex-wrap items-center gap-3 px-1 sm:px-2">
          <Skeleton className="h-11 w-40 rounded-full" />
          <Skeleton className="h-11 min-w-[180px] flex-1 rounded-full" />
        </div>
        <div className="mt-3 flex gap-1.5 overflow-hidden px-1 sm:px-2 lg:hidden">
          {times(4, (i) => (
            <Skeleton key={i} className="h-10 w-28 shrink-0 rounded-full" />
          ))}
        </div>
        <Skeleton className="mb-2 ml-4 mt-6 h-3 w-16" />
        {times(6, (i) => (
          <div key={i} className="flex gap-3.5 px-3 py-3.5 sm:px-4">
            <Skeleton className="h-[42px] w-[42px] shrink-0 rounded-full" />
            <div className="min-w-0 flex-1 pt-1">
              <div className="flex items-center justify-between gap-4">
                <Skeleton className={`h-4 ${widthAt(i)}`} />
                <Skeleton className="h-3 w-16 shrink-0" />
              </div>
              <Skeleton className="mt-3 h-3.5 w-4/5" />
              <Skeleton className="mt-4 h-3.5 w-28" />
            </div>
          </div>
        ))}
      </div>
    </div>
  </Loading>
);

/* ------------------------------- Departments ----------------------------- */

/** The grid alone: the page keeps its real header while this loads. */
export const DepartmentCardsSkeleton: React.FC = () => (
  <Loading
    label="Loading departments"
    className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
  >
    {times(6, (i) => (
      <div key={i} className="surface-card p-5">
        <div className="flex items-start justify-between">
          <Skeleton className="h-11 w-11 rounded-xl" />
          <Skeleton className="h-7 w-8" />
        </div>
        <Skeleton className={`mt-5 h-4 ${widthAt(i)}`} />
        <Skeleton className="mt-2 h-3.5 w-20" />
        <div className="mt-4 flex -space-x-2">
          {times(4, (k) => (
            <span
              key={k}
              className="rounded-full bg-[var(--deck-card)] ring-2 ring-[color:var(--deck-card)]"
            >
              <Skeleton className="h-8 w-8 rounded-full" />
            </span>
          ))}
        </div>
      </div>
    ))}
  </Loading>
);

/* --------------------------------- My team ------------------------------- */

/** The roster alone: the page keeps its real header and filters. */
export const TeamCardsSkeleton: React.FC = () => (
  <Loading label="Loading your team">
    {/* Phones: a heading and index rows. */}
    <div className="lg:hidden">
      <Skeleton className="h-6 w-28" />
      <Skeleton className="mt-2.5 h-3.5 w-24" />
      <div className="mt-5 flex flex-col gap-3.5">
        {times(6, (i) => (
          <div
            key={i}
            className="glass-card flex items-center gap-3 rounded-[18px] px-4 py-4"
          >
            <TextLines i={i} />
            <Skeleton className="h-6 w-20 rounded-lg" />
          </div>
        ))}
      </div>
    </div>

    <div className="hidden gap-5 lg:grid lg:grid-cols-3">
      {times(6, (i) => (
        <div key={i} className="glass-card rounded-2xl p-4">
          <div className="flex justify-end">
            <Skeleton className="h-7 w-28 rounded-xl" />
          </div>
          <div className="mt-2.5 flex items-center gap-3">
            <Skeleton className="h-12 w-12 shrink-0 rounded-full" />
            <TextLines i={i} />
            <Skeleton className="h-6 w-16 rounded-full" />
          </div>
          <div className="mt-4 grid grid-cols-3 gap-1.5">
            {times(3, (k) => (
              <Skeleton key={k} className="h-8 rounded-lg" />
            ))}
          </div>
          <hr className="my-3 border-gray-100 dark:border-white/10" />
          <Skeleton className="h-4 w-28" />
          <div className="mt-3 grid grid-cols-3 divide-x divide-[var(--deck-line)] rounded-2xl bg-[var(--deck-well)] p-3">
            {times(3, (k) => (
              <div key={k} className="flex flex-col items-center gap-2">
                <Skeleton className="h-3 w-12" />
                <Skeleton className="h-6 w-8" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  </Loading>
);

/* ----------------------------- Employee record --------------------------- */

const FactGrid: React.FC<{ n: number; className: string }> = ({
  n,
  className,
}) => (
  <div className={`grid ${className}`}>
    {times(n, (i) => (
      <div key={i} className="space-y-2">
        <Skeleton className="h-2.5 w-16" />
        <Skeleton className={`h-4 ${widthAt(i)}`} />
      </div>
    ))}
  </div>
);

export const EmployeeDetailSkeleton: React.FC = () => {
  const isPhone = useMediaQuery(PHONE);

  if (isPhone) {
    const card =
      "rounded-[20px] border border-black/[0.06] bg-[var(--card-surface)] p-4 dark:border-white/[0.07]";
    return (
      <Loading label="Loading profile" className="space-y-4">
        <div className="flex items-center justify-between py-1">
          <Skeleton className="h-[34px] w-[34px] rounded-full" />
          <Skeleton className="h-4 w-32" />
          <span className="w-[34px]" />
        </div>
        <div className="flex items-center gap-3">
          <Skeleton className="h-[58px] w-[58px] shrink-0 rounded-[18px]" />
          <TextLines />
        </div>
        <Skeleton className="h-11 w-full rounded-[13px]" />
        <Skeleton className="h-[46px] w-full rounded-[13px]" />
        <div className={card}>
          <Skeleton className="mb-5 h-4 w-40" />
          <FactGrid n={6} className="grid-cols-2 gap-x-2.5 gap-y-5" />
        </div>
        <div className={card}>
          <Skeleton className="mb-4 h-4 w-28" />
          <div className="grid grid-cols-2 gap-2">
            {times(4, (i) => (
              <Skeleton key={i} className="h-[72px] rounded-[14px]" />
            ))}
          </div>
        </div>
      </Loading>
    );
  }

  return (
    <Loading label="Loading profile" className="space-y-6">
      <HeaderSkeleton />
      <div className={`${CARD} p-6`}>
        <div className="flex items-center gap-4">
          <Skeleton className="h-16 w-16 shrink-0 rounded-full" />
          <div>
            <Skeleton className="h-6 w-48" />
            <Skeleton className="mt-2 h-3.5 w-36" />
            <Skeleton className="mt-2.5 h-5 w-16 rounded-full" />
          </div>
        </div>
        <FactGrid
          n={6}
          className="mt-6 grid-cols-3 gap-x-6 gap-y-4 border-t border-gray-100 pt-5 dark:border-white/5 lg:grid-cols-6"
        />
      </div>
      <div className={`${CARD} p-6`}>
        <Skeleton className="h-4 w-28" />
        <Skeleton className="mt-2 h-3 w-40" />
        <div className="mt-5 flex gap-8">
          <div className="w-44 shrink-0 border-r border-gray-100 pr-8 dark:border-white/5">
            <Skeleton className="h-9 w-16" />
            <Skeleton className="mt-2.5 h-3.5 w-28" />
          </div>
          <div className="grid flex-1 grid-cols-3 gap-6">
            {times(3, (i) => (
              <div key={i}>
                <div className="flex justify-between">
                  <Skeleton className="h-3.5 w-24" />
                  <Skeleton className="h-3.5 w-8" />
                </div>
                <Skeleton className="mt-3 h-2 w-full rounded-full" />
                <Skeleton className="mt-2.5 h-3 w-20" />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-5">
        <div className={`${CARD} col-span-2 p-6`}>
          <Skeleton className="h-4 w-28" />
          <Skeleton className="mt-2 h-3 w-48" />
          <ChartSkeleton className="mt-5 h-56" />
        </div>
        <div className={`${CARD} p-6`}>
          <Skeleton className="h-4 w-28" />
          <Skeleton className="mt-2 h-3 w-40" />
          <div className="mt-5 flex h-56 flex-col items-center justify-center gap-5">
            <RingSkeleton size={128} stroke={20} />
            <div className="flex gap-4">
              {times(3, (i) => (
                <Skeleton key={i} className="h-3.5 w-14" />
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className={`${CARD} overflow-hidden`}>
        <div className="p-6 pb-4">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="mt-2 h-3 w-36" />
        </div>
        <LeaveRowsSkeleton />
      </div>
    </Loading>
  );
};

/* --------------------------------- Payroll ------------------------------- */

/** The four payroll panels under the header. */
export const PayrollPanelsSkeleton: React.FC = () => (
  <Loading
    label="Loading payroll"
    className="grid grid-cols-1 gap-4 xl:grid-cols-3"
  >
    <div className="glass-card rounded-2xl p-5 xl:col-span-2">
      <CardHeadSkeleton action />
      <div className="mt-4 flex items-center gap-3">
        <Skeleton className="h-9 w-44" />
        <Skeleton className="h-6 w-24 rounded-full" />
      </div>
      <ChartSkeleton className="mt-4 h-52" />
    </div>
    <div className="glass-card rounded-2xl p-5">
      <CardHeadSkeleton action />
      <div className="mt-5 grid grid-cols-3 gap-4">
        {times(3, (i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-3 w-12" />
            <Skeleton className="h-5 w-16 max-w-full" />
          </div>
        ))}
      </div>
      <div className="mt-8">
        <GaugeSkeleton />
      </div>
    </div>
    <div className="glass-card rounded-2xl p-5 xl:col-span-2">
      <CardHeadSkeleton action />
      <div className="mt-5 space-y-4">
        {times(5, (i) => (
          <div key={i} className="flex items-center gap-3">
            <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
            <TextLines i={i} />
            <Skeleton className="hidden h-3.5 w-24 sm:block" />
            <Skeleton className="h-4 w-20" />
          </div>
        ))}
      </div>
    </div>
    <div className="glass-card rounded-2xl p-5">
      <CardHeadSkeleton />
      <div className="mt-5 space-y-5">
        {times(4, (i) => (
          <div key={i} className="flex items-center gap-3">
            <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
            <TextLines i={i} />
          </div>
        ))}
      </div>
    </div>
  </Loading>
);

/* ------------------------------ Route fallback --------------------------- */

/** A hero over panels: attendance, late time, announcements and the like. */
const DeckPageSkeleton: React.FC = () => (
  <Loading className="space-y-6 pb-6">
    <HeroShell>
      <Skeleton className="h-7 w-40 rounded-full" />
      <Skeleton className="mt-4 h-10 w-80 max-w-full rounded-xl" />
      <Skeleton className="mt-4 h-4 w-full max-w-md" />
      <div className="mt-8 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {times(4, (i) => (
          <HeroTile key={i} />
        ))}
      </div>
    </HeroShell>
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="deck-card lg:col-span-8">
        <CardHeadSkeleton action />
        <div className="mt-6 space-y-2">
          {times(5, (i) => (
            <div
              key={i}
              className="flex items-center gap-3.5 rounded-2xl bg-[var(--deck-well)] px-4 py-3"
            >
              <Skeleton className="h-10 w-10 shrink-0 rounded-xl" />
              <TextLines i={i} />
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
          ))}
        </div>
      </div>
      <div className="deck-card lg:col-span-4">
        <CardHeadSkeleton />
        <div className="mt-6 space-y-4">
          {times(4, (i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
              <TextLines i={i} />
            </div>
          ))}
        </div>
      </div>
    </div>
  </Loading>
);

const DirectorySkeleton: React.FC = () => (
  <div className="space-y-6 pb-6">
    <HeaderSkeleton />
    <div className="deck-card">
      <CardHeadSkeleton action />
      <div className="mt-6">
        <PeopleSkeleton />
      </div>
    </div>
  </div>
);

const withHeader = (body: React.ReactNode, action = false) => (
  <div className="space-y-6">
    <HeaderSkeleton action={action} />
    {body}
  </div>
);

const skeletonFor = (path: string, isAdmin: boolean) => {
  if (/^\/employees\/[^/]+/.test(path)) return <EmployeeDetailSkeleton />;
  if (path.startsWith("/payroll"))
    return withHeader(<PayrollPanelsSkeleton />, true);
  switch (path.replace(/\/+$/, "")) {
    case "":
    case "/dashboard":
      return <DashboardSkeleton isAdmin={isAdmin} />;
    case "/leaves":
      return <LeavesSkeleton />;
    case "/leave-calendar":
      return <CalendarSkeleton />;
    case "/leave-policies":
      return <PolicySkeleton />;
    case "/notifications":
      return <NotificationsSkeleton />;
    case "/departments":
      return withHeader(<DepartmentCardsSkeleton />);
    case "/team":
      return withHeader(<TeamCardsSkeleton />);
    case "/employees":
      return <DirectorySkeleton />;
    default:
      return <DeckPageSkeleton />;
  }
};

/** Shown while a page's code downloads: that page's own skeleton. */
export const RouteFallback: React.FC = () => {
  const { pathname } = useLocation();
  const { user } = useAuth();
  // Held from the first render: the location moves on before an outgoing
  // page has finished leaving, and it should not change shape on the way.
  const [path] = React.useState(pathname);
  return skeletonFor(path, user?.role === "admin");
};
