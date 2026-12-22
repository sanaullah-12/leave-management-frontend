import React, { useMemo, useRef, useState } from "react";
import { XCircleIcon as XCircleSolid } from "@heroicons/react/24/solid";
import { useAuth } from "../context/AuthContext";
import Modal from "../components/ui/Modal";
import InlineLoader from "../components/InlineLoader";
import WfhRequestDrawer from "../components/workFromHome/WfhRequestDrawer";
import TodayConsole from "../components/wfh/TodayConsole";
import LiveFloor from "../components/wfh/LiveFloor";
import ReviewQueue from "../components/wfh/ReviewQueue";
import RequestTimeline from "../components/wfh/RequestTimeline";
import Planner, { type PlannerInput } from "../components/wfh/Planner";
import { isoDay, localIso } from "../components/wfh/wfhParts";
import {
  useWfhRequests,
  useWfhStats,
  useSubmitWfhRequest,
  useReviewWfhRequest,
  useCancelWfhRequest,
  useWfhPolicy,
  type WfhRequest,
} from "../hooks/useWorkFromHome";
import { showSuccessToast, showErrorToast } from "../utils/toastHelpers";
import "../styles/wfh-desk.css";
import { apiErrorMessage } from "../utils/apiError";

/**
 * Work From Home
 * --------------
 * One page, two readings, ordered by urgency.
 *
 * An employee opens on today: the work timer when today is an approved home
 * day, or the next one when it is not. Below it they plan a new day, and below
 * that is every request they have made.
 *
 * An admin opens on the home floor - everyone approved to work from home
 * today, live - then the requests waiting for a decision, then the full
 * history. An admin with their own approved day gets their own console above
 * the floor; one without does not see an office-day panel meant for
 * employees.
 *
 * Everything here updates over Socket.IO - a decision made in one browser, or
 * a timer paused in another, reaches the rest without a refresh.
 */

const WorkFromHomePage: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const planRef = useRef<HTMLDivElement>(null);

  const [status, setStatus] = useState("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [openRequest, setOpenRequest] = useState<WfhRequest | null>(null);
  /** The request being rejected, and the reason being typed for it. */
  const [rejecting, setRejecting] = useState<WfhRequest | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  const filters = useMemo(() => (status === "all" ? {} : { status }), [status]);
  const { data: requests = [], isLoading } = useWfhRequests(filters);
  // The queue and the next home day are read whatever the history's filter.
  const { data: pending = [], isLoading: pendingLoading } = useWfhRequests(
    useMemo(() => ({ status: "pending" }), []),
  );
  const { data: approved = [] } = useWfhRequests(
    useMemo(() => ({ status: "approved" }), []),
  );
  const { data: stats } = useWfhStats();
  const { data: policy } = useWfhPolicy();

  const submit = useSubmitWfhRequest();
  const review = useReviewWfhRequest();
  const cancel = useCancelWfhRequest();

  const today = localIso();
  const nextDay = useMemo(
    () =>
      [...approved]
        .filter((r) => isoDay(r.startDate) > today)
        .sort((a, b) => a.startDate.localeCompare(b.startDate))[0] || null,
    [approved, today],
  );

  // Days an employee's own pending or approved requests already cover. The
  // planner's one-tap picks skip them: the API refuses an overlapping request.
  const taken = useMemo(() => {
    const out = new Set<string>();
    for (const r of [...pending, ...approved]) {
      const end = isoDay(r.endDate || r.startDate);
      const d = new Date(`${isoDay(r.startDate)}T00:00:00`);
      for (let i = 0; i < 62 && localIso(d) <= end; i++) {
        out.add(localIso(d));
        d.setDate(d.getDate() + 1);
      }
    }
    return out;
  }, [pending, approved]);

  const handleSubmit = async (data: PlannerInput) => {
    try {
      await submit.mutateAsync(data);
      showSuccessToast("Work from home request sent");
    } catch (error: any) {
      showErrorToast(
        apiErrorMessage(error, "Could not submit the request"),
      );
      // Rethrown so the form keeps what was typed rather than clearing it.
      throw error;
    }
  };

  const applyReview = async (
    request: WfhRequest,
    next: "approved" | "rejected",
    reviewComments = "",
  ) => {
    setBusyId(request._id);
    try {
      await review.mutateAsync({
        id: request._id,
        status: next,
        reviewComments,
      });
      showSuccessToast(
        request.isBackdated && next === "approved"
          ? "Approved. Those days now read as work from home instead of absent."
          : `Request ${next}. The employee has been notified.`,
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
    request: WfhRequest,
    next: "approved" | "rejected",
  ) => {
    // A rejection without a word back is the one that generates a follow-up
    // question, so a reason is asked for in the app's own dialog.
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

  const handleCancel = async (request: WfhRequest) => {
    setBusyId(request._id);
    try {
      await cancel.mutateAsync(request._id);
      showSuccessToast("Request withdrawn");
    } catch (error: any) {
      showErrorToast(
        apiErrorMessage(error, "Could not withdraw the request"),
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <TodayConsole
        name={user?.name}
        nextDay={nextDay}
        showOfficeDay={!isAdmin}
        onPlan={() =>
          planRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          })
        }
      />

      {isAdmin ? (
        <>
          <LiveFloor />
          <ReviewQueue
            requests={pending}
            loading={pendingLoading}
            busyId={busyId}
            onReview={handleReview}
            onOpen={setOpenRequest}
          />
        </>
      ) : (
        <div ref={planRef} className="scroll-mt-24">
          <Planner
            onSubmit={handleSubmit}
            submitting={submit.isPending}
            policy={policy}
            taken={taken}
            name={user?.name}
            avatar={user?.profilePicture}
          />
        </div>
      )}

      <RequestTimeline
        requests={requests}
        stats={stats}
        loading={isLoading}
        status={status}
        onStatus={setStatus}
        showEmployee={isAdmin}
        busyId={busyId}
        onOpen={setOpenRequest}
        onCancel={isAdmin ? undefined : handleCancel}
      />

      {/* The report behind any request: what was asked for, and what the
          work timer recorded against it. */}
      <WfhRequestDrawer
        request={openRequest}
        onClose={() => setOpenRequest(null)}
        onReview={
          isAdmin
            ? async (request, next) => {
                await handleReview(request, next);
                setOpenRequest(null);
              }
            : undefined
        }
        busy={Boolean(openRequest) && busyId === openRequest?._id}
      />

      <Modal
        open={Boolean(rejecting)}
        onClose={() => setRejecting(null)}
        size="md"
        icon={<XCircleSolid className="h-6 w-6" />}
        iconClassName="bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400"
        title="Decline this request"
        description="Let the employee know why the day was declined."
        footer={
          <>
            <button
              onClick={() => setRejecting(null)}
              disabled={review.isPending}
              className="rounded-full px-3.5 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-100 disabled:opacity-60 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              Cancel
            </button>
            <button
              onClick={handleRejectSubmit}
              disabled={review.isPending}
              className="rounded-full bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-70"
            >
              {review.isPending ? (
                <InlineLoader label="Declining..." />
              ) : (
                "Decline request"
              )}
            </button>
          </>
        }
      >
        <textarea
          value={rejectionReason}
          onChange={(event) => setRejectionReason(event.target.value)}
          placeholder="Enter a reason..."
          rows={4}
          maxLength={500}
          className="w-full resize-none rounded-2xl border-0 bg-[var(--deck-well)] p-3.5 text-sm text-gray-900 outline-none transition-shadow focus:ring-2 focus:ring-red-500/30 dark:text-gray-100"
        />
        <div className="mt-1.5 text-right text-xs tabular-nums text-gray-400">
          {rejectionReason.length}/500
        </div>
      </Modal>
    </div>
  );
};

export default WorkFromHomePage;
