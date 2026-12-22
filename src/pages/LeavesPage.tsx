import React, { useCallback, useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { leavesAPI } from "../services/api";
import { showErrorToast } from "../utils/toastHelpers";
import MobileLeaveList from "../components/leaves/MobileLeaveList";
import LeaveDetailSheet from "../components/leaves/LeaveDetailSheet";
import { employeeOf, type LeaveRow } from "../components/leaves/leaveParts";
import LeaveHero from "../components/leaves/studio/LeaveHero";
import LeaveBoard from "../components/leaves/studio/LeaveBoard";
import DeclineDialog from "../components/leaves/studio/DeclineDialog";
import OutcomePop, {
  type Outcome,
} from "../components/leaves/studio/OutcomePop";
import LogoLoader from "../components/LogoLoader";
import "../styles/design-system.css";
import { apiErrorMessage } from "../utils/apiError";

/**
 * Leave requests: the hero with the queue at a glance, the board of tickets
 * beside the open request, and the moments in between - the decline dialog
 * that asks for a reason, and the pop-up that confirms every outcome
 * (approved, declined, or a new request sent from the apply page).
 *
 * One unfiltered list backs every filter, so switching never refetches. A
 * decision patches that list at once and the server then reconciles it.
 */

const LeavesPage: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const [selectedStatus, setSelectedStatus] = useState<string>("");
  /** The request shown in the mobile detail sheet. */
  const [detailLeave, setDetailLeave] = useState<LeaveRow | null>(null);
  /** The request open in the board's pass. */
  const [deskSelected, setDeskSelected] = useState<string | null>(null);
  /** The request a decision is being saved for. */
  const [busyId, setBusyId] = useState<string | null>(null);
  /** The request being declined, and where the board moves after. */
  const [declining, setDeclining] = useState<LeaveRow | null>(null);
  const [afterDecide, setAfterDecide] = useState<string | null>(null);
  /** The pop-up's subject. */
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);

  useEffect(() => {
    const statusFromUrl = searchParams.get("status");
    if (statusFromUrl) setSelectedStatus(statusFromUrl);
  }, [searchParams]);

  const {
    data: leavesData,
    isLoading,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["leaves"],
    queryFn: () => leavesAPI.getLeaves(1, 200),
    refetchInterval: false, // Real-time via Socket.IO (see useSocket) - no polling.
    refetchOnWindowFocus: false,
    staleTime: 5 * 60 * 1000,
  });

  const allLeaves: LeaveRow[] = leavesData?.data?.leaves || [];
  const leaves = React.useMemo(
    () =>
      selectedStatus
        ? allLeaves.filter((l) => l.status === selectedStatus)
        : allLeaves,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [leavesData, selectedStatus],
  );

  /* A request just sent from the apply page: greet it, then forget the
     navigation state so a reload does not greet it again. */
  useEffect(() => {
    const sent = (location.state as any)?.submitted;
    if (!sent) return;
    setOutcome({
      kind: "submitted",
      leaveType: sent.leaveType,
      startDate: sent.startDate,
      endDate: sent.endDate,
      days: sent.days,
      warnings: sent.warnings,
    });
    if (sent._id) setHighlightId(sent._id);
    navigate(location.pathname + location.search, {
      replace: true,
      state: null,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  useEffect(() => {
    if (!highlightId) return;
    const t = window.setTimeout(() => setHighlightId(null), 4000);
    return () => window.clearTimeout(t);
  }, [highlightId]);

  const reviewLeaveMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      leavesAPI.reviewLeave(id, data),
    onSuccess: (response, { id, data }) => {
      const updatedLeave = response?.data?.leave;
      const patch = (leave: any) =>
        leave._id === id
          ? {
              ...leave,
              status: data.status,
              reviewComments: data.reviewComments,
              reviewedDate:
                updatedLeave?.reviewedDate || new Date().toISOString(),
              reviewedBy: updatedLeave?.reviewedBy || { name: user?.name },
            }
          : leave;

      queryClient.setQueryData(["leaves"], (old: any) =>
        old?.data?.leaves
          ? {
              ...old,
              data: { ...old.data, leaves: old.data.leaves.map(patch) },
            }
          : old,
      );

      const emp = updatedLeave?.employee;
      const empId = typeof emp === "object" ? emp?._id || emp?.id : emp;
      if (empId)
        queryClient.setQueryData(
          ["employee-leave-requests", empId],
          (old: any) =>
            old?.data?.leaves
              ? {
                  ...old,
                  data: { ...old.data, leaves: old.data.leaves.map(patch) },
                }
              : old,
        );

      queryClient.invalidateQueries({ queryKey: ["leaves"] });
      queryClient.invalidateQueries({ queryKey: ["recent-leaves"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
    },
    onError: (error: any) => {
      showErrorToast(
        apiErrorMessage(error, "The decision could not be saved. Please try again."),
      );
    },
  });

  const outcomeFor = (
    leave: LeaveRow,
    kind: "approved" | "declined",
    reason?: string,
  ): Outcome => ({
    kind,
    name: employeeOf(leave).name,
    leaveType: leave.leaveType,
    startDate: leave.startDate,
    endDate: leave.endDate,
    days: leave.totalDays,
    reason,
  });

  const approve = async (leave: LeaveRow, next: string | null) => {
    setBusyId(leave._id);
    try {
      await reviewLeaveMutation.mutateAsync({
        id: leave._id,
        data: { status: "approved" },
      });
      if (next) setDeskSelected(next);
      setDetailLeave(null);
      setOutcome(outcomeFor(leave, "approved"));
    } catch {
      /* reported by onError */
    } finally {
      setBusyId(null);
    }
  };

  const startDecline = (leave: LeaveRow, next: string | null) => {
    setAfterDecide(next);
    setDeclining(leave);
  };

  const confirmDecline = async (reason: string) => {
    if (!declining) return;
    const leave = declining;
    setBusyId(leave._id);
    try {
      await reviewLeaveMutation.mutateAsync({
        id: leave._id,
        data: { status: "rejected", reviewComments: reason },
      });
      if (afterDecide) setDeskSelected(afterDecide);
      setDeclining(null);
      setDetailLeave(null);
      setOutcome(outcomeFor(leave, "declined", reason));
    } catch {
      /* reported by onError; the dialog stays open to retry */
    } finally {
      setBusyId(null);
    }
  };

  const pendingLeft = allLeaves.filter((l) => l.status === "pending").length;
  const closeOutcome = useCallback(() => setOutcome(null), []);
  /* The board has already moved to the next waiting request; this narrows
     it to the queue so the reviewer can keep going. */
  const goNext = () => setSelectedStatus("pending");

  if (isLoading) {
    return <LogoLoader label="Loading leave requests..." />;
  }

  return (
    <div className="space-y-6">
      <LeaveHero
        leaves={allLeaves}
        isAdmin={isAdmin}
        refreshing={isFetching}
        onRefresh={() => refetch()}
        onRequest={isAdmin ? undefined : () => navigate("/apply-leave")}
        onShowPending={() => setSelectedStatus("pending")}
      />

      {/* Phones: one card per request, with its own header and filters. */}
      <MobileLeaveList
        leaves={leaves}
        allLeaves={allLeaves}
        selectedStatus={selectedStatus}
        onSelectStatus={setSelectedStatus}
        onRefresh={() => refetch()}
        isRefreshing={isFetching}
        onOpen={(leave) => setDetailLeave(leave)}
        isAdmin={isAdmin}
      />
      <LeaveDetailSheet
        leave={detailLeave}
        onClose={() => setDetailLeave(null)}
        isAdmin={isAdmin}
        onApprove={(id) => {
          const l = allLeaves.find((x) => x._id === id);
          if (l) approve(l, null);
        }}
        onReject={(id) => {
          const l = allLeaves.find((x) => x._id === id);
          if (l) startDecline(l, null);
        }}
      />

      <LeaveBoard
        leaves={allLeaves}
        isAdmin={isAdmin}
        status={selectedStatus}
        onStatus={setSelectedStatus}
        busyId={busyId}
        selectedId={deskSelected}
        onSelect={setDeskSelected}
        onOpenEmployee={(id) => navigate(`/employees/${id}`)}
        onApprove={approve}
        onReject={startDecline}
        highlightId={highlightId}
      />

      <DeclineDialog
        leave={declining}
        busy={!!declining && busyId === declining._id}
        onCancel={() => setDeclining(null)}
        onConfirm={confirmDecline}
      />

      <OutcomePop
        outcome={outcome}
        onClose={closeOutcome}
        nextLabel={
          isAdmin && pendingLeft > 0
            ? `Next request (${pendingLeft} left)`
            : undefined
        }
        onNext={isAdmin && pendingLeft > 0 ? goNext : undefined}
      />
    </div>
  );
};

export default LeavesPage;
