import React from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../context/AuthContext";
import { leavesAPI } from "../services/api";
import type { LeaveRow } from "../components/leaves/leaveParts";
import ActivityHero from "../components/activity/ActivityHero";
import { Allowance, NextUp } from "../components/activity/ActivitySide";
import YearStrip from "../components/activity/YearStrip";
import ActivityFeed from "../components/activity/ActivityFeed";
import {
  isCore,
  upcomingOf,
  yearOf,
  type Bal,
} from "../components/activity/activityParts";

/**
 * My Leave Activity: one person's year of time off. The hero states the year
 * and the allowance, the strip shows where the days fell, and the journey
 * lists every request with the steps it went through. The side column holds
 * what comes next and what is left.
 *
 * Phone order is hero, up next, allowance, year, journey: what a person opens
 * the page to check comes before the history.
 */
const MyLeaveActivityPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const thisYear = new Date().getFullYear();
  const [year, setYear] = React.useState(thisYear);
  const [direction, setDirection] = React.useState(1);
  const [month, setMonth] = React.useState<number | null>(null);
  const [openId, setOpenId] = React.useState<string | null>(null);
  const feedRef = React.useRef<HTMLDivElement>(null);

  const { data: balanceRes } = useQuery({
    queryKey: ["leave-balance"],
    queryFn: () => leavesAPI.getLeaveBalance(),
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  // Same key as the employee record's activity list, so the two share a cache.
  const { data: leavesRes, isLoading } = useQuery({
    queryKey: ["employee-leave-requests", user?.id],
    queryFn: () => leavesAPI.getLeaves(1, 100, undefined, user?.id),
    enabled: !!user,
    staleTime: 2 * 60 * 1000,
  });

  if (!user) {
    return (
      <div className="py-16 text-center text-gray-600 dark:text-gray-300">
        Please log in to view your leave activity.
      </div>
    );
  }

  const balance: Record<string, Bal> | undefined = (balanceRes as any)?.data
    ?.balance;
  const all: LeaveRow[] = ((leavesRes as any)?.data?.leaves || []).filter(
    isCore,
  );
  const ofYear = all.filter((l) => yearOf(l) === year);
  const next = upcomingOf(all)[0];

  const department =
    typeof user.department === "object" && (user.department as any)?.name
      ? (user.department as any).name
      : (user.department as unknown as string);
  const subtitle = [department, user.position].filter(Boolean).join(" - ");

  const apply = () => navigate("/apply-leave");

  const stepYear = (n: number) => {
    setDirection(n);
    setYear((y) => Math.min(thisYear, y + n));
    setMonth(null);
    setOpenId(null);
  };

  /** Opens a request in the journey, moving to its year first. */
  const openLeave = (id: string) => {
    const l = all.find((x) => x._id === id);
    if (l && yearOf(l) !== year) {
      setDirection(yearOf(l) > year ? 1 : -1);
      setYear(yearOf(l));
    }
    setMonth(null);
    setOpenId(id);
    requestAnimationFrame(() =>
      feedRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  };

  return (
    <div className="space-y-6">
      <ActivityHero
        name={user.name}
        picture={user.profilePicture}
        subtitle={subtitle || "Your time off"}
        year={year}
        direction={direction}
        onYear={stepYear}
        canNext={year < thisYear}
        leaves={ofYear}
        balance={balance}
        onApply={apply}
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <aside className="space-y-6 xl:sticky xl:top-24 xl:order-2 xl:col-span-4 xl:self-start">
          <NextUp leave={next} onOpen={openLeave} onApply={apply} />
          <Allowance balance={balance} year={thisYear} />
        </aside>

        <div className="min-w-0 space-y-6 xl:order-1 xl:col-span-8">
          <YearStrip
            leaves={ofYear}
            year={year}
            month={month}
            onMonth={setMonth}
          />
          <div ref={feedRef} className="scroll-mt-24">
            <ActivityFeed
              leaves={ofYear}
              loading={isLoading}
              year={year}
              month={month}
              openId={openId}
              onOpen={setOpenId}
              onApply={apply}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default MyLeaveActivityPage;
