import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  MegaphoneIcon,
  ClockIcon,
  CheckCircleIcon,
  SparklesIcon,
  FireIcon,
  ArrowRightIcon,
  PlusIcon,
} from "@heroicons/react/24/outline";
import { useAuth } from "../../context/AuthContext";
import { useVoices, useVoiceStats } from "../../hooks/useEmployeeVoice";
import AnimatedNumber from "../AnimatedNumber";
import SubmitVoiceModal from "./SubmitVoiceModal";
import { STATUS_META } from "../../lib/voiceMeta";

// A glass pane, like every other block on the dashboard.
const cardShell = "glass group p-5 sm:p-6";

const MiniStat: React.FC<{
  label: string;
  value: number;
  icon: React.ReactNode;
  tile: string;
}> = ({ label, value, icon, tile }) => (
  <div className="flex items-center gap-2.5 py-1">
    <span
      className={`flex h-8 w-8 items-center justify-center rounded-lg ${tile}`}
    >
      {icon}
    </span>
    <div className="min-w-0">
      <p className="text-lg font-bold leading-none tabular-nums text-gray-900 dark:text-white">
        <AnimatedNumber value={value} />
      </p>
      <p className="mt-1 truncate text-[10px] font-medium uppercase tracking-wider text-gray-400">
        {label}
      </p>
    </div>
  </div>
);

const EmployeeVoiceWidget: React.FC = () => {
  const { t } = useTranslation("voice");
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === "admin";
  const { data: stats } = useVoiceStats();
  const { data: myVoices = [] } = useVoices({});
  const [submitOpen, setSubmitOpen] = useState(false);

  const header = (
    <div className="flex items-center justify-between pb-4">
      <div className="flex items-center gap-3">
        <span className="glass-icon transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-rotate-6">
          <MegaphoneIcon />
        </span>
        <div>
          <h3 className="font-display text-[15px] font-bold tracking-[-0.015em] text-gray-900 dark:text-gray-100">
            {t("widget.title")}
          </h3>
          <p className="text-[12px] text-gray-500 dark:text-gray-400">
            {isAdmin
              ? t("widget.teamSubmissions")
              : t("widget.yourSubmissions")}
          </p>
        </div>
      </div>
      <button
        onClick={() => navigate("/employee-voice")}
        className="inline-flex items-center gap-1 text-[13px] font-semibold text-brand-700 transition-colors hover:text-brand-900 dark:text-brand-300 dark:hover:text-white"
      >
        {t("widget.open")} <ArrowRightIcon className="h-3.5 w-3.5" />
      </button>
    </div>
  );

  if (isAdmin) {
    return (
      <motion.div className={cardShell}>
        {header}
        <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4 sm:divide-x sm:divide-[var(--border-subtle)] sm:[&>*:not(:first-child)]:pl-6">
          <MiniStat
            label={t("stats.pending")}
            value={stats?.pending ?? 0}
            icon={<ClockIcon className="h-4 w-4" />}
            tile="bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400"
          />
          <MiniStat
            label={t("stats.resolved")}
            value={stats?.resolved ?? 0}
            icon={<CheckCircleIcon className="h-4 w-4" />}
            tile="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"
          />
          <MiniStat
            label={t("stats.newToday")}
            value={stats?.newToday ?? 0}
            icon={<SparklesIcon className="h-4 w-4" />}
            tile="bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400"
          />
          <MiniStat
            label={t("stats.highPriority")}
            value={stats?.highPriority ?? 0}
            icon={<FireIcon className="h-4 w-4" />}
            tile="bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400"
          />
        </div>
      </motion.div>
    );
  }

  // Employee view - quick submit CTA + own open submissions count.
  const openCount = myVoices.filter(
    (v) => v.status !== "resolved" && v.status !== "closed",
  ).length;

  return (
    <>
      <motion.div className={cardShell}>
        {header}
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-2xl font-bold tabular-nums text-gray-900 dark:text-white">
              <AnimatedNumber value={openCount} />
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              open submission{openCount === 1 ? "" : "s"}
              {myVoices.length > 0 && (
                <>
                  {" "}
                  ·{" "}
                  <span
                    className={
                      STATUS_META.resolved.badge +
                      " rounded-full px-1.5 py-0.5 text-[10px]"
                    }
                  >
                    {myVoices.length} total
                  </span>
                </>
              )}
            </p>
          </div>
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={() => setSubmitOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm shadow-blue-600/25 transition-colors hover:bg-blue-700"
          >
            <PlusIcon className="h-4 w-4" />
            {t("widget.share")}
          </motion.button>
        </div>
      </motion.div>
      <SubmitVoiceModal
        open={submitOpen}
        onClose={() => setSubmitOpen(false)}
      />
    </>
  );
};

export default EmployeeVoiceWidget;
