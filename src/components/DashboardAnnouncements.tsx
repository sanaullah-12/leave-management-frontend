import React from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import {
  MegaphoneIcon,
  ArrowRightIcon,
  BookmarkIcon,
} from "@heroicons/react/24/outline";
import { announcementsAPI } from "../services/api";
import { categoryIcon } from "./announcements/categoryIcons";
import { DUR, EASE } from "../lib/motion";

interface Item {
  _id: string;
  title: string;
  category: string;
  pinned: boolean;
  createdAt: string;
  authorName: string;
  author?: { name?: string };
}

const isFresh = (iso: string) =>
  Date.now() - new Date(iso).getTime() < 24 * 60 * 60 * 1000;

/**
 * Dashboard highlight - surfaces announcements posted in the last 24 hours
 * (plus anything HR pinned) so fresh news greets everyone on sign-in. Renders
 * nothing when there's nothing to show.
 */
const DashboardAnnouncements: React.FC = () => {
  const navigate = useNavigate();
  const { data } = useQuery({
    queryKey: ["dashboard-announcements"],
    queryFn: async () => {
      const res = await announcementsAPI.getDashboard();
      return (res.data?.announcements ?? []) as Item[];
    },
    staleTime: 60 * 1000,
  });

  const items = data ?? [];
  if (items.length === 0) return null;

  return (
    <motion.section
      /* Rises without fading: an opacity below 1 on a pane cuts its backdrop
         blur off until the fade ends, and the glass would visibly snap in. */
      initial={{ y: 12 }}
      animate={{ y: 0 }}
      transition={{ duration: DUR.slow, ease: EASE.out }}
      className="glass p-5 sm:p-6"
    >
      <div>
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="glass-icon">
              <MegaphoneIcon />
            </span>
            <div>
              <h2 className="font-display text-[16px] font-bold tracking-[-0.015em] text-gray-900 dark:text-white">
                Announcements
              </h2>
              <p className="mt-0.5 text-[13px] text-gray-500 dark:text-gray-400">
                Fresh updates from your team
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate("/announcements")}
            className="inline-flex items-center gap-1 text-[13px] font-semibold text-brand-700 transition-colors hover:text-brand-900 dark:text-brand-300 dark:hover:text-white"
          >
            View all <ArrowRightIcon className="h-4 w-4" />
          </button>
        </header>

        <div className="mt-3 divide-y divide-[var(--pane-divider)]">
          {items.map((a) => {
            const CategoryIcon = categoryIcon(a.category);
            return (
            <button
              key={a._id}
              onClick={() => navigate("/announcements")}
              className="-mx-2 flex w-[calc(100%+1rem)] items-start gap-3 rounded-xl px-2 py-3 text-left transition-colors hover:bg-[var(--pane-well)]"
            >
              <span className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-lg text-gray-500 dark:text-gray-400">
                <CategoryIcon className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {a.title}
                  </p>
                  {a.pinned && (
                    <BookmarkIcon
                      className="h-3.5 w-3.5 flex-shrink-0 text-amber-500"
                      title="Pinned"
                    />
                  )}
                  {isFresh(a.createdAt) && (
                    <span
                      className="flex-shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white"
                      style={{ background: "var(--accent)" }}
                    >
                      New
                    </span>
                  )}
                </div>
                <p className="truncate text-xs text-gray-400 dark:text-gray-500">
                  {a.author?.name || a.authorName} ·{" "}
                  {formatDistanceToNow(new Date(a.createdAt), { addSuffix: true })}
                </p>
              </div>
            </button>
            );
          })}
        </div>
      </div>
    </motion.section>
  );
};

export default DashboardAnnouncements;
