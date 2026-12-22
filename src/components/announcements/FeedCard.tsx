import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  BookmarkIcon,
  BookmarkSlashIcon,
  ChevronDownIcon,
  ClockIcon,
  EyeIcon,
  FaceSmileIcon,
  LockClosedIcon,
  MagnifyingGlassIcon,
  MegaphoneIcon,
  PencilSquareIcon,
  TrashIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import {
  Card,
  CardHead,
  EmptyNote,
  Face,
  Shimmer,
} from "../dashboard/deck/primitives";
import Reactions from "./Reactions";
import {
  CATEGORIES,
  ago,
  authorOf,
  catMeta,
  expiryNote,
  grouped,
  reactionTotal,
  wasEdited,
  type Announcement,
} from "./meta";

/**
 * Every post on the board, in the dashboard's row style: a calendar leaf for
 * the day it went up (its band in the category's colour), the headline, who
 * posted it and when, and its marks. A row opens in place to show the whole
 * message and the reactions; opening a post counts as reading it. Rows are
 * grouped Pinned / Today / Yesterday / This week / Earlier, keeping the
 * server's order (pinned first, then newest) inside each group.
 */

export interface FeedActions {
  onToggle: (a: Announcement) => void;
  onReact: (a: Announcement, emoji: string) => void;
  onEdit: (a: Announcement) => void;
  onPin: (a: Announcement) => void;
  onDelete: (a: Announcement) => void;
}

interface Props extends FeedActions {
  items: Announcement[];
  loading: boolean;
  openId: string | null;
  canManage: boolean;
  reactBusy: boolean;
  filter: string;
  setFilter: (f: string) => void;
  counts: Record<string, number>;
  search: string;
  setSearch: (s: string) => void;
}

const Leaf: React.FC<{ iso: string; color: string }> = ({ iso, color }) => {
  const d = new Date(iso);
  return (
    <span
      aria-hidden
      className="flex w-11 shrink-0 flex-col overflow-hidden rounded-xl bg-[var(--deck-well)] text-center"
    >
      <span
        className="py-[3px] text-[9.5px] font-bold uppercase tracking-[0.12em] text-white"
        style={{ background: color }}
      >
        {d.toLocaleDateString(undefined, { month: "short" })}
      </span>
      <span className="py-1 font-display text-[18px] font-bold leading-tight tabular-nums text-gray-900 dark:text-white">
        {d.getDate()}
      </span>
    </span>
  );
};

const Action: React.FC<{
  onClick: () => void;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  danger?: boolean;
  children: React.ReactNode;
}> = ({ onClick, icon: Icon, danger, children }) => (
  <button
    type="button"
    onClick={onClick}
    className={`deck-focus inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold ring-1 ring-inset ring-[var(--deck-line)] transition-colors ${
      danger
        ? "text-rose-600 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-500/10"
        : "text-gray-700 hover:bg-[var(--deck-well)] dark:text-gray-200"
    }`}
  >
    <Icon className="h-3.5 w-3.5" />
    {children}
  </button>
);

const Row: React.FC<
  {
    a: Announcement;
    open: boolean;
    canManage: boolean;
    reactBusy: boolean;
  } & FeedActions
> = ({
  a,
  open,
  canManage,
  reactBusy,
  onToggle,
  onReact,
  onEdit,
  onPin,
  onDelete,
}) => {
  const reduce = useReducedMotion();
  const meta = catMeta(a.category);
  const Icon = meta.icon;
  const name = authorOf(a);
  const reactions = reactionTotal(a);
  const expiry = expiryNote(a);
  const bodyId = `ann-body-${a._id}`;

  return (
    <li
      id={`ann-${a._id}`}
      className={`scroll-mt-24 overflow-hidden rounded-2xl border bg-[var(--deck-card)] transition-all ${
        open
          ? "border-brand-300 shadow-[0_14px_34px_-20px_rgb(var(--brand-700)/0.6)] dark:border-brand-400/40"
          : "border-[var(--deck-line)] hover:-translate-y-px hover:border-brand-200 hover:shadow-[0_6px_18px_-10px_rgba(15,23,42,0.25)] dark:hover:border-brand-400/30"
      }`}
    >
      <button
        type="button"
        onClick={() => onToggle(a)}
        aria-expanded={open}
        aria-controls={bodyId}
        className="deck-focus flex w-full items-center gap-3.5 px-3.5 py-3 text-left sm:gap-4"
      >
        <Leaf iso={a.createdAt} color={meta.solid} />

        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            {!a.hasRead && (
              <span
                className="h-2 w-2 shrink-0 rounded-full bg-brand-500 shadow-[0_0_0_3px_rgb(var(--brand-500)/0.18)]"
                aria-label="Unread"
              />
            )}
            <span
              className={`truncate text-[14px] ${
                a.hasRead
                  ? "font-semibold text-gray-800 dark:text-gray-200"
                  : "font-bold text-gray-900 dark:text-white"
              }`}
            >
              {a.title}
            </span>
          </span>
          <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-gray-500 dark:text-gray-400">
            <span
              className={`inline-flex h-5 items-center gap-1 rounded-full px-2 text-[11px] font-semibold ${meta.chip}`}
            >
              <Icon className="h-3 w-3" />
              {meta.label}
            </span>
            <span className="truncate">
              {name} - {ago(a.createdAt)}
            </span>
          </span>
        </span>

        <span className="hidden shrink-0 items-center gap-2 sm:flex">
          {a.pinned && (
            <span className="inline-flex h-6 items-center gap-1 rounded-full bg-amber-50 px-2 text-[11px] font-semibold text-amber-700 dark:bg-amber-400/15 dark:text-amber-300">
              <BookmarkIcon className="h-3 w-3" />
              Pinned
            </span>
          )}
          {a.audience === "admins" && (
            <span className="inline-flex h-6 items-center gap-1 rounded-full bg-gray-100 px-2 text-[11px] font-semibold text-gray-600 dark:bg-white/10 dark:text-gray-300">
              <LockClosedIcon className="h-3 w-3" />
              HR only
            </span>
          )}
          {reactions > 0 && (
            <span className="inline-flex items-center gap-1 text-[12px] font-semibold tabular-nums text-gray-400">
              <FaceSmileIcon className="h-4 w-4" />
              {reactions}
            </span>
          )}
        </span>
        <ChevronDownIcon
          className={`h-4 w-4 shrink-0 text-gray-400 transition-transform duration-300 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={bodyId}
            key="body"
            initial={reduce ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduce ? undefined : { height: 0, opacity: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="border-t border-[var(--deck-line)] px-4 pb-4 pt-4 sm:px-5 sm:pl-[78px]">
              <div className="flex items-center gap-2.5">
                <Face name={name} src={a.author?.profilePicture} size={30} />
                <p className="min-w-0 text-[12.5px] text-gray-500 dark:text-gray-400">
                  <span className="font-semibold text-gray-800 dark:text-gray-100">
                    {name}
                  </span>
                  {a.author?.position && <span> - {a.author.position}</span>}
                  <span className="block">
                    {new Date(a.createdAt).toLocaleString(undefined, {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                    {wasEdited(a) && " - edited"}
                  </span>
                </p>
              </div>

              <p className="mt-4 whitespace-pre-wrap break-words text-[14px] leading-7 text-gray-700 dark:text-gray-300">
                {a.body}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-gray-500 dark:text-gray-400">
                <span className="inline-flex items-center gap-1.5">
                  <EyeIcon className="h-4 w-4" />
                  Seen by {a.readCount}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ClockIcon className="h-4 w-4" />
                  {expiry ?? "No end date"}
                </span>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[var(--deck-well)] p-3">
                <Reactions
                  a={a}
                  busy={reactBusy}
                  onReact={(e) => onReact(a, e)}
                />
                {canManage && (
                  <div className="flex flex-wrap gap-1.5">
                    <Action icon={PencilSquareIcon} onClick={() => onEdit(a)}>
                      Edit
                    </Action>
                    <Action
                      icon={a.pinned ? BookmarkSlashIcon : BookmarkIcon}
                      onClick={() => onPin(a)}
                    >
                      {a.pinned ? "Unpin" : "Pin"}
                    </Action>
                    <Action icon={TrashIcon} danger onClick={() => onDelete(a)}>
                      Delete
                    </Action>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
};

const FeedCard: React.FC<Props> = ({
  items,
  loading,
  openId,
  canManage,
  reactBusy,
  filter,
  setFilter,
  counts,
  search,
  setSearch,
  ...actions
}) => {
  const groups = grouped(items);
  const chips = [
    { key: "all", label: "All" },
    { key: "unread", label: "Unread" },
    ...CATEGORIES.map((c) => ({ key: c.key, label: c.label })),
  ].filter(
    (c) =>
      c.key === "all" ||
      c.key === "unread" ||
      counts[c.key] ||
      filter === c.key,
  );

  return (
    <Card label="All announcements">
      <CardHead
        title="All announcements"
        caption="Open a post to read it in full and react."
        action={
          <label className="relative hidden sm:block">
            <span className="sr-only">Search announcements</span>
            <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search"
              className="h-9 w-52 rounded-full bg-[var(--deck-well)] pl-9 pr-8 text-[13px] text-gray-900 outline-none ring-1 ring-inset ring-transparent transition-all placeholder:text-gray-400 focus:w-64 focus:bg-[var(--deck-card)] focus:ring-brand-500/60 dark:text-gray-100"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
              >
                <XMarkIcon className="h-3.5 w-3.5" />
              </button>
            )}
          </label>
        }
      />

      {/* Search on phones sits under the title. */}
      <label className="relative mt-4 block sm:hidden">
        <span className="sr-only">Search announcements</span>
        <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search announcements"
          className="h-10 w-full rounded-full bg-[var(--deck-well)] pl-9 pr-4 text-[13px] text-gray-900 outline-none focus:ring-2 focus:ring-brand-500/60 dark:text-gray-100"
        />
      </label>

      <div
        role="tablist"
        aria-label="Filter announcements"
        className="-mx-1 mt-4 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {chips.map((c) => {
          const on = filter === c.key;
          return (
            <button
              key={c.key}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setFilter(c.key)}
              className={`deck-focus inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold transition-colors ${
                on
                  ? "bg-brand-600 text-white"
                  : "bg-[var(--deck-well)] text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
              }`}
            >
              {c.label}
              <span
                className={`tabular-nums ${on ? "text-white/75" : "text-gray-400"}`}
              >
                {counts[c.key] || 0}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-4">
        {loading ? (
          <div className="space-y-2.5">
            {Array.from({ length: 5 }).map((_, i) => (
              <Shimmer key={i} className="h-[68px] !rounded-2xl" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyNote
            icon={MegaphoneIcon}
            title={
              filter === "unread"
                ? "You're all caught up"
                : search || filter !== "all"
                  ? "Nothing matches"
                  : "No announcements yet"
            }
            text={
              filter === "unread"
                ? "Every post on the board has been read."
                : search || filter !== "all"
                  ? "Try another search or filter."
                  : canManage
                    ? "Post the first one to get your team in the loop."
                    : "Your HR team hasn't posted anything yet."
            }
          />
        ) : (
          <div className="space-y-5">
            {groups.map((g) => (
              <div key={g.key}>
                <p className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-400 dark:text-gray-500">
                  {g.label}
                  <span className="tabular-nums">{g.items.length}</span>
                  <span className="h-px flex-1 bg-[var(--deck-line)]" />
                </p>
                <ul className="space-y-2.5">
                  {g.items.map((a) => (
                    <Row
                      key={a._id}
                      a={a}
                      open={openId === a._id}
                      canManage={canManage}
                      reactBusy={reactBusy}
                      {...actions}
                    />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
};

export default FeedCard;
