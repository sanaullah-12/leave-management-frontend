import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { useMemo } from "react";
import { notificationsAPI } from "../services/api";
import { useAuth } from "../context/AuthContext";
import type {
  AppNotification,
  NotificationsResponse,
} from "../types/employeeVoice";

export const NOTIF_KEY = ["notifications"] as const;

/** Extract the voice id a notification points at (handles populated or raw). */
export function voiceIdOf(n: AppNotification): string | null {
  if (!n.voiceId) return null;
  return typeof n.voiceId === "string" ? n.voiceId : n.voiceId._id;
}

/** The bell caches one page; the notifications page caches several. */
type Cached = NotificationsResponse | InfiniteData<NotificationsResponse>;

/**
 * Reading and removing, shared by the bell and the notifications page. Every
 * cached list is updated at once, before the server answers, and put back if
 * it refuses.
 */
function useNotificationActions() {
  const qc = useQueryClient();

  /** Applies `fn` to every cached page; returns what to restore on failure. */
  const patch = async (
    fn: (page: NotificationsResponse) => NotificationsResponse,
  ) => {
    await qc.cancelQueries({ queryKey: NOTIF_KEY });
    const prev = qc.getQueriesData<Cached>({ queryKey: NOTIF_KEY });
    qc.setQueriesData<Cached>({ queryKey: NOTIF_KEY }, (old) =>
      !old ? old : "pages" in old ? { ...old, pages: old.pages.map(fn) } : fn(old),
    );
    return { prev };
  };

  /**
   * The same, keeping the count right. It is lowered by one rather than
   * recounted from the list, which holds only the newest few.
   */
  const patchOne = (
    id: string,
    wasUnread: boolean,
    fn: (list: AppNotification[]) => AppNotification[],
    gone = 0,
  ) =>
    patch((page) => ({
      ...page,
      notifications: page.notifications.some((n) => n._id === id)
        ? fn(page.notifications)
        : page.notifications,
      pagination: {
        ...page.pagination,
        total: page.pagination.total - gone,
        unreadCount: Math.max(
          0,
          page.pagination.unreadCount - (wasUnread ? 1 : 0),
        ),
      },
    }));

  const isUnread = (id: string) =>
    qc
      .getQueriesData<Cached>({ queryKey: NOTIF_KEY })
      .flatMap(([, d]) => (!d ? [] : "pages" in d ? d.pages : [d]))
      .some((page) => page.notifications.some((n) => n._id === id && !n.read));

  const settle = {
    onError: (
      _e: unknown,
      _v: unknown,
      ctx?: { prev: [readonly unknown[], Cached | undefined][] },
    ) => ctx?.prev.forEach(([key, data]) => qc.setQueryData(key, data)),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: NOTIF_KEY });
    },
  };

  const markRead = useMutation({
    mutationFn: (id: string) => notificationsAPI.markRead(id),
    onMutate: (id: string) =>
      patchOne(id, isUnread(id), (list) =>
        list.map((n) => (n._id === id ? { ...n, read: true } : n)),
      ),
    ...settle,
  });

  const markAllRead = useMutation<
    unknown,
    Error,
    void,
    { prev: [readonly unknown[], Cached | undefined][] }
  >({
    mutationFn: () => notificationsAPI.markAllRead(),
    onMutate: () =>
      patch((page) => ({
        ...page,
        notifications: page.notifications.map((n) => ({ ...n, read: true })),
        pagination: { ...page.pagination, unreadCount: 0 },
      })),
    ...settle,
  });

  const remove = useMutation({
    mutationFn: (n: AppNotification) => notificationsAPI.remove(n._id),
    onMutate: (n: AppNotification) =>
      patchOne(
        n._id,
        isUnread(n._id),
        (list) => list.filter((x) => x._id !== n._id),
        1,
      ),
    ...settle,
  });

  return {
    markRead: (id: string) => markRead.mutate(id),
    markAllRead: () => markAllRead.mutate(),
    remove: (n: AppNotification) => remove.mutate(n),
  };
}

/**
 * The newest notifications, live over Socket.IO (see useSocket). For the bell
 * and the dashboard toaster; the notifications page uses the inbox below.
 */
export function useNotifications(options?: { limit?: number }) {
  const { isAuthenticated } = useAuth();
  const limit = options?.limit ?? 20;

  // No polling. We keep a light refetch-on-focus as a safety net for missed
  // events after sleep/offline.
  const query = useQuery({
    queryKey: [...NOTIF_KEY, limit],
    queryFn: async () => {
      const res = await notificationsAPI.getNotifications(1, limit);
      return res.data as NotificationsResponse;
    },
    enabled: isAuthenticated,
    refetchInterval: false,
    refetchOnWindowFocus: true,
    staleTime: 30 * 1000,
  });

  return {
    notifications: query.data?.notifications ?? [],
    unreadCount: query.data?.pagination?.unreadCount ?? 0,
    isLoading: query.isLoading,
    /** True once the list has loaded at least once. */
    isLoaded: query.isSuccess,
    refetch: query.refetch,
    ...useNotificationActions(),
  };
}

const INBOX_PAGE = 50;

/** Every notification, a page at a time, for the notifications page. */
export function useNotificationInbox() {
  const { isAuthenticated } = useAuth();
  const query = useInfiniteQuery({
    queryKey: [...NOTIF_KEY, "inbox"],
    queryFn: async ({ pageParam }) => {
      const res = await notificationsAPI.getNotifications(pageParam, INBOX_PAGE);
      return res.data as NotificationsResponse;
    },
    initialPageParam: 1,
    getNextPageParam: ({ pagination }) =>
      pagination.current < pagination.pages ? pagination.current + 1 : undefined,
    enabled: isAuthenticated,
    refetchOnWindowFocus: true,
    staleTime: 30 * 1000,
  });

  // A notification that arrives between two page loads pushes the rest down,
  // so the same one can come back at the top of the next page.
  const notifications = useMemo(() => {
    const seen = new Map<string, AppNotification>();
    query.data?.pages.forEach((page) =>
      page.notifications.forEach((n) => seen.has(n._id) || seen.set(n._id, n)),
    );
    return [...seen.values()];
  }, [query.data]);
  const counts = query.data?.pages[0]?.pagination;

  return {
    notifications,
    unreadCount: counts?.unreadCount ?? 0,
    total: counts?.total ?? 0,
    isLoading: query.isLoading,
    /** Failed with nothing to show; a failed refresh keeps the old list. */
    isError: query.isError && !query.data,
    refetch: query.refetch,
    hasMore: query.hasNextPage,
    loadingMore: query.isFetchingNextPage,
    loadMore: query.fetchNextPage,
    ...useNotificationActions(),
  };
}
