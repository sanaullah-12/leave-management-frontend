import {
  CalendarDaysIcon,
  ChatBubbleLeftRightIcon,
  ClockIcon,
  HomeModernIcon,
  MegaphoneIcon,
  SparklesIcon,
} from "@heroicons/react/24/outline";
import {
  format,
  formatDistanceToNowStrict,
  isToday,
  isYesterday,
  startOfDay,
  subDays,
} from "date-fns";
import type { AppNotification, NotificationType } from "../../types/employeeVoice";

/** What the notification page knows about each kind of notification. */

export type TopicKey =
  "leave" | "wfh" | "attendance" | "voice" | "announcement" | "app";

export const TOPICS: {
  key: TopicKey;
  label: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
}[] = [
  { key: "leave", label: "Leave", icon: CalendarDaysIcon },
  { key: "wfh", label: "Work from home", icon: HomeModernIcon },
  { key: "attendance", label: "Attendance", icon: ClockIcon },
  { key: "voice", label: "Employee Voice", icon: ChatBubbleLeftRightIcon },
  { key: "announcement", label: "Announcements", icon: MegaphoneIcon },
  { key: "app", label: "App updates", icon: SparklesIcon },
];

export const topicOf = (type: NotificationType): TopicKey => {
  if (type.startsWith("wfh_")) return "wfh";
  if (type.startsWith("voice_")) return "voice";
  if (type === "announcement") return "announcement";
  if (type === "app_update") return "app";
  if (type === "attendance_late" || type.startsWith("time_change_"))
    return "attendance";
  return "leave";
};

/**
 * The kinds that ask something of the reader, and the words for doing it.
 * Everything else is news: worth reading, nothing to act on.
 */
const ACTIONS: Partial<Record<NotificationType, string>> = {
  leave_request: "Review request",
  wfh_request: "Review request",
  time_change_request: "Review request",
  voice_submitted: "Read and reply",
  voice_reply: "Read reply",
  leave_auto_marked: "Check this day",
  leave_rejected: "See details",
  wfh_rejected: "See details",
  time_change_rejected: "See details",
};

export const actionFor = (n: AppNotification) => ACTIONS[n.type];

/** "5 min ago" today, otherwise the time, with the day once it is needed. */
export const timeLabel = (iso: string) => {
  const d = new Date(iso);
  if (isToday(d)) {
    if (Date.now() - d.getTime() < 60_000) return "Just now";
    return formatDistanceToNowStrict(d, { addSuffix: true });
  }
  if (isYesterday(d)) return format(d, "h:mm a");
  if (d >= startOfDay(subDays(new Date(), 6))) return format(d, "EEE, h:mm a");
  return format(d, "MMM d, h:mm a");
};

/** Newest first in, day groups out, in the same order. */
export const groupByDay = (items: AppNotification[]) => {
  const week = startOfDay(subDays(new Date(), 6));
  const nameOf = (iso: string) => {
    const d = new Date(iso);
    if (isToday(d)) return "Today";
    if (isYesterday(d)) return "Yesterday";
    return d >= week ? "This week" : "Earlier";
  };
  const groups: { name: string; items: AppNotification[] }[] = [];
  for (const n of items) {
    const name = nameOf(n.createdAt);
    const last = groups[groups.length - 1];
    if (last?.name === name) last.items.push(n);
    else groups.push({ name, items: [n] });
  }
  return groups;
};
