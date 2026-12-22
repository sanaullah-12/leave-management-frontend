import React, { useRef } from "react";
import {
  ArrowRightIcon,
  BookmarkIcon,
  CheckIcon,
  MegaphoneIcon,
  SparklesIcon,
} from "@heroicons/react/24/outline";
import {
  Card,
  CardHead,
  EmptyNote,
  Face,
  Shimmer,
} from "../dashboard/deck/primitives";
import { CountUp, useSeen } from "../dashboard/deck/motionKit";
import {
  CATEGORIES,
  ago,
  authorOf,
  catMeta,
  reactionTotal,
  type Announcement,
} from "./meta";

/**
 * The cards around the feed, each in the dashboard's card style:
 *  - LeadCard: the post that matters most right now (the first in the
 *    server's order: newest pinned, else newest).
 *  - ReadingCard: how much of the board you have read.
 *  - CategoryCard: what the board is made of; a bar filters the feed.
 *  - LovedCard: the posts people reacted to most.
 */

const topEmojis = (a: Announcement, n = 3) =>
  Object.entries(a.reactionCounts || {})
    .filter(([, c]) => c > 0)
    .sort((x, y) => y[1] - x[1])
    .slice(0, n);

/* ------------------------------------------------------------------ */

export const LeadCard: React.FC<{
  a?: Announcement;
  loading: boolean;
  onRead: (a: Announcement) => void;
}> = ({ a, loading, onRead }) => {
  if (loading)
    return (
      <Card>
        <Shimmer className="h-5 w-32" />
        <Shimmer className="mt-5 h-8 w-4/5" />
        <Shimmer className="mt-3 h-4 w-full" />
        <Shimmer className="mt-2 h-4 w-2/3" />
        <Shimmer className="mt-8 h-10 w-40 !rounded-full" />
      </Card>
    );
  if (!a)
    return (
      <Card>
        <CardHead title="Latest announcement" />
        <div className="mt-5">
          <EmptyNote icon={MegaphoneIcon} title="Nothing on the board yet" />
        </div>
      </Card>
    );

  const meta = catMeta(a.category);
  const Icon = meta.icon;
  const name = authorOf(a);
  const emojis = topEmojis(a);

  return (
    <Card className="flex flex-col overflow-hidden">
      {/* The category's icon, large and faint, marks the card. It sits in a
          wrapper because the deck's entrance sets opacity on the card's own
          children, which would otherwise undo the fade. */}
      <span
        aria-hidden
        className="pointer-events-none absolute -right-6 -top-8 h-48 w-48"
      >
        <Icon className="h-full w-full opacity-[0.06]" style={{ color: meta.solid }} />
      </span>
      <div className="relative flex flex-wrap items-center gap-2">
        <span
          className="inline-flex h-7 items-center gap-1.5 rounded-full pl-1 pr-3 text-[12px] font-semibold text-white"
          style={{ background: meta.solid }}
        >
          <span className="grid h-5 w-5 place-items-center rounded-full bg-white/20">
            <Icon className="h-3 w-3" />
          </span>
          {meta.label}
        </span>
        <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-[var(--deck-well)] px-2.5 text-[12px] font-semibold text-gray-600 dark:text-gray-300">
          {a.pinned ? (
            <>
              <BookmarkIcon className="h-3.5 w-3.5" />
              Pinned
            </>
          ) : (
            <>
              <SparklesIcon className="h-3.5 w-3.5" />
              Latest
            </>
          )}
        </span>
        {!a.hasRead && (
          <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-brand-50 px-2.5 text-[12px] font-semibold text-brand-700 dark:bg-brand-400/15 dark:text-brand-200">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
            New for you
          </span>
        )}
      </div>

      <h2 className="relative mt-5 max-w-[34ch] font-display text-[24px] font-bold leading-[1.15] tracking-[-0.03em] text-gray-900 dark:text-white xl:text-[28px]">
        {a.title}
      </h2>
      <p className="relative mt-3 line-clamp-3 max-w-[70ch] whitespace-pre-line text-[14px] leading-relaxed text-gray-500 dark:text-gray-400">
        {a.body}
      </p>

      <div className="relative mt-auto flex flex-wrap items-center justify-between gap-4 pt-6">
        <div className="flex items-center gap-3">
          <Face name={name} src={a.author?.profilePicture} size={38} />
          <div className="min-w-0">
            <p className="truncate text-[13.5px] font-semibold text-gray-900 dark:text-white">
              {name}
            </p>
            <p className="text-[12px] text-gray-500 dark:text-gray-400">
              {ago(a.createdAt)} - seen by {a.readCount}
            </p>
          </div>
          {emojis.length > 0 && (
            <span className="ml-2 hidden items-center gap-1 rounded-full bg-[var(--deck-well)] px-2.5 py-1 text-[13px] sm:inline-flex">
              {emojis.map(([e]) => (
                <span key={e}>{e}</span>
              ))}
              <span className="ml-1 text-[12px] font-semibold tabular-nums text-gray-500 dark:text-gray-400">
                {reactionTotal(a)}
              </span>
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => onRead(a)}
          className="deck-focus group inline-flex h-10 items-center gap-3 rounded-full bg-brand-600 pl-4 pr-1.5 text-[13px] font-semibold text-white transition-colors hover:bg-brand-700"
        >
          Read it
          <span className="grid h-7 w-7 place-items-center rounded-full bg-white/20 transition-transform group-hover:translate-x-0.5">
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </span>
        </button>
      </div>
    </Card>
  );
};

/* ------------------------------------------------------------------ */

export const ReadingCard: React.FC<{
  total: number;
  unread: number;
  loading: boolean;
  onMarkAll: () => void;
}> = ({ total, unread, loading, onMarkAll }) => {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useSeen(ref);
  const read = total - unread;
  const pct = total ? Math.round((read / total) * 100) : 100;
  const R = 52;
  const C = 2 * Math.PI * R;

  return (
    <Card className="flex flex-col">
      <CardHead
        title="Your reading"
        caption={
          unread
            ? `${unread} ${unread === 1 ? "post is" : "posts are"} waiting for you.`
            : "You're up to date with the board."
        }
      />
      <div ref={ref} className="mt-5 flex flex-1 items-center gap-6">
        <div className="relative h-[132px] w-[132px] shrink-0">
          <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
            <circle
              cx="60"
              cy="60"
              r={R}
              fill="none"
              strokeWidth="11"
              className="stroke-gray-200 dark:stroke-white/[0.12]"
            />
            <circle
              cx="60"
              cy="60"
              r={R}
              fill="none"
              strokeWidth="11"
              strokeLinecap="round"
              className="stroke-brand-600 dark:stroke-brand-400"
              strokeDasharray={C}
              strokeDashoffset={seen && !loading ? C * (1 - pct / 100) : C}
              style={{
                transition:
                  "stroke-dashoffset 2s cubic-bezier(0.25,0.6,0.3,1) .45s",
              }}
            />
          </svg>
          <span className="absolute inset-0 grid place-items-center text-center">
            <span>
              <span className="block font-display text-[28px] font-bold leading-none tabular-nums text-gray-900 dark:text-white">
                <CountUp value={loading ? 0 : pct} />%
              </span>
              <span className="mt-1 block text-[11px] font-medium text-gray-500 dark:text-gray-400">
                read
              </span>
            </span>
          </span>
        </div>
        <dl className="grid flex-1 gap-3">
          <div className="rounded-2xl bg-[var(--deck-well)] px-3.5 py-2.5">
            <dt className="text-[11.5px] font-medium text-gray-500 dark:text-gray-400">
              Read
            </dt>
            <dd className="font-display text-[20px] font-bold tabular-nums text-gray-900 dark:text-white">
              <CountUp value={read} />
            </dd>
          </div>
          <div className="rounded-2xl bg-[var(--deck-well)] px-3.5 py-2.5">
            <dt className="text-[11.5px] font-medium text-gray-500 dark:text-gray-400">
              Unread
            </dt>
            <dd className="font-display text-[20px] font-bold tabular-nums text-brand-700 dark:text-brand-300">
              <CountUp value={unread} />
            </dd>
          </div>
        </dl>
      </div>
      {unread > 0 && (
        <button
          type="button"
          onClick={onMarkAll}
          className="deck-focus mt-5 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full border border-[var(--deck-edge)] bg-[var(--deck-card)] text-[13px] font-semibold text-gray-800 transition-colors hover:text-brand-700 dark:text-gray-100 dark:hover:text-white"
        >
          <CheckIcon className="h-4 w-4" />
          Mark all as read
        </button>
      )}
    </Card>
  );
};

/* ------------------------------------------------------------------ */

export const CategoryCard: React.FC<{
  counts: Record<string, number>;
  total: number;
  active: string;
  onPick: (key: string) => void;
}> = ({ counts, total, active, onPick }) => {
  const ref = useRef<HTMLDivElement>(null);
  const grown = useSeen(ref);
  const max = Math.max(1, ...CATEGORIES.map((c) => counts[c.key] || 0));

  return (
    <Card className="!h-auto">
      <CardHead title="By category" caption="Pick one to filter the board." />
      <div ref={ref} className="mt-5 space-y-2">
        {CATEGORIES.map((c, i) => {
          const n = counts[c.key] || 0;
          const on = active === c.key;
          const Icon = c.icon;
          return (
            <button
              key={c.key}
              type="button"
              disabled={!n && !on}
              onClick={() => onPick(on ? "all" : c.key)}
              aria-pressed={on}
              className={`deck-focus group flex w-full items-center gap-3 rounded-2xl px-2 py-1.5 text-left transition-colors disabled:opacity-45 ${
                on ? "bg-[var(--deck-well)]" : "hover:bg-[var(--deck-well)]"
              }`}
            >
              <span
                className="grid h-8 w-8 shrink-0 place-items-center rounded-xl text-white"
                style={{ background: c.solid }}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="text-[13px] font-semibold text-gray-800 dark:text-gray-100">
                    {c.label}
                  </span>
                  <span className="text-[12px] font-semibold tabular-nums text-gray-500 dark:text-gray-400">
                    {n}
                    {total > 0 && (
                      <span className="font-normal text-gray-400">
                        {" "}
                        - {Math.round((n / total) * 100)}%
                      </span>
                    )}
                  </span>
                </span>
                <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-[var(--deck-well)] group-hover:bg-[var(--deck-line)]">
                  <span
                    className="block h-full rounded-full"
                    style={{
                      background: c.solid,
                      width: grown ? `${(n / max) * 100}%` : 0,
                      transition: `width 1s cubic-bezier(0.22,1,0.36,1) ${400 + i * 120}ms`,
                    }}
                  />
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </Card>
  );
};

/* ------------------------------------------------------------------ */

export const LovedCard: React.FC<{
  items: Announcement[];
  onOpen: (a: Announcement) => void;
}> = ({ items, onOpen }) => {
  const top = [...items]
    .filter((a) => reactionTotal(a) > 0)
    .sort((x, y) => reactionTotal(y) - reactionTotal(x))
    .slice(0, 4);

  return (
    <Card className="!h-auto">
      <CardHead title="Most reacted" caption="What the team responded to." />
      <div className="mt-5">
        {top.length === 0 ? (
          <EmptyNote icon={SparklesIcon} title="No reactions yet" />
        ) : (
          <ol className="space-y-1">
            {top.map((a, i) => (
              <li key={a._id}>
                <button
                  type="button"
                  onClick={() => onOpen(a)}
                  className="deck-focus flex w-full items-center gap-3 rounded-2xl px-2 py-2 text-left transition-colors hover:bg-[var(--deck-well)]"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--deck-well)] font-display text-[13px] font-bold tabular-nums text-gray-700 dark:text-gray-200">
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold text-gray-800 dark:text-gray-100">
                      {a.title}
                    </span>
                    <span className="mt-0.5 flex items-center gap-1 text-[12px] text-gray-500 dark:text-gray-400">
                      {topEmojis(a).map(([e, c]) => (
                        <span
                          key={e}
                          className="inline-flex items-center gap-0.5"
                        >
                          {e}
                          <span className="tabular-nums">{c}</span>
                        </span>
                      ))}
                    </span>
                  </span>
                  <span className="text-[13px] font-bold tabular-nums text-gray-900 dark:text-white">
                    {reactionTotal(a)}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>
    </Card>
  );
};
