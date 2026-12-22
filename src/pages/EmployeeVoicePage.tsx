import React, { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useSearchParams } from "react-router-dom";
import {
  ChatBubbleOvalLeftEllipsisIcon,
  MagnifyingGlassIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { useAuth } from "../context/AuthContext";
import { useVoices } from "../hooks/useEmployeeVoice";
import SubmitVoiceModal from "../components/voice/SubmitVoiceModal";
import VoiceDetailDrawer from "../components/voice/VoiceDetailDrawer";
import VoiceHero from "../components/voicedesk/VoiceHero";
import VoiceNote from "../components/voicedesk/VoiceNote";
import { TopicMix, TopicStarter } from "../components/voicedesk/TopicPanel";
import {
  sortVoices,
  stageOf,
  type SortKey,
  type StageKey,
} from "../components/voicedesk/voiceParts";
import { EmptyNote, Shimmer } from "../components/dashboard/deck/primitives";
import { DECK_EASE } from "../components/dashboard/deck/motionKit";
import { CATEGORY_META } from "../lib/voiceMeta";
import type { VoiceCategory } from "../types/employeeVoice";
import "../styles/voice-desk.css";

/**
 * Employee Voice
 * --------------
 * Employees raise issues, ideas, requests and thanks; HR answers in a thread.
 * An employee sees their own voices, an admin sees everyone's. One fetch
 * backs the whole page: the stage track, the topic mix and the list all
 * filter the same rows on the client, so every count agrees with the list.
 */

const SORTS: { key: SortKey; label: string }[] = [
  { key: "newest", label: "Newest" },
  { key: "waiting", label: "Waiting longest" },
  { key: "priority", label: "Most urgent" },
];

const EmployeeVoicePage: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const reduce = useReducedMotion();
  const [params, setParams] = useSearchParams();

  const [stage, setStage] = useState<StageKey | "all">("all");
  const [topic, setTopic] = useState<VoiceCategory | null>(null);
  const [sort, setSort] = useState<SortKey>("newest");
  const [query, setQuery] = useState("");
  const [submitOpen, setSubmitOpen] = useState(false);
  const [startTopic, setStartTopic] = useState<VoiceCategory | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data: voices = [], isLoading } = useVoices();

  // A notification links here as ?voice=<id>: open that voice once.
  useEffect(() => {
    const id = params.get("voice");
    if (id) {
      setSelectedId(id);
      params.delete("voice");
      setParams(params, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = voices.filter(
      (v) =>
        (stage === "all" || stageOf(v.status).key === stage) &&
        (!topic || v.category === topic) &&
        (!q ||
          v.title.toLowerCase().includes(q) ||
          v.description.toLowerCase().includes(q) ||
          (isAdmin &&
            !v.employee?.anonymous &&
            v.employee?.name?.toLowerCase().includes(q))),
    );
    return sortVoices(list, sort);
  }, [voices, stage, topic, query, sort, isAdmin]);

  const share = (t: VoiceCategory | null = null) => {
    setStartTopic(t);
    setSubmitOpen(true);
  };

  const fade = (i: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 16 },
          animate: { opacity: 1, y: 0 },
          transition: {
            duration: 0.5,
            delay: 0.05 + i * 0.07,
            ease: DECK_EASE,
          },
        };

  const filtered = stage !== "all" || topic || query.trim();

  return (
    <div className="space-y-6 pb-16">
      <motion.div {...fade(0)}>
        {isLoading ? (
          <div className="deck-card !h-auto">
            <Shimmer className="h-4 w-32" />
            <Shimmer className="mt-4 h-8 w-2/3" />
            <Shimmer className="mt-8 h-16 w-full" />
          </div>
        ) : (
          <VoiceHero
            voices={voices}
            isAdmin={isAdmin}
            stage={stage}
            onStage={setStage}
            onShare={() => share()}
          />
        )}
      </motion.div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <motion.div {...fade(1)} className="min-w-0">
          {/* Search and order */}
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="relative flex-1">
              <span className="sr-only">Search voices</span>
              <MagnifyingGlassIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  isAdmin
                    ? "Search titles, messages or people"
                    : "Search your voices"
                }
                className="deck-focus h-10 w-full rounded-full border border-[var(--deck-line)] bg-[var(--deck-card)] pl-10 pr-4 text-[13.5px] text-gray-900 placeholder:text-gray-400 focus:outline-none dark:text-white"
              />
            </label>
            <div
              role="radiogroup"
              aria-label="Order"
              className="flex shrink-0 rounded-full border border-[var(--deck-line)] bg-[var(--deck-card)] p-1"
            >
              {SORTS.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  role="radio"
                  aria-checked={sort === s.key}
                  onClick={() => setSort(s.key)}
                  className={`deck-focus relative h-8 rounded-full px-3 text-[12.5px] font-semibold transition-colors ${
                    sort === s.key
                      ? "text-white dark:text-gray-900"
                      : "text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
                  }`}
                >
                  {sort === s.key && (
                    <motion.span
                      layoutId="vd-sort"
                      className="absolute inset-0 rounded-full bg-gray-900 dark:bg-white"
                      transition={
                        reduce
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 460, damping: 36 }
                      }
                    />
                  )}
                  <span className="relative">{s.label}</span>
                </button>
              ))}
            </div>
          </div>

          {filtered && (
            <div className="mb-4 flex flex-wrap items-center gap-2 text-[12.5px] text-gray-500 dark:text-gray-400">
              <span>
                Showing {visible.length} of {voices.length}
              </span>
              {topic && (
                <button
                  type="button"
                  onClick={() => setTopic(null)}
                  className="deck-focus inline-flex h-7 items-center gap-1 rounded-full bg-[var(--deck-well)] px-2.5 font-semibold text-gray-700 dark:text-gray-200"
                >
                  {CATEGORY_META[topic].label}
                  <XMarkIcon className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setStage("all");
                  setTopic(null);
                  setQuery("");
                }}
                className="deck-focus font-semibold text-brand-700 hover:underline dark:text-brand-300"
              >
                Clear filters
              </button>
            </div>
          )}

          {isLoading ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="deck-card !h-auto">
                  <Shimmer className="h-28 w-full" />
                  <Shimmer className="mt-4 h-8 w-1/2" />
                </div>
              ))}
            </div>
          ) : visible.length === 0 ? (
            <div className="deck-card !h-auto">
              <EmptyNote
                icon={ChatBubbleOvalLeftEllipsisIcon}
                title={
                  voices.length === 0
                    ? isAdmin
                      ? "No voices yet"
                      : "You have not raised anything yet"
                    : "Nothing matches"
                }
                text={
                  voices.length === 0
                    ? isAdmin
                      ? "What your team raises will appear here."
                      : "Share your first voice. It takes a minute."
                    : "Try another stage, topic or search."
                }
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 auto-rows-fr gap-4 md:grid-cols-2">
              {visible.map((v) => (
                <VoiceNote
                  key={v._id}
                  voice={v}
                  isAdmin={isAdmin}
                  onOpen={() => setSelectedId(v._id)}
                />
              ))}
            </div>
          )}
        </motion.div>

        <motion.aside {...fade(2)} className="xl:sticky xl:top-24">
          {isAdmin ? (
            <TopicMix voices={voices} topic={topic} onTopic={setTopic} />
          ) : (
            <TopicStarter onPick={(t) => share(t)} />
          )}
        </motion.aside>
      </div>

      <SubmitVoiceModal
        open={submitOpen}
        initialCategory={startTopic}
        onClose={() => setSubmitOpen(false)}
      />
      <VoiceDetailDrawer
        voiceId={selectedId}
        open={!!selectedId}
        onClose={() => setSelectedId(null)}
      />
    </div>
  );
};

export default EmployeeVoicePage;
