import React from "react";
import { ChevronRightIcon } from "@heroicons/react/24/outline";
import { Card, CardHead } from "../dashboard/deck/primitives";
import type { AppNotification } from "../../types/employeeVoice";
import { Mark } from "./InboxRow";
import { TOPICS, actionFor, topicOf, type TopicKey } from "./inboxParts";

/** The unread notifications that ask for something, three at most. */
export const FirstUp: React.FC<{
  items: AppNotification[];
  onOpen: (n: AppNotification) => void;
}> = ({ items, onOpen }) => (
  <Card tone="tint" className="!h-auto" label="Look at these first">
    <CardHead
      title="Look at these first"
      caption="Unread, and asking something of you"
    />
    <ul className="-mx-2.5 mt-4 space-y-0.5">
      {items.slice(0, 3).map((n) => (
        <li key={n._id}>
          <button
            type="button"
            onClick={() => onOpen(n)}
            className="deck-focus group flex w-full items-center gap-3 rounded-2xl px-2.5 py-2.5 text-left transition-colors hover:bg-white/70 dark:hover:bg-white/5"
          >
            <Mark n={n} size={36} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13.5px] font-semibold text-gray-900 dark:text-white">
                {n.sender?.name || n.title.trim()}
              </span>
              <span className="block truncate text-[12.5px] text-gray-600 dark:text-gray-300">
                {n.sender?.name ? n.title.trim() : actionFor(n)}
              </span>
            </span>
            <ChevronRightIcon className="h-4 w-4 shrink-0 text-gray-400 transition-transform group-hover:translate-x-0.5" />
          </button>
        </li>
      ))}
    </ul>
    {items.length > 3 && (
      <p className="mt-2 text-[12.5px] text-gray-600 dark:text-gray-300">
        And {items.length - 3} more in the list.
      </p>
    )}
  </Card>
);

interface TopicProps {
  items: AppNotification[];
  topic: TopicKey | null;
  onTopic: (t: TopicKey | null) => void;
}

/** The topics present in the list, each one a filter for it. */
const topicRows = (items: AppNotification[], topic: TopicKey | null) =>
  TOPICS.map((t) => {
    const of = items.filter((n) => topicOf(n.type) === t.key);
    return { ...t, count: of.length, unread: of.filter((n) => !n.read).length };
  }).filter((r) => r.count || r.key === topic);

/** The topics as a panel, beside the list on a wide screen. */
export const TopicList: React.FC<
  TopicProps & {
    /** How many exist on the server, loaded or not. */
    total: number;
  }
> = ({ items, total, topic, onTopic }) => (
  <Card className="!h-auto" label="Topics">
    <CardHead
      title="Topics"
      caption={
        items.length < total
          ? `Counted from the latest ${items.length} of ${total}`
          : "Pick one to filter the list"
      }
    />
    <ul className="-mx-2.5 mt-4 space-y-0.5">
      {topicRows(items, topic).map((r) => {
        const on = topic === r.key;
        return (
          <li key={r.key}>
            <button
              type="button"
              aria-pressed={on}
              onClick={() => onTopic(on ? null : r.key)}
              className={`deck-focus flex h-11 w-full items-center gap-2.5 rounded-xl px-3 text-left text-[13.5px] font-semibold transition-colors ${
                on
                  ? "bg-brand-600 text-white"
                  : "text-gray-800 hover:bg-[var(--deck-well)] dark:text-gray-100"
              }`}
            >
              <r.icon
                className={`h-[18px] w-[18px] shrink-0 ${on ? "" : "text-gray-500 dark:text-gray-400"}`}
              />
              <span className="min-w-0 flex-1 truncate">{r.label}</span>
              {r.unread > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                    on
                      ? "bg-white/20"
                      : "bg-brand-50 text-brand-700 dark:bg-brand-400/15 dark:text-brand-200"
                  }`}
                >
                  {r.unread} new
                </span>
              )}
              <span
                className={`min-w-5 text-right tabular-nums ${on ? "" : "text-gray-500 dark:text-gray-400"}`}
              >
                {r.count}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  </Card>
);

/** The same filter as a row of chips, inside the list on a small screen. */
export const TopicChips: React.FC<TopicProps> = ({ items, topic, onTopic }) => (
  <ul
    aria-label="Topics"
    className="-mx-3 mt-3 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-5 sm:px-7 lg:hidden"
  >
    {topicRows(items, topic).map((r) => {
      const on = topic === r.key;
      return (
        <li key={r.key} className="shrink-0">
          <button
            type="button"
            aria-pressed={on}
            onClick={() => onTopic(on ? null : r.key)}
            className={`deck-focus inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[13px] font-semibold transition-colors ${
              on
                ? "bg-brand-600 text-white"
                : "bg-[var(--deck-well)] text-gray-700 dark:text-gray-200"
            }`}
          >
            <r.icon className="h-4 w-4 shrink-0" />
            {r.label}
            {r.unread > 0 && (
              <span className="tabular-nums opacity-70">{r.unread}</span>
            )}
          </button>
        </li>
      );
    })}
  </ul>
);
