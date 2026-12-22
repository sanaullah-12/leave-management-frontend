import React, { useMemo, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { InboxIcon } from "@heroicons/react/24/outline";
import { XCircleIcon as XCircleSolid } from "@heroicons/react/24/solid";
import Modal from "../components/ui/Modal";
import InlineLoader from "../components/InlineLoader";
import { EmptyNote, Shimmer } from "../components/dashboard/deck/primitives";
import SectionMark from "../components/attendance/desk/SectionMark";
import { scrollToEl } from "../components/attendance/desk/deskParts";
import {
  MAX_AGE_DAYS,
  isoDaysAgo,
  withinRequestWindow,
} from "../components/attendance/TimeChangeAction";
import DeskHero from "../components/timechange/DeskHero";
import DecisionTicket from "../components/timechange/DecisionTicket";
import FixList from "../components/timechange/FixList";
import RequestLedger from "../components/timechange/RequestLedger";
import {
  OVERDUE_DAYS,
  daysLeftFor,
  daysSince,
  impactOf,
  waitedFor,
} from "../components/timechange/tcParts";
import { useAuth } from "../context/AuthContext";
import { useLateHours } from "../hooks/useLateHours";
import {
  useCancelTimeChange,
  useMyTimeChanges,
  useReviewTimeChange,
  useTimeChangeQueue,
  type TimeChangeCounts,
  type TimeChangeRequest,
  type TimeChangeStatus,
} from "../hooks/useTimeChanges";
import { showErrorToast, showSuccessToast } from "../utils/toastHelpers";
import "../styles/time-change.css";
import { apiErrorMessage } from "../utils/apiError";

/**
 * Time Change Requests
 * --------------------
 * An admin works a queue: every pending request is a ticket that shows what
 * the machine read, what is asked for, and what an approval would do to the
 * day, with the decided requests in a ledger below. An employee sees their
 * late days from the request window, the ones closing soonest first, and
 * their own requests below. A new request starts from a late day and opens
 * the app-wide form (TimeChangeProvider).
 *
 * Approving changes nothing in the device record. The approved time becomes
 * the day's effective arrival on the server, so every attendance screen,
 * report and count picks it up on its next read.
 *
 * The server only requires the asked time to be earlier than the machine's,
 * not earlier than the start time, so an approval can leave a day late. Every
 * ticket and ledger line says so when it would.
 */

/** The server sends at most this many requests per list. */
const LIST_LIMIT = 100;

const TimeChangesPage: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [ledgerStatus, setLedgerStatus] = useState<TimeChangeStatus | "all">(
    "all",
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<TimeChangeRequest | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  const queueRef = useRef<HTMLDivElement>(null);
  const ledgerRef = useRef<HTMLDivElement>(null);

  // Admin: the pending queue always, and the ledger at the status picked.
  const pendingQueue = useTimeChangeQueue("pending", isAdmin);
  const history = useTimeChangeQueue(ledgerStatus, isAdmin);
  const mine = useMyTimeChanges(!isAdmin);

  // The employee's late days across the whole window a request is accepted
  // for. Judged by the server with approved changes applied, so a corrected
  // day comes back on time and is kept only to show that it was corrected.
  const lateWindow = useMemo(
    () => ({ startDate: isoDaysAgo(MAX_AGE_DAYS), endDate: isoDaysAgo(0) }),
    [],
  );
  const lateHours = useLateHours(user?.employeeId, {
    ...lateWindow,
    enabled: !isAdmin && Boolean(user?.employeeId),
  });
  const lateDays = useMemo(
    () => lateHours.entries.filter((e) => e.lateMinutes > 0 || e.timeCorrected),
    [lateHours.entries],
  );

  const review = useReviewTimeChange();
  const cancel = useCancelTimeChange();

  /* ---------------- what each role reads ---------------- */

  const pending = pendingQueue.data?.requests ?? [];

  const counts: TimeChangeCounts | null = useMemo(() => {
    if (isAdmin)
      return pendingQueue.data?.counts ?? history.data?.counts ?? null;
    const own = mine.data ?? [];
    return {
      pending: own.filter((r) => r.status === "pending").length,
      approved: own.filter((r) => r.status === "approved").length,
      rejected: own.filter((r) => r.status === "rejected").length,
      cancelled: own.filter((r) => r.status === "cancelled").length,
    };
  }, [isAdmin, pendingQueue.data, history.data, mine.data]);

  // The admin's ledger is the decided requests: pending ones are the tickets.
  const ledger = useMemo(() => {
    if (isAdmin) {
      const list = history.data?.requests ?? [];
      return ledgerStatus === "all"
        ? list.filter((r) => r.status !== "pending")
        : list;
    }
    const own = mine.data ?? [];
    return ledgerStatus === "all"
      ? own
      : own.filter((r) => r.status === ledgerStatus);
  }, [isAdmin, history.data, mine.data, ledgerStatus]);

  /** Employee: the late days still open to a request, soonest to close first. */
  const toFix = useMemo(() => {
    const asked = new Set(
      (mine.data ?? [])
        .filter((r) => r.status === "pending" || r.status === "approved")
        .map((r) => r.date),
    );
    return lateDays
      .filter(
        (e) =>
          e.lateMinutes > 0 &&
          !e.timeCorrected &&
          !asked.has(e.date) &&
          withinRequestWindow(e.date),
      )
      .map((e) => daysLeftFor(e.date))
      .sort((a, b) => a - b);
  }, [lateDays, mine.data]);

  const overdue = pending.filter(
    (r) => daysSince(r.createdAt) >= OVERDUE_DAYS,
  ).length;
  const wouldStayLate = pending.filter((r) => !impactOf(r).clears).length;

  /* ---------------- actions ---------------- */

  const applyReview = async (
    request: TimeChangeRequest,
    next: "approved" | "rejected",
    reviewComments = "",
  ) => {
    setBusyId(request.id);
    try {
      await review.mutateAsync({
        id: request.id,
        status: next,
        reviewComments,
      });
      showSuccessToast(
        next === "approved"
          ? `Approved. ${request.employee?.name || "The employee"}'s check-in on ${request.dateDisplay} is now ${request.requestedCheckInDisplay}.`
          : "Request rejected. The employee has been notified.",
      );
      return true;
    } catch (error: any) {
      showErrorToast(
        apiErrorMessage(error, "Could not update the request"),
      );
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const handleReview = async (
    request: TimeChangeRequest,
    next: "approved" | "rejected",
  ) => {
    if (next === "rejected") {
      setRejectionReason("");
      setRejecting(request);
      return;
    }
    await applyReview(request, "approved");
  };

  const handleRejectSubmit = async () => {
    if (!rejecting) return;
    if (!rejectionReason.trim()) {
      showErrorToast("Please provide a reason for rejection");
      return;
    }
    const done = await applyReview(
      rejecting,
      "rejected",
      rejectionReason.trim(),
    );
    if (done) {
      setRejecting(null);
      setRejectionReason("");
    }
  };

  const handleCancel = async (request: TimeChangeRequest) => {
    setBusyId(request.id);
    try {
      await cancel.mutateAsync(request.id);
      showSuccessToast("Request withdrawn");
    } catch (error: any) {
      showErrorToast(
        apiErrorMessage(error, "Could not withdraw the request"),
      );
    } finally {
      setBusyId(null);
    }
  };

  /** The hero's status bar: pending opens the queue, the rest the ledger. */
  const pickStatus = (s: TimeChangeStatus | "all") => {
    if (isAdmin && s === "pending") {
      scrollToEl(queueRef.current);
      return;
    }
    setLedgerStatus(s);
    scrollToEl(ledgerRef.current);
  };

  /* ---------------- hero copy ---------------- */

  const loadingHero = isAdmin
    ? pendingQueue.isLoading
    : mine.isLoading || lateHours.isLoading;

  const hero = isAdmin
    ? {
        headline: pending.length
          ? `${pending.length} ${pending.length === 1 ? "request needs" : "requests need"} a decision`
          : "The queue is clear",
        sentence: pending.length
          ? `The oldest has been waiting since ${new Date(pending[0].createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })} (${waitedFor(pending[0].createdAt).toLowerCase()}). Approving moves the day's arrival to the asked time; the machine punch is always kept.`
          : "Nothing is waiting for you. Decided requests are in the ledger below.",
        alert: overdue
          ? {
              text: `${overdue} ${overdue === 1 ? "has" : "have"} waited ${OVERDUE_DAYS} days or more`,
              urgent: true,
            }
          : wouldStayLate
            ? {
                text: `${wouldStayLate} would still leave the day late if approved`,
                urgent: true,
              }
            : null,
      }
    : {
        headline: toFix.length
          ? `${toFix.length} late ${toFix.length === 1 ? "day" : "days"} you can still fix`
          : "Nothing left to fix",
        sentence: `A late day can be asked about for ${MAX_AGE_DAYS} days. The machine punch is always kept; an approved time replaces it in every report.`,
        alert:
          toFix.length && toFix[0] <= 7
            ? {
                text:
                  toFix[0] <= 0
                    ? "The next one closes today"
                    : `The next one closes in ${toFix[0]} ${toFix[0] === 1 ? "day" : "days"}`,
                urgent: true,
              }
            : counts?.pending
              ? {
                  text: `${counts.pending} waiting for a decision`,
                  urgent: false,
                }
              : null,
      };

  const ledgerList = isAdmin
    ? (history.data?.requests ?? [])
    : (mine.data ?? []);

  return (
    <div className="space-y-7 pb-12">
      <DeskHero
        overline={isAdmin ? "Time changes - review" : "Time changes"}
        headline={hero.headline}
        sentence={hero.sentence}
        alert={hero.alert}
        counts={counts}
        loading={loadingHero}
        active={ledgerStatus}
        onStatus={pickStatus}
      />

      {isAdmin ? (
        <>
          <SectionMark
            ref={queueRef}
            index="01"
            title="Needs a decision"
            caption="Oldest first. Check what an approval does to the day before you decide."
          />
          {pendingQueue.isLoading ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 3 }, (_, i) => (
                <Shimmer key={i} className="h-[420px] w-full !rounded-[26px]" />
              ))}
            </div>
          ) : pending.length === 0 ? (
            <div className="deck-card !h-auto !p-6">
              <EmptyNote
                icon={InboxIcon}
                title="No requests are waiting"
                text="When someone asks for a time change it appears here as a ticket."
              />
            </div>
          ) : (
            <div className="grid auto-rows-fr gap-4 md:grid-cols-2 xl:grid-cols-3">
              <AnimatePresence>
                {pending.map((r, i) => (
                  <DecisionTicket
                    key={r.id}
                    request={r}
                    index={i}
                    busy={busyId === r.id}
                    own={Boolean(user?.id && r.employee?.id === user.id)}
                    onApprove={() => handleReview(r, "approved")}
                    onReject={() => handleReview(r, "rejected")}
                  />
                ))}
              </AnimatePresence>
            </div>
          )}

          <SectionMark
            ref={ledgerRef}
            index="02"
            title="Decided"
            caption="Every approved, rejected and withdrawn request. Open a line for the reason and the note."
          />
          <RequestLedger
            title="Ledger"
            caption="Newest first"
            requests={ledger}
            loading={history.isLoading}
            withNames
            status={ledgerStatus === "pending" ? "all" : ledgerStatus}
            onStatus={setLedgerStatus}
            counts={counts ?? {}}
            statuses={["approved", "rejected", "cancelled"]}
            busyId={busyId}
            capped={
              ledgerList.length >= LIST_LIMIT
                ? `Showing the latest ${LIST_LIMIT}. Pick a status to narrow the list.`
                : undefined
            }
            emptyText="Decided requests will be listed here."
          />
        </>
      ) : (
        <>
          <SectionMark
            index="01"
            title="Fix a late day"
            caption="Ask for a change straight from the day it is about."
          />
          <FixList
            entries={lateDays}
            requests={mine.data ?? []}
            loading={lateHours.isLoading || mine.isLoading}
            linked={Boolean(user?.employeeId)}
          />

          <SectionMark
            ref={ledgerRef}
            index="02"
            title="My requests"
            caption="What you asked for and what came of it"
          />
          <RequestLedger
            title="My requests"
            caption="Newest first. Open a line for the reason and the reply."
            requests={ledger}
            loading={mine.isLoading}
            withNames={false}
            status={ledgerStatus}
            onStatus={setLedgerStatus}
            counts={counts ?? {}}
            busyId={busyId}
            onCancel={handleCancel}
            emptyText="Use Request a change on a late day above to raise one."
          />
        </>
      )}

      <Modal
        open={Boolean(rejecting)}
        onClose={() => setRejecting(null)}
        size="md"
        icon={<XCircleSolid className="h-6 w-6" />}
        iconClassName="bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400"
        title="Reject this request"
        description="The day stays marked from the machine check-in. Let the employee know why."
        footer={
          <>
            <button
              onClick={() => setRejecting(null)}
              disabled={review.isPending}
              className="rounded-full border border-gray-200 px-3.5 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-60 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              Cancel
            </button>
            <button
              onClick={handleRejectSubmit}
              disabled={review.isPending}
              className="rounded-full bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-red-600/25 transition-all hover:bg-red-700 disabled:opacity-70"
            >
              {review.isPending ? (
                <InlineLoader label="Rejecting..." />
              ) : (
                "Confirm reject"
              )}
            </button>
          </>
        }
      >
        <textarea
          value={rejectionReason}
          onChange={(event) => setRejectionReason(event.target.value)}
          placeholder="Enter rejection reason..."
          rows={4}
          maxLength={500}
          className="w-full resize-none rounded-xl border border-gray-200 bg-gray-50/70 p-3.5 text-sm text-gray-900 outline-none transition-all focus:border-red-500 focus:bg-white focus:ring-4 focus:ring-red-500/10 dark:border-gray-700 dark:bg-gray-900/40 dark:text-gray-100 dark:focus:bg-gray-900"
        />
        <div className="mt-1.5 text-right text-xs tabular-nums text-gray-400">
          {rejectionReason.length}/500
        </div>
      </Modal>
    </div>
  );
};

export default TimeChangesPage;
