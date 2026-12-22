import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ChatBubbleLeftRightIcon,
  CheckCircleIcon,
  ClockIcon,
  FireIcon,
  PlusIcon,
  SparklesIcon,
} from "@heroicons/react/24/outline";
import { useVoices, useVoiceStats } from "../../../hooks/useEmployeeVoice";
import SubmitVoiceModal from "../../voice/SubmitVoiceModal";
import { Card, CardHead, HeadLink } from "./primitives";
import { CountUp } from "./motionKit";

/**
 * Employee Voice at a glance.
 *
 * Admin: the four counts HR works from, as tiles. Employee: how many of their
 * own submissions are still open, and a way to raise a new one without
 * leaving the dashboard.
 */

interface Props {
  isAdmin: boolean;
  onOpen: () => void;
  /** Lay the admin tiles out four across instead of two by two. */
  wide?: boolean;
}

const VoiceCard: React.FC<Props> = ({ isAdmin, onOpen, wide = false }) => {
  const { t } = useTranslation("voice");
  const { data: stats } = useVoiceStats();
  const { data: mine = [] } = useVoices({});
  const [submitOpen, setSubmitOpen] = useState(false);

  const head = (
    <CardHead
      title={t("widget.title")}
      caption={
        isAdmin ? t("widget.teamSubmissions") : t("widget.yourSubmissions")
      }
      action={<HeadLink onClick={onOpen}>{t("widget.open")}</HeadLink>}
    />
  );

  if (isAdmin) {
    const tiles = [
      {
        key: "pending",
        label: t("stats.pending"),
        value: stats?.pending ?? 0,
        icon: ClockIcon,
        tile: "bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300",
      },
      {
        key: "resolved",
        label: t("stats.resolved"),
        value: stats?.resolved ?? 0,
        icon: CheckCircleIcon,
        tile: "bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300",
      },
      {
        key: "new",
        label: t("stats.newToday"),
        value: stats?.newToday ?? 0,
        icon: SparklesIcon,
        tile: "bg-brand-100 text-brand-700 dark:bg-brand-400/15 dark:text-brand-200",
      },
      {
        key: "high",
        label: t("stats.highPriority"),
        value: stats?.highPriority ?? 0,
        icon: FireIcon,
        tile: "bg-rose-100 text-rose-700 dark:bg-rose-400/15 dark:text-rose-300",
      },
    ];
    return (
      <Card className="flex flex-col">
        {head}
        <ul
          className={`mt-5 grid flex-1 auto-rows-fr gap-3 ${wide ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-2"}`}
        >
          {tiles.map((x) => {
            const Icon = x.icon;
            return (
              <li
                key={x.key}
                className="flex flex-col justify-between rounded-2xl bg-[var(--deck-well)] p-4"
              >
                <span
                  className={`grid h-8 w-8 place-items-center rounded-lg ${x.tile}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="mt-4 block">
                  <span className="deck-figure block text-[28px] text-gray-900 dark:text-white">
                    <CountUp value={x.value} />
                  </span>
                  <span className="mt-1 block truncate text-[12px] text-gray-500 dark:text-gray-400">
                    {x.label}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </Card>
    );
  }

  const open = mine.filter(
    (v) => v.status !== "resolved" && v.status !== "closed",
  ).length;

  return (
    <>
      <Card className="flex flex-col">
        {head}
        <div className="mt-5 flex flex-1 flex-col justify-center gap-4 rounded-2xl bg-[var(--deck-well)] p-4">
          <div className="flex items-center gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-600 text-white shadow-[0_10px_20px_-10px_rgb(var(--brand-600))]">
              <ChatBubbleLeftRightIcon className="h-6 w-6" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="deck-figure text-[26px] text-gray-900 dark:text-white">
                <CountUp value={open} />
              </p>
              <p className="mt-1 text-[12.5px] text-gray-500 dark:text-gray-400">
                open {open === 1 ? "submission" : "submissions"}
                {mine.length > 0 ? ` of ${mine.length}` : ""}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSubmitOpen(true)}
            className="deck-focus inline-flex h-10 items-center gap-1.5 self-start rounded-full bg-brand-600 px-4 text-[13px] font-semibold text-white shadow-[0_10px_20px_-12px_rgb(var(--brand-600))] transition-transform hover:-translate-y-0.5 sm:h-9"
          >
            <PlusIcon className="h-3.5 w-3.5" />
            {t("widget.share")}
          </button>
        </div>
      </Card>
      <SubmitVoiceModal
        open={submitOpen}
        onClose={() => setSubmitOpen(false)}
      />
    </>
  );
};

export default VoiceCard;
