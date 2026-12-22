import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowPathIcon,
  BoltIcon,
  CalendarDaysIcon,
  CheckBadgeIcon,
  PlusIcon,
  SunIcon,
} from "@heroicons/react/24/outline";
import Avatar from "../../Avatar";
import { CountUp } from "../../dashboard/deck/motionKit";
import { employeeOf, type LeaveRow } from "../leaveParts";
import { DAY, dayStart, overlaps, rangeText, typeLabel } from "./studioParts";

/**
 * The top of the leave page: what is waiting, at a glance.
 *
 * The gauge is the whole queue as one arc - approved, waiting, declined - with
 * the waiting count in the middle, because that is the number this page is
 * opened for. Under it, four readings a reviewer (or, for an employee, the
 * requester) would otherwise work out by scrolling: who is off today, how
 * quickly requests are answered, the approval rate, and this month's demand.
 */

interface Props {
  leaves: LeaveRow[];
  isAdmin: boolean;
  refreshing: boolean;
  onRefresh: () => void;
  onRequest?: () => void;
  onShowPending: () => void;
}

const Gauge: React.FC<{
  approved: number;
  pending: number;
  rejected: number;
  label: string;
}> = ({ approved, pending, rejected, label }) => {
  const reduce = useReducedMotion();
  const [drawn, setDrawn] = React.useState(!!reduce);
  React.useEffect(() => {
    const t = window.setTimeout(() => setDrawn(true), 350);
    return () => window.clearTimeout(t);
  }, []);
  const total = approved + pending + rejected || 1;
  const parts = [
    { n: approved, ink: "rgb(var(--success-500))" },
    { n: pending, ink: "rgb(var(--warning-500))" },
    { n: rejected, ink: "rgb(var(--danger-500))" },
  ];
  const GAP = 1.2;
  let at = 0;
  return (
    <div className="relative mx-auto h-[132px] w-[244px]">
      <svg viewBox="0 0 244 132" className="h-full w-full overflow-visible">
        <path
          d="M 18 122 A 104 104 0 0 1 226 122"
          fill="none"
          stroke="var(--deck-well)"
          strokeWidth="16"
          strokeLinecap="round"
        />
        {parts.map((p, i) => {
          const len = (p.n / total) * 100;
          const start = at;
          at += len;
          if (!p.n) return null;
          const shown = Math.max(0, len - GAP);
          return (
            <path
              key={i}
              d="M 18 122 A 104 104 0 0 1 226 122"
              pathLength={100}
              fill="none"
              stroke={p.ink}
              strokeWidth="16"
              strokeLinecap="round"
              strokeDasharray={`${drawn ? shown : 0} 100`}
              strokeDashoffset={-start}
              style={{
                transition: `stroke-dasharray 1.1s cubic-bezier(0.22,1,0.36,1) ${i * 220}ms`,
              }}
            />
          );
        })}
      </svg>
      <div className="absolute inset-x-0 bottom-0 text-center">
        <p className="font-display text-[44px] font-bold leading-none tracking-[-0.05em] text-gray-900 dark:text-white">
          <CountUp value={pending} duration={1.4} />
        </p>
        <p className="mt-1 text-[12.5px] font-semibold text-gray-500 dark:text-gray-400">
          {label}
        </p>
      </div>
    </div>
  );
};

const Tile: React.FC<{
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  label: string;
  ink: string;
  i: number;
  children: React.ReactNode;
}> = ({ icon: Icon, label, ink, i, children }) => {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        delay: 0.25 + i * 0.08,
        duration: 0.5,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="group relative min-w-0 rounded-[20px] border border-[var(--deck-edge)] bg-white/60 p-4 backdrop-blur-md transition-all hover:-translate-y-0.5 hover:shadow-[0_18px_32px_-22px_rgba(15,23,42,0.45)] dark:bg-white/[0.04]"
    >
      <span className="flex items-center gap-2 text-[12px] font-semibold text-gray-500 dark:text-gray-400">
        <span
          className="grid h-7 w-7 place-items-center rounded-lg"
          style={{
            background: `color-mix(in srgb, ${ink} 14%, transparent)`,
            color: ink,
          }}
        >
          <Icon className="h-4 w-4" />
        </span>
        {label}
      </span>
      <div className="mt-3">{children}</div>
    </motion.div>
  );
};

const LeaveHero: React.FC<Props> = ({
  leaves,
  isAdmin,
  refreshing,
  onRefresh,
  onRequest,
  onShowPending,
}) => {
  const reduce = useReducedMotion();
  const today = dayStart();
  const count = (s: string) => leaves.filter((l) => l.status === s).length;
  const approved = count("approved");
  const pending = count("pending");
  const rejected = count("rejected");
  const decided = approved + rejected;

  const offToday = leaves.filter(
    (l) => l.status === "approved" && overlaps(l, today, today),
  );

  // How long a decision takes, from asking to answer.
  const waits = leaves
    .filter((l) => l.status !== "pending" && l.reviewedDate)
    .map(
      (l) =>
        (new Date(l.reviewedDate as string).getTime() -
          new Date(l.appliedDate || l.createdAt || l.startDate).getTime()) /
        3_600_000,
    )
    .filter((h) => h >= 0);
  const avgWait = waits.length
    ? waits.reduce((a, b) => a + b, 0) / waits.length
    : null;
  const waitText =
    avgWait === null
      ? "-"
      : avgWait < 1
        ? "< 1h"
        : avgWait < 48
          ? `${Math.round(avgWait)}h`
          : `${Math.round(avgWait / 24)}d`;

  const now = new Date();
  const monthDays = leaves
    .filter((l) => {
      const s = new Date(l.startDate);
      return (
        l.status !== "rejected" &&
        s.getMonth() === now.getMonth() &&
        s.getFullYear() === now.getFullYear()
      );
    })
    .reduce((a, l) => a + (l.totalDays || 0), 0);

  const next = leaves
    .filter((l) => l.status === "approved" && dayStart(l.startDate) >= today)
    .sort((a, b) => dayStart(a.startDate) - dayStart(b.startDate))[0];

  const dateLine = now.toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <section className="relative isolate overflow-hidden rounded-[32px] border border-[var(--deck-edge)] bg-[var(--deck-card)] p-6 shadow-[var(--deck-shadow)] sm:p-8">
      {/* Slow light in the background, in the brand's colours. */}
      <span aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        {[
          {
            c: "rgb(var(--brand-400) / 0.28)",
            x: "-8%",
            y: "-30%",
            s: 420,
            d: 0,
          },
          { c: "var(--tone-remote-soft)", x: "62%", y: "-40%", s: 380, d: 2 },
          {
            c: "rgb(var(--warning-300) / 0.18)",
            x: "35%",
            y: "55%",
            s: 360,
            d: 4,
          },
        ].map((b, i) => (
          <motion.span
            key={i}
            className="absolute rounded-full blur-3xl"
            style={{
              left: b.x,
              top: b.y,
              width: b.s,
              height: b.s,
              background: b.c,
            }}
            animate={
              reduce
                ? undefined
                : {
                    x: [0, 30, -20, 0],
                    y: [0, 20, -10, 0],
                    scale: [1, 1.08, 0.96, 1],
                  }
            }
            transition={{
              duration: 16,
              repeat: Infinity,
              delay: b.d,
              ease: "easeInOut",
            }}
          />
        ))}
      </span>

      <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <motion.p
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex h-7 items-center gap-2 rounded-full bg-white/70 px-3 text-[12px] font-semibold text-gray-600 ring-1 ring-inset ring-[var(--deck-edge)] backdrop-blur dark:bg-white/5 dark:text-gray-300"
          >
            <span className="relative flex h-2 w-2">
              {pending > 0 && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-60" />
              )}
              <span
                className={`relative inline-flex h-2 w-2 rounded-full ${pending ? "bg-amber-500" : "bg-emerald-500"}`}
              />
            </span>
            Time off - {dateLine}
          </motion.p>
          <motion.h1
            initial={
              reduce ? false : { opacity: 0, y: 14, filter: "blur(6px)" }
            }
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="mt-4 font-display text-[34px] font-bold leading-[1.05] tracking-[-0.045em] text-gray-900 dark:text-white xl:text-[44px]"
          >
            Leave requests
          </motion.h1>
          <motion.p
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12, duration: 0.5 }}
            className="mt-3 max-w-[52ch] text-[15px] leading-relaxed text-gray-600 dark:text-gray-300"
          >
            {isAdmin
              ? pending
                ? `${pending} ${pending === 1 ? "request is" : "requests are"} waiting for your decision. The soonest to start are at the top.`
                : "Everything is decided. New requests land here the moment someone applies."
              : pending
                ? `${pending} of your requests ${pending === 1 ? "is" : "are"} with HR. You will be notified as soon as it is decided.`
                : "Plan your time off and follow every request from sent to decided."}
          </motion.p>
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="mt-6 flex flex-wrap items-center gap-2.5"
          >
            {onRequest && (
              <button
                type="button"
                onClick={onRequest}
                className="group relative inline-flex h-11 items-center gap-2 overflow-hidden rounded-full bg-brand-600 px-5 text-[13.5px] font-semibold text-white shadow-[0_16px_32px_-14px_rgb(var(--brand-600))] transition-all hover:-translate-y-0.5 hover:bg-brand-700"
              >
                <span
                  aria-hidden
                  className="absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-white/25 transition-transform duration-700 group-hover:translate-x-[300%]"
                />
                <PlusIcon className="h-4 w-4 transition-transform duration-300 group-hover:rotate-90" />
                Request leave
              </button>
            )}
            {isAdmin && pending > 0 && (
              <button
                type="button"
                onClick={onShowPending}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-gray-900 px-5 text-[13.5px] font-semibold text-white transition-all hover:-translate-y-0.5 dark:bg-white dark:text-gray-900"
              >
                <BoltIcon className="h-4 w-4" />
                Review {pending} waiting
              </button>
            )}
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              aria-label="Refresh"
              className="grid h-11 w-11 place-items-center rounded-full bg-white/70 text-gray-600 ring-1 ring-inset ring-[var(--deck-edge)] backdrop-blur transition-colors hover:text-gray-900 disabled:opacity-60 dark:bg-white/5 dark:text-gray-300 dark:hover:text-white"
            >
              <ArrowPathIcon
                className={`h-[18px] w-[18px] ${refreshing ? "animate-spin" : ""}`}
              />
            </button>
          </motion.div>
        </div>

        <motion.div
          initial={reduce ? false : { opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{
            delay: 0.15,
            type: "spring",
            stiffness: 200,
            damping: 22,
          }}
          className="shrink-0"
        >
          <Gauge
            approved={approved}
            pending={pending}
            rejected={rejected}
            label={isAdmin ? "waiting on you" : "waiting for review"}
          />
          <div className="mt-3 flex justify-center gap-4 text-[11.5px] font-medium text-gray-500 dark:text-gray-400">
            {[
              ["Approved", approved, "bg-emerald-500"],
              ["Waiting", pending, "bg-amber-500"],
              ["Declined", rejected, "bg-rose-500"],
            ].map(([l, n, c]) => (
              <span
                key={l as string}
                className="inline-flex items-center gap-1.5"
              >
                <span className={`h-2 w-2 rounded-full ${c}`} />
                {l}
                <b className="tabular-nums text-gray-800 dark:text-gray-200">
                  {n}
                </b>
              </span>
            ))}
          </div>
        </motion.div>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {isAdmin ? (
          <Tile
            icon={SunIcon}
            label="Off today"
            ink="rgb(var(--brand-600))"
            i={0}
          >
            {offToday.length ? (
              <div className="flex items-center gap-2.5">
                <span className="flex -space-x-2">
                  {offToday.slice(0, 4).map((l) => {
                    const w = employeeOf(l);
                    return (
                      <span key={l._id} title={w.name}>
                        <Avatar
                          src={w.profilePicture || undefined}
                          name={w.name || "?"}
                          size="sm"
                          className="h-8 w-8 ring-2 ring-[color:var(--deck-card)]"
                        />
                      </span>
                    );
                  })}
                </span>
                <span className="text-[13px] font-semibold text-gray-800 dark:text-gray-200">
                  {offToday.length}{" "}
                  {offToday.length === 1 ? "person" : "people"}
                </span>
              </div>
            ) : (
              <p className="text-[13px] font-semibold text-gray-800 dark:text-gray-200">
                Everyone is in
              </p>
            )}
          </Tile>
        ) : (
          <Tile
            icon={SunIcon}
            label="Next time off"
            ink="rgb(var(--brand-600))"
            i={0}
          >
            <p className="truncate text-[15px] font-bold text-gray-900 dark:text-white">
              {next
                ? rangeText(next.startDate, next.endDate)
                : "Nothing booked"}
            </p>
            {next && (
              <p className="mt-0.5 text-[12px] text-gray-500 dark:text-gray-400">
                {typeLabel(next.leaveType)}, in{" "}
                {Math.max(
                  0,
                  Math.round((dayStart(next.startDate) - today) / DAY),
                )}{" "}
                days
              </p>
            )}
          </Tile>
        )}
        <Tile
          icon={BoltIcon}
          label="Typical answer"
          ink="var(--tone-remote)"
          i={1}
        >
          <p className="font-display text-[24px] font-bold leading-none tracking-[-0.03em] text-gray-900 dark:text-white">
            {waitText}
          </p>
          <p className="mt-1 text-[12px] text-gray-500 dark:text-gray-400">
            from request to decision
          </p>
        </Tile>
        <Tile
          icon={CheckBadgeIcon}
          label="Approval rate"
          ink="rgb(var(--success-500))"
          i={2}
        >
          <p className="font-display text-[24px] font-bold leading-none tracking-[-0.03em] text-gray-900 dark:text-white">
            {decided ? (
              <CountUp value={`${Math.round((approved / decided) * 100)}%`} />
            ) : (
              "-"
            )}
          </p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--deck-well)]">
            <motion.div
              className="h-full rounded-full bg-emerald-500"
              initial={{ width: 0 }}
              animate={{
                width: decided ? `${(approved / decided) * 100}%` : 0,
              }}
              transition={{
                delay: 0.7,
                duration: 1.1,
                ease: [0.22, 1, 0.36, 1],
              }}
            />
          </div>
        </Tile>
        <Tile
          icon={CalendarDaysIcon}
          label="This month"
          ink="rgb(var(--warning-500))"
          i={3}
        >
          <p className="font-display text-[24px] font-bold leading-none tracking-[-0.03em] text-gray-900 dark:text-white">
            <CountUp value={monthDays} duration={1.4} />
            <span className="ml-1 text-[13px] font-medium tracking-normal text-gray-500 dark:text-gray-400">
              days
            </span>
          </p>
          <p className="mt-1 text-[12px] text-gray-500 dark:text-gray-400">
            requested or approved
          </p>
        </Tile>
      </div>
    </section>
  );
};

export default LeaveHero;
