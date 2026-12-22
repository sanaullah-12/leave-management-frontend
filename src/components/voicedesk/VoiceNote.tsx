import React from "react";
import {
  ChatBubbleLeftRightIcon,
  EyeSlashIcon,
  FlagIcon,
} from "@heroicons/react/24/outline";
import type { EmployeeVoice } from "../../types/employeeVoice";
import {
  CATEGORY_META,
  departmentName,
  employeeDisplayName,
} from "../../lib/voiceMeta";
import { Face } from "../dashboard/deck/primitives";
import { ago, stageOf } from "./voiceParts";

/**
 * One voice as a speech bubble: what was said sits in the bubble, who said
 * it and where the conversation stands sit under its tail. The bubble holds
 * only the topic, the title and two lines of the message, so every card
 * reads the same and they line up in rows.
 */
const VoiceNote: React.FC<{
  voice: EmployeeVoice;
  isAdmin: boolean;
  onOpen: () => void;
}> = ({ voice, isAdmin, onOpen }) => {
  const cat = CATEGORY_META[voice.category];
  const stage = stageOf(voice.status);
  const pressing = voice.priority === "urgent" || voice.priority === "high";
  const lastReply = voice.replies?.[voice.replies.length - 1];
  const anonymous = voice.employee?.anonymous || (voice.isAnonymous && isAdmin);
  const name = employeeDisplayName(voice.employee);
  const dept = departmentName(voice.employee?.department) || voice.department;

  return (
    <button
      type="button"
      onClick={onOpen}
      className="deck-card deck-focus group flex h-full w-full flex-col !p-3 text-left"
    >
      <div className="relative flex-1 rounded-[20px] bg-[var(--deck-well)] px-4 pb-4 pt-3.5">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-[11.5px] font-semibold ${cat.badge}`}
          >
            <cat.icon className="h-3.5 w-3.5" />
            {cat.label}
          </span>
          {pressing && (
            <span
              className={`inline-flex items-center gap-1 text-[11.5px] font-semibold ${
                voice.priority === "urgent"
                  ? "text-[rgb(var(--danger-600))] dark:text-[rgb(var(--danger-400))]"
                  : "text-[color:var(--vd-warn-ink)]"
              }`}
            >
              <FlagIcon className="h-3.5 w-3.5" />
              {voice.priority === "urgent" ? "Urgent" : "High"}
            </span>
          )}
        </div>
        <h3 className="mt-3 line-clamp-2 text-[15px] font-semibold leading-snug text-gray-900 dark:text-white">
          {voice.title}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-gray-500 dark:text-gray-400">
          {voice.description}
        </p>
        {/* The bubble's tail, pointing at the speaker below. A clipped
            triangle under the bubble, so it never overlaps its see-through
            fill. */}
        <span
          aria-hidden
          className="absolute -bottom-[9px] left-7 h-[10px] w-[18px] bg-[var(--deck-well)] [clip-path:polygon(0_0,100%_0,30%_100%)]"
        />
      </div>

      <div className="flex items-center gap-3 px-2 pb-1 pt-4">
        {isAdmin ? (
          anonymous ? (
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gray-900 text-white dark:bg-white/15">
              <EyeSlashIcon className="h-4 w-4" />
            </span>
          ) : (
            <Face name={name} src={voice.employee?.profilePicture} size={36} />
          )
        ) : (
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700 dark:bg-brand-400/15 dark:text-brand-200">
            <ChatBubbleLeftRightIcon className="h-4 w-4" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold text-gray-900 dark:text-white">
            {isAdmin
              ? anonymous
                ? "Anonymous"
                : name
              : lastReply
                ? lastReply.authorRole === "admin"
                  ? "HR replied"
                  : "You replied"
                : "No reply yet"}
          </p>
          <p className="truncate text-[12px] text-gray-500 dark:text-gray-400">
            {isAdmin && dept && !anonymous ? `${dept} - ` : ""}
            {!isAdmin && !lastReply
              ? `${voice.isAnonymous ? "Sent anonymously" : "Sent"} ${ago(voice.createdAt)}`
              : ago(
                  lastReply && !isAdmin ? lastReply.createdAt : voice.createdAt,
                )}
            {voice.replies?.length
              ? ` - ${voice.replies.length} ${voice.replies.length === 1 ? "reply" : "replies"}`
              : ""}
          </p>
        </div>
        <span
          className={`inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[11.5px] font-semibold ${stage.pill}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${stage.dot}`} />
          {isAdmin ? stage.short : stage.employeeShort}
        </span>
      </div>
    </button>
  );
};

export default VoiceNote;
