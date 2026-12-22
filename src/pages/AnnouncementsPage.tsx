import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { differenceInCalendarDays } from "date-fns";
import {
  BookmarkIcon,
  CheckIcon,
  EnvelopeIcon,
  MegaphoneIcon,
  NewspaperIcon,
  PlusIcon,
  SparklesIcon,
} from "@heroicons/react/24/outline";
import { useAuth } from "../context/AuthContext";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { announcementsAPI } from "../services/api";
import { showErrorToast, showSuccessToast } from "../utils/toastHelpers";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import { Cell, DeckGrid } from "../components/dashboard/deck/primitives";
import StatBand, { type BandStat } from "../components/dashboard/deck/StatBand";
import FeedCard from "../components/announcements/FeedCard";
import {
  CategoryCard,
  LeadCard,
  LovedCard,
  ReadingCard,
} from "../components/announcements/BoardCards";
import Composer from "../components/announcements/Composer";
import type { Announcement, Draft } from "../components/announcements/meta";
import { apiErrorMessage } from "../utils/apiError";

/**
 * The company notice board, built from the dashboard's cards: the post that
 * matters most and your reading progress up top, the board's figures in a
 * band, then the full feed beside what it is made of and what people liked.
 *
 * Rules this page follows rather than makes:
 * - The server decides visibility (HR-only posts reach admins only; expired
 *   posts are never returned) and the order (pinned first, then newest).
 *   Only admins post, edit, pin and delete.
 * - Opening a post counts as reading it.
 * - One reaction per person; the same one again takes it back.
 *
 * The whole board is loaded once per search and filtered here, which is what
 * lets every filter and category show its count.
 */

type ListResponse = { announcements: Announcement[]; pagination: unknown };

const AnnouncementsPage: React.FC = () => {
  const { user } = useAuth();
  const canManage = user?.role === "admin";
  const qc = useQueryClient();

  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [confirmDel, setConfirmDel] = useState<Announcement | null>(null);

  // Typing stays instant; only the request trails it.
  const q = useDebouncedValue(search.trim(), 300);

  const { data, isLoading } = useQuery({
    queryKey: ["announcements", "board", q],
    queryFn: async () => {
      const res = await announcementsAPI.getAnnouncements({
        limit: 200,
        search: q || undefined,
      });
      return res.data as ListResponse;
    },
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  });

  const all = useMemo(() => data?.announcements ?? [], [data]);

  /* ---------------- cache helpers ---------------- */
  const patchItem = (id: string, fn: (a: Announcement) => Announcement) =>
    qc.setQueriesData<ListResponse>(
      { queryKey: ["announcements", "board"] },
      (old) =>
        old
          ? {
              ...old,
              announcements: old.announcements.map((a) =>
                a._id === id ? fn(a) : a,
              ),
            }
          : old,
    );
  const refreshDashboard = () =>
    qc.invalidateQueries({ queryKey: ["dashboard-announcements"] });
  const refreshAll = () => {
    qc.invalidateQueries({ queryKey: ["announcements"] });
    refreshDashboard();
  };

  /* ---------------- mutations ---------------- */
  const toPayload = (d: Draft) => ({ ...d, expiresAt: d.expiresAt || null });

  const createMut = useMutation({
    mutationFn: (d: Draft) => announcementsAPI.create(toPayload(d)),
    onSuccess: (res) => {
      showSuccessToast("Announcement posted");
      setComposerOpen(false);
      setFilter("all");
      const id = res?.data?.announcement?._id;
      if (id) setOpenId(id);
      refreshAll();
    },
    onError: (e: any) =>
      showErrorToast(
        apiErrorMessage(e, "Could not post the announcement"),
      ),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, d }: { id: string; d: Draft }) =>
      announcementsAPI.update(id, toPayload(d)),
    onSuccess: () => {
      showSuccessToast("Changes saved");
      setComposerOpen(false);
      setEditing(null);
      refreshAll();
    },
    onError: (e: any) =>
      showErrorToast(
        apiErrorMessage(e, "Could not save the changes"),
      ),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => announcementsAPI.remove(id),
    onSuccess: (_r, id) => {
      showSuccessToast("Announcement deleted");
      if (openId === id) setOpenId(null);
      refreshAll();
    },
    onError: () => showErrorToast("Could not delete the announcement"),
  });

  const pinMut = useMutation({
    mutationFn: (a: Announcement) =>
      announcementsAPI.update(a._id, { pinned: !a.pinned }),
    onSuccess: (_r, a) => {
      showSuccessToast(a.pinned ? "Unpinned" : "Pinned to the top");
      refreshAll();
    },
    onError: () => showErrorToast("Could not change the pin"),
  });

  const reactMut = useMutation({
    mutationFn: ({ id, emoji }: { id: string; emoji: string }) =>
      announcementsAPI.react(id, emoji),
    // Show the choice at once; the server's answer then replaces it.
    onMutate: ({ id, emoji }) =>
      patchItem(id, (a) => {
        const counts = { ...a.reactionCounts };
        if (a.myReaction)
          counts[a.myReaction] = Math.max(0, (counts[a.myReaction] || 0) - 1);
        const takingBack = a.myReaction === emoji;
        if (!takingBack) counts[emoji] = (counts[emoji] || 0) + 1;
        return {
          ...a,
          reactionCounts: counts,
          myReaction: takingBack ? null : emoji,
        };
      }),
    onSuccess: (res, { id }) => {
      const fresh = res?.data?.announcement as Announcement | undefined;
      if (fresh) patchItem(id, () => fresh);
      refreshDashboard();
    },
    onError: () => {
      showErrorToast("Could not save your reaction");
      qc.invalidateQueries({ queryKey: ["announcements", "board"] });
    },
  });

  const readMut = useMutation({
    mutationFn: (id: string) => announcementsAPI.markRead(id),
    onMutate: (id) =>
      patchItem(id, (a) =>
        a.hasRead ? a : { ...a, hasRead: true, readCount: a.readCount + 1 },
      ),
    onSuccess: refreshDashboard,
  });

  /* ---------------- derived ---------------- */
  const stats = useMemo(() => {
    const unread = all.filter((a) => !a.hasRead).length;
    return {
      total: all.length,
      unread,
      pinned: all.filter((a) => a.pinned).length,
      week: all.filter(
        (a) => differenceInCalendarDays(new Date(), new Date(a.createdAt)) < 7,
      ).length,
    };
  }, [all]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: all.length, unread: stats.unread };
    for (const a of all) c[a.category] = (c[a.category] || 0) + 1;
    return c;
  }, [all, stats.unread]);

  // In the Unread view the open post stays after it is read, so the row the
  // person is reading doesn't vanish from under them.
  const visible = useMemo(
    () =>
      all.filter((a) =>
        filter === "all"
          ? true
          : filter === "unread"
            ? !a.hasRead || a._id === openId
            : a.category === filter,
      ),
    [all, filter, openId],
  );

  /* ---------------- actions ---------------- */
  const openPost = (a: Announcement, scroll = false) => {
    setOpenId(a._id);
    if (!a.hasRead) readMut.mutate(a._id);
    if (scroll) {
      if (filter !== "all" && filter !== a.category) setFilter("all");
      window.setTimeout(
        () =>
          document
            .getElementById(`ann-${a._id}`)
            ?.scrollIntoView({ behavior: "smooth", block: "start" }),
        60,
      );
    }
  };
  const toggle = (a: Announcement) =>
    openId === a._id ? setOpenId(null) : openPost(a);

  const markAllRead = () => {
    const unread = all.filter((a) => !a.hasRead);
    unread.forEach((a) => readMut.mutate(a._id));
    if (unread.length) showSuccessToast(`Marked ${unread.length} as read`);
  };

  const openCreate = () => {
    setEditing(null);
    setComposerOpen(true);
  };
  const openEdit = (a: Announcement) => {
    setEditing(a);
    setComposerOpen(true);
  };

  const pick = (f: string) => {
    setFilter(f);
    document
      .getElementById("ann-feed")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const bandStats: BandStat[] = [
    {
      key: "total",
      label: "On the board",
      value: stats.total,
      caption: "Live posts you can see",
      icon: NewspaperIcon,
      badge: "rgb(var(--brand-600))",
      onClick: () => pick("all"),
    },
    {
      key: "unread",
      label: "Unread",
      value: stats.unread,
      caption: stats.unread ? "Waiting for you" : "All caught up",
      icon: EnvelopeIcon,
      badge: "rgb(var(--info-500))",
      attention: stats.unread > 0,
      onClick: () => pick("unread"),
    },
    {
      key: "pinned",
      label: "Pinned",
      value: stats.pinned,
      caption: "Kept at the top",
      icon: BookmarkIcon,
      badge: "rgb(var(--warning-500))",
    },
    {
      key: "week",
      label: "This week",
      value: stats.week,
      caption: "Posted in the last 7 days",
      icon: SparklesIcon,
      badge: "rgb(var(--success-500))",
    },
  ];

  const today = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  /* ---------------- render ---------------- */
  return (
    <div className="space-y-6">
      {/* Header, in the dashboard's style */}
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 text-[13px] font-medium text-gray-500 dark:text-gray-400">
            <MegaphoneIcon className="h-4 w-4 text-brand-600 dark:text-brand-300" />
            Company news - {today}
          </p>
          <h1 className="mt-2 font-display text-[30px] font-bold leading-[1.08] tracking-[-0.04em] text-gray-900 dark:text-white xl:text-[38px]">
            Announcements
          </h1>
          <p className="mt-2 max-w-[60ch] text-[14.5px] leading-relaxed text-gray-500 dark:text-gray-400">
            {canManage
              ? "Post news, events and policy changes. The people you choose are notified the moment a post goes up."
              : "News, events and policy changes from your HR team."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {stats.unread > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="deck-focus inline-flex h-10 items-center gap-2 rounded-full border border-[var(--deck-edge)] bg-[var(--deck-card)] px-4 text-[13px] font-semibold text-gray-800 shadow-[var(--deck-shadow)] transition-colors hover:text-brand-700 dark:text-gray-100 dark:hover:text-white"
            >
              <CheckIcon className="h-4 w-4" />
              Mark all as read
            </button>
          )}
          {canManage && (
            <button
              type="button"
              onClick={openCreate}
              className="deck-focus inline-flex h-10 items-center gap-1.5 rounded-full bg-brand-600 px-4 text-[13px] font-semibold text-white shadow-[0_14px_28px_-14px_rgb(var(--brand-600))] transition-all hover:-translate-y-0.5 hover:bg-brand-700"
            >
              <PlusIcon className="h-4 w-4" />
              New announcement
            </button>
          )}
        </div>
      </header>

      <DeckGrid className="grid grid-cols-12 gap-6">
        <Cell className="col-span-12 lg:col-span-7 xl:col-span-8">
          <LeadCard
            a={all[0]}
            loading={isLoading}
            onRead={(a) => openPost(a, true)}
          />
        </Cell>
        <Cell className="col-span-12 lg:col-span-5 xl:col-span-4">
          <ReadingCard
            total={stats.total}
            unread={stats.unread}
            loading={isLoading}
            onMarkAll={markAllRead}
          />
        </Cell>

        <Cell className="col-span-12">
          <StatBand
            title="The board at a glance"
            text={
              stats.total
                ? `${stats.total} live ${stats.total === 1 ? "post" : "posts"}, ${stats.week} of them from this week.`
                : "Posts appear here as HR shares them."
            }
            loading={isLoading}
            stats={bandStats}
            action={
              canManage
                ? {
                    title: "New announcement",
                    text: "Notify your team",
                    onClick: openCreate,
                  }
                : {
                    title: "Read unread",
                    text: stats.unread
                      ? `${stats.unread} waiting`
                      : "All caught up",
                    onClick: () => pick("unread"),
                  }
            }
          />
        </Cell>

        <Cell className="col-span-12 lg:col-span-7 xl:col-span-8">
          <div id="ann-feed" className="h-full scroll-mt-24">
            <FeedCard
              items={visible}
              loading={isLoading}
              openId={openId}
              canManage={canManage}
              reactBusy={reactMut.isPending}
              filter={filter}
              setFilter={setFilter}
              counts={counts}
              search={search}
              setSearch={setSearch}
              onToggle={toggle}
              onReact={(a, emoji) => reactMut.mutate({ id: a._id, emoji })}
              onEdit={openEdit}
              onPin={(a) => pinMut.mutate(a)}
              onDelete={setConfirmDel}
            />
          </div>
        </Cell>
        <Cell className="col-span-12 space-y-6 lg:col-span-5 xl:col-span-4">
          <CategoryCard
            counts={counts}
            total={stats.total}
            active={filter}
            onPick={pick}
          />
          <LovedCard items={all} onOpen={(a) => openPost(a, true)} />
        </Cell>
      </DeckGrid>

      <Composer
        open={composerOpen}
        editing={editing}
        saving={createMut.isPending || updateMut.isPending}
        onClose={() => {
          setComposerOpen(false);
          setEditing(null);
        }}
        onSubmit={(d) =>
          editing
            ? updateMut.mutate({ id: editing._id, d })
            : createMut.mutate(d)
        }
      />

      <ConfirmDialog
        open={!!confirmDel}
        onClose={() => setConfirmDel(null)}
        onConfirm={() => {
          if (confirmDel) deleteMut.mutate(confirmDel._id);
          setConfirmDel(null);
        }}
        loading={deleteMut.isPending}
        variant="danger"
        title={`Delete "${confirmDel?.title ?? ""}"?`}
        description="The post is removed for everyone, with its reactions and read receipts."
        consequences={["This can't be undone."]}
        confirmLabel="Delete announcement"
      />
    </div>
  );
};

export default AnnouncementsPage;
