import React from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, useAnimationControls, useReducedMotion } from "framer-motion";
import { CheckIcon, PencilSquareIcon } from "@heroicons/react/24/outline";
import { useAuth } from "../context/AuthContext";
import { leavesAPI } from "../services/api";
import { showErrorToast } from "../utils/toastHelpers";
import type { LeaveRow } from "../components/leaves/leaveParts";
import { DECK_EASE } from "../components/dashboard/deck/motionKit";
import {
  shortDay,
  typeInk,
  typeLabel,
} from "../components/leaves/studio/studioParts";
import { getHoliday } from "../data/holidays";
import {
  balanceOf,
  type Bal,
  type CoreType,
} from "../components/activity/activityParts";
import TypePicker from "../components/apply/TypePicker";
import RangeCalendar from "../components/apply/RangeCalendar";
import LeavePass, { type Notice } from "../components/apply/LeavePass";
import {
  addDays,
  earliestStart,
  iso,
  isWeekend,
  liveMine,
  leaveOn,
  longDay,
  NOTICE_DAYS,
  sameDayType,
  soft,
  spanDays,
  typeInfo,
} from "../components/apply/applyParts";
import { apiErrorMessage } from "../utils/apiError";

/**
 * Apply for leave, as three short steps beside a pass that fills in as they
 * are completed: what kind of leave, which days, and why. Everything the
 * server would object to (overlaps, a balance overrun) is said on the pass
 * before sending, not after.
 *
 * On success the leave page greets the new request with its "sent" pop-up,
 * as before: the navigation state shape is unchanged.
 */

const REASON_MAX = 500;

const Step: React.FC<{
  n: number;
  title: string;
  sub: string;
  done: boolean;
  error?: string;
  controls?: ReturnType<typeof useAnimationControls>;
  delay: number;
  children: React.ReactNode;
}> = ({ n, title, sub, done, error, controls, delay, children }) => {
  const reduce = useReducedMotion();
  return (
    <motion.section
      initial={reduce ? false : { opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.55, ease: DECK_EASE }}
    >
      <motion.div animate={controls} className="deck-card !h-auto">
        <div className="mb-5 flex items-start gap-3.5">
          <span className="relative grid h-9 w-9 shrink-0 place-items-center">
            <motion.span
              className="absolute inset-0 rounded-full"
              animate={{
                backgroundColor: done
                  ? "rgb(var(--brand-600))"
                  : "rgb(var(--brand-500) / 0.12)",
                scale: done ? [1, 1.15, 1] : 1,
              }}
              transition={{ duration: 0.4 }}
            />
            {done ? (
              <motion.span
                initial={{ scale: 0, rotate: -40 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 500, damping: 18 }}
                className="relative"
              >
                <CheckIcon className="h-4 w-4 text-white" strokeWidth={3} />
              </motion.span>
            ) : (
              <span className="relative text-[14px] font-bold text-brand-700 dark:text-brand-300">
                {n}
              </span>
            )}
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-[17px] font-bold text-gray-900 dark:text-white">
              {title}
            </h2>
            <p className="mt-0.5 text-[13px] text-gray-500 dark:text-gray-400">
              {sub}
            </p>
            {error && (
              <motion.p
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-1 text-[12.5px] font-semibold text-danger-600 dark:text-danger-400"
              >
                {error}
              </motion.p>
            )}
          </div>
        </div>
        {children}
      </motion.div>
    </motion.section>
  );
};

const ApplyLeavePage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const reduce = useReducedMotion();

  const [type, setType] = React.useState("");
  const [start, setStart] = React.useState<Date | null>(null);
  const [end, setEnd] = React.useState<Date | null>(null);
  const [reason, setReason] = React.useState("");
  const [tried, setTried] = React.useState(false);
  const [flying, setFlying] = React.useState(false);
  // Where a sent request lands. Fetch that page's code now, so arriving
  // there after sending does not wait on a download and pop in late.
  React.useEffect(() => {
    void import("./LeavesPage");
  }, []);
  const shakeType = useAnimationControls();
  const shakeDates = useAnimationControls();
  const shakeReason = useAnimationControls();

  const { data: balanceRes } = useQuery({
    queryKey: ["leave-balance"],
    queryFn: () => leavesAPI.getLeaveBalance(),
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
  const { data: leavesRes } = useQuery({
    queryKey: ["employee-leave-requests", user?.id],
    queryFn: () => leavesAPI.getLeaves(1, 100, undefined, user?.id),
    enabled: !!user,
    staleTime: 2 * 60 * 1000,
  });

  const rawBal: Record<string, Bal> | undefined = (balanceRes as any)?.data
    ?.balance;
  const balance = (key: string) =>
    typeInfo(key)?.core ? balanceOf(rawBal, key as CoreType) : undefined;
  const mine = liveMine(((leavesRes as any)?.data?.leaves || []) as LeaveRow[]);

  const info = typeInfo(type);
  const ink = info ? typeInk(type) : "rgb(var(--brand-600))";
  const days = start ? spanDays(start, end || start) : 0;
  const bal = balance(type);
  const earliest = earliestStart(type);
  const noticeRule = sameDayType(type)
    ? ""
    : `${info?.label ?? "This"} leave needs ${NOTICE_DAYS} days' notice, so the earliest start is ${longDay(earliest)}. Only sick and emergency leave can start today.`;

  // Switching to a type with a notice period drops dates it no longer allows.
  React.useEffect(() => {
    if (start && start < earliest) {
      setStart(null);
      setEnd(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type]);

  // What is worth saying before the request goes out.
  const notices: Notice[] = [];
  if (start) {
    const last = end || start;
    const range: Date[] = [];
    for (let d = start; d <= last; d = addDays(d, 1)) range.push(d);
    const clash = range.map((d) => leaveOn(mine, d)).find(Boolean);
    if (clash)
      notices.push({
        tone: "warn",
        text: `You already have ${typeLabel(clash.leaveType).toLowerCase()} leave (${clash.status}) from ${shortDay(clash.startDate)}. Overlapping requests are refused.`,
      });
    if (bal && days > bal.remaining)
      notices.push({
        tone: "warn",
        text: `This is ${days - bal.remaining} ${days - bal.remaining === 1 ? "day" : "days"} more than the ${bal.remaining} ${info?.label.toLowerCase()} days you have left.`,
      });
    const hols = range
      .map((d) => getHoliday(d))
      .filter((h) => h?.type === "public");
    if (hols.length)
      notices.push({
        tone: "info",
        text: `${hols.map((h) => h!.name).join(", ")} ${hols.length === 1 ? "falls" : "fall"} in this range.`,
      });
    const weekend = range.filter(isWeekend).length;
    if (weekend)
      notices.push({
        tone: "info",
        text: `Includes ${weekend} weekend ${weekend === 1 ? "day" : "days"}. Leave is counted in calendar days.`,
      });
  }

  const missing = [
    !type && "a leave type",
    !start && "your dates",
    !reason.trim() && "a reason",
  ].filter(Boolean) as string[];
  const ready = missing.length === 0;

  const submit = useMutation({
    mutationFn: leavesAPI.submitLeave,
    onSuccess: (response: any) => {
      const newLeave = response.data.leave;
      const warnings: string[] = response.data.warnings || [];
      // Put the new request straight into the cached lists, so the leave
      // page opens with it already in place instead of drawing the old list
      // and then rebuilding it when a refetch lands.
      if (newLeave?._id) {
        const row = {
          ...newLeave,
          employee:
            typeof newLeave.employee === "object" && newLeave.employee
              ? newLeave.employee
              : {
                  _id: user?.id,
                  name: user?.name,
                  profilePicture: user?.profilePicture,
                },
        };
        const prepend = (old: any) =>
          old?.data?.leaves
            ? {
                ...old,
                data: {
                  ...old.data,
                  leaves: [
                    row,
                    ...old.data.leaves.filter((l: any) => l._id !== row._id),
                  ],
                },
              }
            : old;
        const own = queryClient.getQueryData([
          "employee-leave-requests",
          user?.id,
        ]);
        queryClient.setQueryData(["leaves"], (old: any) => {
          if (old?.data?.leaves) return prepend(old);
          // First visit for an employee: the leave page has no list yet and
          // would show its loader, then draw the page. An employee's list is
          // only their own requests, which this page already holds, so seed
          // it from those. An admin's list is everyone's: left to load.
          if (user?.role === "admin") return old;
          return prepend(own) ?? { data: { leaves: [row] } };
        });
        queryClient.setQueryData(
          ["employee-leave-requests", user?.id],
          prepend,
        );
      }
      // Mark everything stale without refetching here: a refetch on this
      // page would mark the days just requested as "already requested" while
      // the pass is still on screen. Each page refetches when it next mounts.
      [
        "leaves",
        "recent-leaves",
        "leave-balance",
        "dashboard-stats",
        "employee-leave-requests",
        "calendar-leaves",
      ].forEach((k) =>
        queryClient.invalidateQueries({ queryKey: [k], refetchType: "none" }),
      );
      setFlying(true);
      window.setTimeout(
        () =>
          navigate("/leaves", {
            state: {
              submitted: {
                _id: newLeave?._id,
                leaveType: newLeave?.leaveType,
                startDate: newLeave?.startDate,
                endDate: newLeave?.endDate,
                days: newLeave?.totalDays || days,
                warnings,
              },
            },
          }),
        reduce ? 0 : 650,
      );
    },
    onError: (error: any) => {
      showErrorToast(
        apiErrorMessage(
          error,
          "Failed to submit leave request. Please try again.",
        ),
      );
    },
  });

  const shake = { x: [0, -10, 9, -6, 4, 0], transition: { duration: 0.45 } };
  const onSubmit = () => {
    setTried(true);
    if (!ready) {
      if (!reduce) {
        if (!type) shakeType.start(shake);
        if (!start) shakeDates.start(shake);
        if (!reason.trim()) shakeReason.start(shake);
      }
      return;
    }
    submit.mutate({
      leaveType: type,
      startDate: iso(start!),
      endDate: iso(end || start!),
      reason: reason.trim(),
    });
  };

  const stepsDone = [!!type, !!start, !!reason.trim()];
  const doneCount = stepsDone.filter(Boolean).length;

  return (
    <div className="space-y-6">
      {/* Opening panel */}
      <section className="relative isolate overflow-hidden rounded-[32px] border border-[var(--deck-edge)] bg-[var(--deck-card)] p-5 shadow-[var(--deck-shadow)] sm:p-8">
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10"
        >
          <motion.span
            className="absolute -left-20 -top-40 h-[420px] w-[420px] rounded-full blur-3xl"
            animate={{ backgroundColor: soft(ink, 26) }}
            transition={{ duration: 0.6 }}
          />
          <motion.span
            className="absolute -right-10 -top-32 h-[340px] w-[340px] rounded-full bg-[rgb(var(--brand-300)/0.16)] blur-3xl"
            animate={
              reduce ? undefined : { x: [0, -24, 12, 0], y: [0, 18, -10, 0] }
            }
            transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
          />
        </span>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <motion.p
              initial={reduce ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex h-7 items-center gap-2 rounded-full bg-white/70 px-3 text-[12px] font-semibold text-gray-600 ring-1 ring-inset ring-[var(--deck-edge)] backdrop-blur dark:bg-white/5 dark:text-gray-300"
            >
              <PencilSquareIcon className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" />
              New request
            </motion.p>
            <motion.h1
              initial={reduce ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.06, duration: 0.6, ease: DECK_EASE }}
              className="mt-4 font-display text-[30px] font-extrabold leading-[1.1] tracking-tight text-gray-900 dark:text-white sm:text-[40px]"
            >
              Request{" "}
              <span className="bg-gradient-to-r from-brand-600 to-brand-400 bg-clip-text text-transparent">
                time off
              </span>
            </motion.h1>
            <motion.p
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.15 }}
              className="mt-2 max-w-lg text-[14.5px] text-gray-600 dark:text-gray-300"
            >
              Three quick steps. Your request is checked against your balance
              and your other leave as you go, so there are no surprises after
              sending.
            </motion.p>
          </div>

          <div className="flex items-center gap-3">
            {["Type", "Dates", "Reason"].map((label, i) => (
              <React.Fragment key={label}>
                {i > 0 && (
                  <span className="relative h-[3px] w-8 overflow-hidden rounded-full bg-gray-200 dark:bg-white/10 sm:w-12">
                    <motion.span
                      className="absolute inset-y-0 left-0 rounded-full bg-brand-500"
                      animate={{ width: stepsDone[i - 1] ? "100%" : "0%" }}
                      transition={{ duration: 0.5, ease: DECK_EASE }}
                    />
                  </span>
                )}
                <div className="flex flex-col items-center gap-1.5">
                  <motion.span
                    className="grid h-9 w-9 place-items-center rounded-full text-[13px] font-bold"
                    animate={{
                      backgroundColor: stepsDone[i]
                        ? "rgb(var(--brand-600))"
                        : "rgb(var(--brand-500) / 0.1)",
                      color: stepsDone[i] ? "#fff" : "rgb(var(--brand-700))",
                    }}
                  >
                    {stepsDone[i] ? (
                      <CheckIcon className="h-4 w-4" strokeWidth={3} />
                    ) : (
                      i + 1
                    )}
                  </motion.span>
                  <span className="text-[11.5px] font-semibold text-gray-500 dark:text-gray-400">
                    {label}
                  </span>
                </div>
              </React.Fragment>
            ))}
            <span className="ml-2 hidden font-display text-[13px] font-bold text-gray-400 sm:inline">
              {doneCount}/3
            </span>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="min-w-0 space-y-6 lg:col-span-7 xl:col-span-8">
          <Step
            n={1}
            title="What kind of leave?"
            sub="Allowance types show what you have left."
            done={!!type}
            error={tried && !type ? "Choose a leave type." : undefined}
            controls={shakeType}
            delay={0.1}
          >
            <TypePicker value={type} onChange={setType} balance={balance} />
          </Step>

          <Step
            n={2}
            title="Which days?"
            sub={
              start
                ? end && days > 1
                  ? `${days} days selected. Tap a day to start over.`
                  : "Tap the last day, or send as a single day."
                : noticeRule ||
                  "Tap the first day, then the last. One tap is a single day."
            }
            done={!!start}
            error={tried && !start ? "Pick at least one day." : undefined}
            controls={shakeDates}
            delay={0.18}
          >
            <RangeCalendar
              start={start}
              end={end}
              ink={ink}
              mine={mine}
              earliest={earliest}
              noticeTip={
                noticeRule
                  ? `${info?.label} leave needs ${NOTICE_DAYS} days' notice`
                  : undefined
              }
              onChange={(s, e) => {
                setStart(s);
                setEnd(e);
              }}
            />
          </Step>

          <Step
            n={3}
            title="Anything your manager should know?"
            sub="A short reason helps it get approved quickly."
            done={!!reason.trim()}
            error={tried && !reason.trim() ? "Add a short reason." : undefined}
            controls={shakeReason}
            delay={0.26}
          >
            {info && (
              <div className="mb-3 flex flex-wrap gap-2">
                {info.reasons.map((r, i) => (
                  <motion.button
                    key={r}
                    type="button"
                    initial={reduce ? false : { opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setReason(r)}
                    className="deck-focus inline-flex h-8 items-center rounded-full px-3 text-[12.5px] font-semibold transition-colors"
                    style={{
                      background: reason === r ? ink : soft(ink, 12),
                      color: reason === r ? "#fff" : ink,
                    }}
                  >
                    {r}
                  </motion.button>
                ))}
              </div>
            )}
            <div
              className="relative rounded-2xl bg-[var(--deck-well)] ring-1 ring-inset ring-[var(--deck-line)] transition-shadow focus-within:ring-2"
              style={{ ["--tw-ring-color" as string]: soft(ink, 60) }}
            >
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value.slice(0, REASON_MAX))}
                rows={4}
                placeholder="For example: travelling home for a family wedding."
                aria-label="Reason"
                className="block w-full resize-none rounded-2xl bg-transparent px-4 py-3 text-[14px] leading-relaxed text-gray-900 outline-none placeholder:text-gray-400 dark:text-gray-100"
              />
              <div className="flex items-center justify-between px-4 pb-2.5">
                <span className="h-1 w-24 overflow-hidden rounded-full bg-gray-200 dark:bg-white/10">
                  <motion.span
                    className="block h-full rounded-full"
                    style={{ background: ink }}
                    animate={{
                      width: `${(reason.length / REASON_MAX) * 100}%`,
                    }}
                  />
                </span>
                <span className="text-[11.5px] tabular-nums text-gray-400">
                  {reason.length}/{REASON_MAX}
                </span>
              </div>
            </div>
          </Step>
        </div>

        <aside className="lg:sticky lg:top-24 lg:col-span-5 lg:self-start xl:col-span-4">
          <LeavePass
            type={type}
            start={start}
            end={end || start}
            days={days}
            bal={bal}
            notices={notices}
            ready={ready}
            missing={missing}
            sending={submit.isPending}
            flying={flying}
            onSubmit={onSubmit}
          />
        </aside>
      </div>
    </div>
  );
};

export default ApplyLeavePage;
