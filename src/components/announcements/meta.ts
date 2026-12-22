import {
  isToday,
  isYesterday,
  differenceInCalendarDays,
  formatDistanceToNowStrict,
} from "date-fns";
import { categoryIcon, type IconComponent } from "./categoryIcons";

/**
 * What the announcements page knows about a post, and the rules it reads them
 * by. The server decides who sees what (admins also see "admins" posts;
 * expired posts are never returned) and orders the feed pinned first, then
 * newest; nothing here re-decides any of that.
 */

export interface Announcement {
  _id: string;
  title: string;
  body: string;
  category: string;
  audience: "all" | "admins";
  pinned: boolean;
  expiresAt?: string | null;
  createdAt: string;
  updatedAt: string;
  authorName: string;
  author?: {
    _id?: string;
    name?: string;
    profilePicture?: string;
    position?: string;
  };
  reactionCounts: Record<string, number>;
  myReaction: string | null;
  readCount: number;
  hasRead: boolean;
}

export interface Draft {
  title: string;
  body: string;
  category: string;
  audience: "all" | "admins";
  pinned: boolean;
  expiresAt: string;
}

export const EMPTY_DRAFT: Draft = {
  title: "",
  body: "",
  category: "general",
  audience: "all",
  pinned: false,
  expiresAt: "",
};

/** The server's limits (models/Announcement.js). */
export const TITLE_MAX = 160;
export const BODY_MAX = 8000;

/**
 * Reaction glyphs. Product data, not decoration: the chosen emoji is stored
 * per reaction and must match VALID_EMOJIS in backend/routes/announcements.js.
 * One reaction per person; choosing the same one again removes it.
 */
export const EMOJIS = ["👍", "🎉", "❤️", "👏", "🚀", "👀"];

/**
 * One colour per category, from the app palette: `solid` for the icon tile
 * and the reader's masthead, `soft`/`text` for chips.
 */
export interface CategoryMeta {
  key: string;
  label: string;
  hint: string;
  icon: IconComponent;
  solid: string;
  chip: string;
  wash: string;
}

const make = (
  key: string,
  label: string,
  hint: string,
  solid: string,
  chip: string,
  wash: string,
): CategoryMeta => ({
  key,
  label,
  hint,
  icon: categoryIcon(key),
  solid,
  chip,
  wash,
});

export const CATEGORIES: CategoryMeta[] = [
  make(
    "general",
    "General",
    "Everyday company news",
    "rgb(var(--gray-500))",
    "bg-gray-100 text-gray-700 dark:bg-white/10 dark:text-gray-200",
    "rgb(var(--gray-500) / 0.10)",
  ),
  make(
    "update",
    "Update",
    "Product, process or team changes",
    "rgb(var(--brand-600))",
    "bg-brand-50 text-brand-700 dark:bg-brand-400/15 dark:text-brand-200",
    "rgb(var(--brand-500) / 0.12)",
  ),
  make(
    "event",
    "Event",
    "Something happening on a date",
    "rgb(var(--info-500))",
    "bg-info-50 text-info-700 dark:bg-info-400/15 dark:text-info-300",
    "rgb(var(--info-500) / 0.12)",
  ),
  make(
    "policy",
    "Policy",
    "Rules everyone should know",
    "var(--tone-remote)",
    "bg-[var(--tone-remote-soft)] text-[var(--tone-remote-text)]",
    "color-mix(in srgb, var(--tone-remote) 12%, transparent)",
  ),
  make(
    "celebration",
    "Celebration",
    "Wins, birthdays, milestones",
    "rgb(var(--warning-500))",
    "bg-amber-50 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300",
    "rgb(var(--warning-500) / 0.12)",
  ),
  make(
    "urgent",
    "Urgent",
    "Needs attention now",
    "rgb(var(--danger-500))",
    "bg-rose-50 text-rose-700 dark:bg-rose-400/15 dark:text-rose-300",
    "rgb(var(--danger-500) / 0.12)",
  ),
];

const BY_KEY = Object.fromEntries(CATEGORIES.map((c) => [c.key, c]));
export const catMeta = (key: string): CategoryMeta =>
  BY_KEY[key] ?? BY_KEY.general;

export const authorOf = (a: Announcement) =>
  a.author?.name || a.authorName || "HR team";

export const reactionTotal = (a: Announcement) =>
  Object.values(a.reactionCounts || {}).reduce((s, n) => s + (n || 0), 0);

/** Edited if it was saved again more than a minute after it was posted. */
export const wasEdited = (a: Announcement) =>
  new Date(a.updatedAt).getTime() - new Date(a.createdAt).getTime() > 60_000;

export const ago = (iso: string) => {
  try {
    return formatDistanceToNowStrict(new Date(iso), { addSuffix: true });
  } catch {
    return "";
  }
};

/** "Expires in 3 days", "Expires today", or null with no expiry. */
export const expiryNote = (a: Announcement): string | null => {
  if (!a.expiresAt) return null;
  const days = differenceInCalendarDays(new Date(a.expiresAt), new Date());
  if (days <= 0) return "Expires today";
  if (days === 1) return "Expires tomorrow";
  return `Expires in ${days} days`;
};

/** The list's groups, in order. Pinned posts sit in their own group on top. */
export type GroupKey = "pinned" | "today" | "yesterday" | "week" | "earlier";
export const GROUP_LABEL: Record<GroupKey, string> = {
  pinned: "Pinned",
  today: "Today",
  yesterday: "Yesterday",
  week: "This week",
  earlier: "Earlier",
};

export const groupOf = (a: Announcement): GroupKey => {
  if (a.pinned) return "pinned";
  const d = new Date(a.createdAt);
  if (isToday(d)) return "today";
  if (isYesterday(d)) return "yesterday";
  if (differenceInCalendarDays(new Date(), d) < 7) return "week";
  return "earlier";
};

/** Groups in display order, keeping the server's order inside each group. */
export const grouped = (items: Announcement[]) => {
  const order: GroupKey[] = ["pinned", "today", "yesterday", "week", "earlier"];
  const map = new Map<GroupKey, Announcement[]>();
  for (const a of items) {
    const g = groupOf(a);
    if (!map.has(g)) map.set(g, []);
    map.get(g)!.push(a);
  }
  return order
    .filter((g) => map.has(g))
    .map((g) => ({ key: g, label: GROUP_LABEL[g], items: map.get(g)! }));
};
