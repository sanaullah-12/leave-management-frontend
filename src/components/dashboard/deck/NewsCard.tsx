import React from "react";
import { useQuery } from "@tanstack/react-query";
import { formatDistanceToNowStrict } from "date-fns";
import { BookmarkIcon } from "@heroicons/react/24/solid";
import { announcementsAPI } from "../../../services/api";
import { categoryIcon } from "../../announcements/categoryIcons";
import { Card, CardHead, HeadLink } from "./primitives";

/**
 * Announcements posted in the last day, plus anything HR pinned.
 *
 * Shares its cache entry with the rest of the app's dashboard announcement
 * reads ("dashboard-announcements"), so the page asks once. The page reads
 * `useDashboardNews` too, to know whether to leave room for this card: with
 * nothing new it draws nothing at all.
 */

export interface NewsItem {
  _id: string;
  title: string;
  category: string;
  pinned: boolean;
  createdAt: string;
  authorName: string;
  author?: { name?: string };
}

export const useDashboardNews = () =>
  useQuery({
    queryKey: ["dashboard-announcements"],
    queryFn: async () => {
      const res = await announcementsAPI.getDashboard();
      return (res.data?.announcements ?? []) as NewsItem[];
    },
    staleTime: 60 * 1000,
  });

const isFresh = (iso: string) =>
  Date.now() - new Date(iso).getTime() < 24 * 60 * 60 * 1000;

const NewsCard: React.FC<{ onOpen: () => void }> = ({ onOpen }) => {
  const { data } = useDashboardNews();
  const items = (data ?? []).slice(0, 3);
  if (!items.length) return null;

  return (
    <Card className="flex flex-col">
      <CardHead
        title="Announcements"
        caption="New in the last day, and anything pinned"
        action={<HeadLink onClick={onOpen}>View all</HeadLink>}
      />
      <ul className="mt-4 grid flex-1 content-start gap-2.5">
        {items.map((a) => {
          const Icon = categoryIcon(a.category);
          let ago = "";
          try {
            ago = formatDistanceToNowStrict(new Date(a.createdAt), {
              addSuffix: true,
            });
          } catch {
            ago = "";
          }
          return (
            <li key={a._id}>
              <button
                type="button"
                onClick={onOpen}
                className="deck-focus flex h-full w-full items-start gap-3 rounded-2xl bg-[var(--deck-well)] p-3.5 text-left transition-colors hover:bg-brand-50 dark:hover:bg-white/[0.07]"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-brand-600 shadow-sm dark:bg-white/10 dark:text-brand-200">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-start gap-2">
                    <span className="line-clamp-2 text-[13.5px] font-semibold leading-snug text-gray-900 dark:text-gray-100">
                      {a.title}
                    </span>
                    {a.pinned && (
                      <BookmarkIcon
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500"
                        aria-label="Pinned"
                      />
                    )}
                  </span>
                  <span className="mt-1 flex items-center gap-1.5 text-[11.5px] text-gray-500 dark:text-gray-400">
                    {isFresh(a.createdAt) && (
                      <span className="rounded-full bg-brand-600 px-1.5 py-px text-[9.5px] font-bold uppercase tracking-[0.06em] text-white">
                        New
                      </span>
                    )}
                    <span className="truncate">
                      {a.authorName || a.author?.name || "HR"} - {ago}
                    </span>
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
};

export default NewsCard;
