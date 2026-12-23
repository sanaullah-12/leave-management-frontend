import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowPathIcon,
  BellIcon,
  CheckIcon,
  ExclamationTriangleIcon,
  InboxIcon,
  MagnifyingGlassIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import {
  Card,
  Cell,
  DeckGrid,
  EmptyNote,
} from "../components/dashboard/deck/primitives";
import { notificationTarget } from "../components/NotificationBell";
import PushNotificationToggle from "../components/notifications/PushNotificationToggle";
import InboxRow from "../components/inbox/InboxRow";
import { FirstUp, TopicChips, TopicList } from "../components/inbox/InboxSide";
import {
  TOPICS,
  actionFor,
  groupByDay,
  topicOf,
  type TopicKey,
} from "../components/inbox/inboxParts";
import { NotificationsSkeleton } from "../components/skeletons/pages";
import { useNotificationInbox } from "../hooks/useNotifications";
import type { AppNotification } from "../types/employeeVoice";

/**
 * Notifications
 * -------------
 * An inbox. The list is the page: grouped by day, unread rows tinted, each
 * row opening what it is about. Beside it, the few unread ones that ask for
 * something, and the topics, which filter the list.
 *
 * Removing a row can be undone for a few seconds; the server is only told
 * once that has passed (or on leaving the page).
 */

const UNDO_MS = 5000;

const NotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [topic, setTopic] = useState<TopicKey | null>(null);
  const [query, setQuery] = useState("");

  const inbox = useNotificationInbox();
  const { markRead, markAllRead, remove, unreadCount, total } = inbox;

  /* ---------------- removing, with undo ---------------- */
  const [removed, setRemoved] = useState<AppNotification | null>(null);
  const pending = useRef<AppNotification | null>(null);
  const removeRef = useRef(remove);
  removeRef.current = remove;

  const commit = () => {
    if (pending.current) removeRef.current(pending.current);
    pending.current = null;
  };
  const handleRemove = (n: AppNotification) => {
    commit();
    pending.current = n;
    setRemoved(n);
  };
  const undo = () => {
    pending.current = null;
    setRemoved(null);
  };
  useEffect(() => {
    if (!removed) return;
    const t = window.setTimeout(() => {
      commit();
      setRemoved(null);
    }, UNDO_MS);
    return () => window.clearTimeout(t);
  }, [removed]);
  useEffect(() => commit, []);

  /* ---------------- what is shown ---------------- */
  const all = useMemo(
    () => inbox.notifications.filter((n) => n._id !== removed?._id),
    [inbox.notifications, removed],
  );
  const firstUp = useMemo(
    () => all.filter((n) => !n.read && actionFor(n)),
    [all],
  );
  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return groupByDay(
      all.filter(
        (n) =>
          (!unreadOnly || !n.read) &&
          (!topic || topicOf(n.type) === topic) &&
          (!q ||
            `${n.title} ${n.message} ${n.sender?.name ?? ""}`
              .toLowerCase()
              .includes(q)),
      ),
    );
  }, [all, unreadOnly, topic, query]);

  const open = (n: AppNotification) => {
    if (!n.read) markRead(n._id);
    navigate(notificationTarget(n));
  };
  const clearFilters = () => {
    setUnreadOnly(false);
    setTopic(null);
    setQuery("");
  };

  if (inbox.isLoading) return <NotificationsSkeleton />;

  const filtered = unreadOnly || !!topic || !!query.trim();
  const topicLabel = TOPICS.find((t) => t.key === topic)?.label;
  const removedUnread = removed && !removed.read ? 1 : 0;
  const unread = Math.max(0, unreadCount - removedUnread);

  return (
    <div className="space-y-6 pb-12">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 text-[13px] font-medium text-gray-500 dark:text-gray-400">
            <BellIcon className="h-4 w-4 text-brand-600 dark:text-brand-300" />
            Your inbox
          </p>
          <h1 className="mt-2 font-display text-[30px] font-bold leading-[1.08] tracking-[-0.04em] text-gray-900 dark:text-white xl:text-[38px]">
            Notifications
          </h1>
          <p
            aria-live="polite"
            className="mt-2 text-[14.5px] leading-relaxed text-gray-500 dark:text-gray-400"
          >
            {inbox.isError
              ? "Your notifications could not be loaded."
              : unread
                ? `${unread} unread${firstUp.length ? `, ${firstUp.length} asking something of you` : ""}.`
                : "You're all caught up."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <PushNotificationToggle className="h-10" />
          {unread > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="deck-focus inline-flex h-10 items-center gap-2 rounded-full bg-brand-600 px-4 text-[13px] font-semibold text-white transition-colors hover:bg-brand-700"
            >
              <CheckIcon className="h-4 w-4" />
              Mark all as read
            </button>
          )}
        </div>
      </header>

      {inbox.isError ? (
        <Card className="!h-auto">
          <EmptyNote
            icon={ExclamationTriangleIcon}
            title="Could not load notifications"
            text="Check your connection, then try again."
          />
          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={() => inbox.refetch()}
              className="deck-focus h-10 rounded-full bg-brand-600 px-5 text-[13px] font-semibold text-white hover:bg-brand-700"
            >
              Try again
            </button>
          </div>
        </Card>
      ) : all.length === 0 && !inbox.hasMore ? (
        <Card className="!h-auto">
          <EmptyNote
            icon={InboxIcon}
            title="No notifications yet"
            text="Leave, attendance, work from home and company news will arrive here."
          />
        </Card>
      ) : (
        <DeckGrid className="grid grid-cols-12 items-start gap-6">
          {/* Wide screens only: on a small one the list comes straight away,
              already led by what is new, with the topics as chips in it. */}
          <Cell className="hidden space-y-6 lg:sticky lg:top-24 lg:order-2 lg:col-span-5 lg:block xl:col-span-4">
            {firstUp.length > 0 && <FirstUp items={firstUp} onOpen={open} />}
            <TopicList
              items={all}
              total={total}
              topic={topic}
              onTopic={setTopic}
            />
          </Cell>

          <Cell className="col-span-12 lg:order-1 lg:col-span-7 xl:col-span-8">
            <Card className="!h-auto !px-3 sm:!px-5" label="Notification list">
              <div className="flex flex-wrap items-center gap-3 px-1 sm:px-2">
                <div className="flex rounded-full bg-[var(--deck-well)] p-1">
                  {[
                    { v: false, l: "All" },
                    { v: true, l: "Unread", n: unread },
                  ].map((o) => {
                    const on = unreadOnly === o.v;
                    return (
                      <button
                        key={o.l}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setUnreadOnly(o.v)}
                        className={`deck-focus relative h-9 rounded-full px-4 text-[13px] font-semibold transition-colors ${
                          on
                            ? "text-gray-900 dark:text-white"
                            : "text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
                        }`}
                      >
                        {on && (
                          <motion.span
                            layoutId="inbox-tab"
                            className="absolute inset-0 rounded-full bg-[var(--deck-card)] shadow-sm dark:bg-white/10"
                            transition={
                              reduce
                                ? { duration: 0 }
                                : { type: "spring", stiffness: 480, damping: 38 }
                            }
                          />
                        )}
                        <span className="relative tabular-nums">
                          {o.l}
                          {o.n ? ` ${o.n}` : ""}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <label className="relative min-w-[180px] flex-1">
                  <span className="sr-only">Search notifications</span>
                  <MagnifyingGlassIcon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search notifications"
                    className="h-11 w-full rounded-full border-0 bg-[var(--deck-well)] pl-10 pr-10 text-[13.5px] text-gray-900 outline-none placeholder:text-gray-500 focus:ring-2 focus:ring-brand-500/40 dark:text-gray-100 dark:placeholder:text-gray-400"
                  />
                  {query && (
                    <button
                      type="button"
                      aria-label="Clear search"
                      onClick={() => setQuery("")}
                      className="deck-focus absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-gray-500 hover:text-gray-900 dark:hover:text-white"
                    >
                      <XMarkIcon className="h-4 w-4" />
                    </button>
                  )}
                </label>

                {topicLabel && (
                  <button
                    type="button"
                    onClick={() => setTopic(null)}
                    className="deck-focus hidden h-9 items-center gap-1.5 rounded-full bg-brand-50 pl-3.5 lg:inline-flex pr-2.5 text-[12.5px] font-semibold text-brand-700 dark:bg-brand-400/15 dark:text-brand-200"
                  >
                    {topicLabel}
                    <XMarkIcon className="h-4 w-4" />
                    <span className="sr-only">Remove filter</span>
                  </button>
                )}
              </div>
              <TopicChips items={all} topic={topic} onTopic={setTopic} />

              {groups.length === 0 ? (
                <div className="mt-5 px-1 sm:px-2">
                  <EmptyNote
                    icon={unreadOnly && !topic && !query.trim() ? CheckIcon : InboxIcon}
                    title={
                      unreadOnly && !topic && !query.trim()
                        ? "Nothing unread here"
                        : "Nothing matches"
                    }
                    text={
                      inbox.hasMore
                        ? "Older notifications are not loaded yet. Load them below to look further back."
                        : undefined
                    }
                  />
                  {filtered && (
                    <div className="mt-4 text-center">
                      <button
                        type="button"
                        onClick={clearFilters}
                        className="deck-focus h-10 rounded-full px-4 text-[13px] font-semibold text-brand-700 hover:bg-brand-50 dark:text-brand-300 dark:hover:bg-white/5"
                      >
                        Show everything
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                groups.map((g) => (
                  <section key={g.name} aria-label={g.name} className="mt-6">
                    <h2 className="mb-2 flex items-center gap-3 px-3 text-[12.5px] font-semibold text-gray-500 dark:text-gray-400 sm:px-4">
                      {g.name}
                      <span
                        aria-hidden
                        className="h-px flex-1 bg-[var(--deck-line)]"
                      />
                    </h2>
                    <ul className="space-y-1">
                      <AnimatePresence initial={false}>
                        {g.items.map((n) => (
                          <InboxRow
                            key={n._id}
                            n={n}
                            onOpen={open}
                            onRead={(x) => markRead(x._id)}
                            onRemove={handleRemove}
                          />
                        ))}
                      </AnimatePresence>
                    </ul>
                  </section>
                ))
              )}

              {inbox.hasMore && (
                <div className="mt-5 text-center">
                  <button
                    type="button"
                    disabled={inbox.loadingMore}
                    onClick={() => inbox.loadMore()}
                    className="deck-focus inline-flex h-10 items-center gap-2 rounded-full bg-[var(--deck-well)] px-5 text-[13px] font-semibold text-gray-800 transition-colors hover:bg-[var(--deck-bone)] disabled:opacity-60 dark:text-gray-100"
                  >
                    {inbox.loadingMore && (
                      <ArrowPathIcon className="h-4 w-4 animate-spin" />
                    )}
                    {inbox.loadingMore ? "Loading" : "Load older notifications"}
                  </button>
                </div>
              )}
            </Card>
          </Cell>
        </DeckGrid>
      )}

      <AnimatePresence>
        {removed && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: reduce ? 0 : 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduce ? 0 : 16 }}
            className="fixed inset-x-0 bottom-28 z-40 mx-auto flex w-max max-w-[calc(100vw-2rem)] items-center gap-2 rounded-full bg-gray-900 py-1.5 pl-5 pr-1.5 text-[13.5px] font-medium text-white shadow-xl dark:bg-white dark:text-gray-900 lg:bottom-8"
          >
            Notification removed
            <button
              type="button"
              onClick={undo}
              className="deck-focus h-9 rounded-full px-4 font-semibold text-brand-200 hover:bg-white/10 dark:text-brand-700 dark:hover:bg-black/5"
            >
              Undo
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default NotificationsPage;
