import React, { useEffect, useState } from "react";
import { addDays, format } from "date-fns";
import {
  BellAlertIcon,
  BookmarkIcon,
  GlobeAltIcon,
  LockClosedIcon,
  MegaphoneIcon,
} from "@heroicons/react/24/outline";
import Modal from "../ui/Modal";
import Button from "../ui/Button";
import DatePicker from "../ui/DatePicker";
import {
  BODY_MAX,
  CATEGORIES,
  EMPTY_DRAFT,
  TITLE_MAX,
  catMeta,
  type Announcement,
  type Draft,
} from "./meta";

/**
 * Write or edit a post. The form is on the left; the right shows the post as
 * the reader will see it. A new post notifies its audience the moment it goes
 * up; saving an edit does not notify anyone (the server's rule), so the
 * footer says which of the two is about to happen.
 */

const FIELD =
  "w-full rounded-2xl bg-[var(--deck-well)] px-4 py-3 text-[14px] text-gray-900 outline-none ring-1 ring-inset ring-transparent transition-shadow placeholder:text-gray-400 focus:bg-[var(--deck-card)] focus:ring-2 focus:ring-brand-500/60 dark:text-gray-100 dark:placeholder:text-gray-500";

const Label: React.FC<{
  children: React.ReactNode;
  aside?: React.ReactNode;
}> = ({ children, aside }) => (
  <div className="mb-2 flex items-baseline justify-between gap-3">
    <span className="text-[12.5px] font-semibold text-gray-700 dark:text-gray-200">
      {children}
    </span>
    {aside}
  </div>
);

const Counter: React.FC<{ n: number; max: number }> = ({ n, max }) => (
  <span
    className={`text-[11.5px] tabular-nums ${
      n > max * 0.9 ? "text-amber-600 dark:text-amber-400" : "text-gray-400"
    }`}
  >
    {n}/{max}
  </span>
);

type ExpiryPreset = "none" | "7" | "30" | "custom";
const isoIn = (days: number) => format(addDays(new Date(), days), "yyyy-MM-dd");

const presetOf = (value: string): ExpiryPreset => {
  if (!value) return "none";
  if (value === isoIn(7)) return "7";
  if (value === isoIn(30)) return "30";
  return "custom";
};

const Composer: React.FC<{
  open: boolean;
  editing: Announcement | null;
  saving: boolean;
  onClose: () => void;
  onSubmit: (draft: Draft) => void;
}> = ({ open, editing, saving, onClose, onSubmit }) => {
  const [d, setD] = useState<Draft>(EMPTY_DRAFT);
  const [preset, setPreset] = useState<ExpiryPreset>("none");

  useEffect(() => {
    if (!open) return;
    const next: Draft = editing
      ? {
          title: editing.title,
          body: editing.body,
          category: editing.category,
          audience: editing.audience,
          pinned: editing.pinned,
          expiresAt: editing.expiresAt ? editing.expiresAt.slice(0, 10) : "",
        }
      : EMPTY_DRAFT;
    setD(next);
    setPreset(presetOf(next.expiresAt));
  }, [open, editing]);

  const set = (patch: Partial<Draft>) => setD((p) => ({ ...p, ...patch }));
  const valid = d.title.trim().length > 0 && d.body.trim().length > 0;
  const meta = catMeta(d.category);
  const PreviewIcon = meta.icon;

  const choosePreset = (p: ExpiryPreset) => {
    setPreset(p);
    if (p === "none") set({ expiresAt: "" });
    if (p === "7") set({ expiresAt: isoIn(7) });
    if (p === "30") set({ expiresAt: isoIn(30) });
    if (p === "custom" && !d.expiresAt) set({ expiresAt: isoIn(14) });
  };

  const who = d.audience === "admins" ? "HR and admins" : "everyone";

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="2xl"
      title={editing ? "Edit announcement" : "New announcement"}
      description={
        editing
          ? "Changes show straight away. Editing does not send a new notification."
          : "Share news, events and policy changes with your team."
      }
      icon={<MegaphoneIcon className="h-5 w-5" />}
      iconClassName="bg-brand-50 text-brand-700 dark:bg-brand-400/15 dark:text-brand-200"
      footer={
        <div className="flex w-full flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-1.5 text-[12.5px] text-gray-500 dark:text-gray-400">
            <BellAlertIcon className="h-4 w-4 shrink-0" />
            {editing
              ? "No one is notified about edits."
              : `Posting notifies ${who} right away.`}
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" className="text-sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="primary"
              className="text-sm"
              disabled={!valid || saving}
              onClick={() => valid && onSubmit(d)}
            >
              {saving
                ? editing
                  ? "Saving..."
                  : "Posting..."
                : editing
                  ? "Save changes"
                  : "Post announcement"}
            </Button>
          </div>
        </div>
      }
    >
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* Form */}
        <div className="space-y-6">
          <div>
            <Label>Category</Label>
            <div
              role="radiogroup"
              aria-label="Category"
              className="grid grid-cols-2 gap-2 sm:grid-cols-3"
            >
              {CATEGORIES.map((c) => {
                const on = d.category === c.key;
                const Icon = c.icon;
                return (
                  <button
                    key={c.key}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => set({ category: c.key })}
                    className={`deck-focus flex items-center gap-2.5 rounded-2xl p-2.5 text-left ring-1 ring-inset transition-all ${
                      on
                        ? "bg-[var(--deck-card)] ring-2 ring-brand-500"
                        : "bg-[var(--deck-well)] ring-transparent hover:ring-[var(--deck-line)]"
                    }`}
                  >
                    <span
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-xl text-white"
                      style={{ background: c.solid }}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[13px] font-semibold text-gray-900 dark:text-white">
                        {c.label}
                      </span>
                      <span className="block truncate text-[11px] text-gray-500 dark:text-gray-400">
                        {c.hint}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <Label aside={<Counter n={d.title.length} max={TITLE_MAX} />}>
              Headline
            </Label>
            <input
              autoFocus
              value={d.title}
              maxLength={TITLE_MAX}
              onChange={(e) => set({ title: e.target.value })}
              placeholder="e.g. Office closed for the long weekend"
              className={`${FIELD} font-semibold`}
            />
          </div>

          <div>
            <Label aside={<Counter n={d.body.length} max={BODY_MAX} />}>
              Message
            </Label>
            <textarea
              value={d.body}
              maxLength={BODY_MAX}
              rows={7}
              onChange={(e) => set({ body: e.target.value })}
              placeholder="What's happening, when, and what people need to do."
              className={`${FIELD} resize-y leading-relaxed`}
            />
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <Label>Who sees it</Label>
              <div
                role="radiogroup"
                aria-label="Audience"
                className="grid grid-cols-2 gap-1 rounded-2xl bg-[var(--deck-well)] p-1"
              >
                {(
                  [
                    ["all", "Everyone", GlobeAltIcon],
                    ["admins", "HR only", LockClosedIcon],
                  ] as const
                ).map(([v, label, Icon]) => {
                  const on = d.audience === v;
                  return (
                    <button
                      key={v}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => set({ audience: v })}
                      className={`deck-focus inline-flex h-10 items-center justify-center gap-1.5 rounded-xl text-[13px] font-semibold transition-colors ${
                        on
                          ? "bg-[var(--deck-card)] text-gray-900 shadow-sm dark:text-white"
                          : "text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <Label>Keep it at the top</Label>
              <button
                type="button"
                role="switch"
                aria-checked={d.pinned}
                onClick={() => set({ pinned: !d.pinned })}
                className="deck-focus flex h-12 w-full items-center justify-between gap-3 rounded-2xl bg-[var(--deck-well)] px-4"
              >
                <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-gray-700 dark:text-gray-200">
                  <BookmarkIcon className="h-4 w-4" />
                  Pin this post
                </span>
                <span
                  className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${
                    d.pinned ? "bg-brand-600" : "bg-gray-300 dark:bg-white/15"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                      d.pinned ? "left-[18px]" : "left-0.5"
                    }`}
                  />
                </span>
              </button>
            </div>
          </div>

          <div>
            <Label>Take it down</Label>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["none", "Never"],
                  ["7", "In a week"],
                  ["30", "In a month"],
                  ["custom", "On a date"],
                ] as const
              ).map(([p, label]) => (
                <button
                  key={p}
                  type="button"
                  aria-pressed={preset === p}
                  onClick={() => choosePreset(p)}
                  className={`deck-focus h-9 rounded-full px-3.5 text-[13px] font-semibold ring-1 ring-inset transition-colors ${
                    preset === p
                      ? "bg-brand-600 text-white ring-brand-600"
                      : "text-gray-600 ring-[var(--deck-line)] hover:bg-[var(--deck-well)] dark:text-gray-300"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            {preset === "custom" && (
              <div className="mt-3 max-w-xs">
                <DatePicker
                  value={d.expiresAt}
                  min={isoIn(1)}
                  onChange={(v) => set({ expiresAt: v })}
                  placeholder="Pick a date"
                />
              </div>
            )}
            <p className="mt-2 text-[12px] text-gray-500 dark:text-gray-400">
              {d.expiresAt
                ? `Disappears from the board on ${format(new Date(d.expiresAt), "EEE d MMM yyyy")}.`
                : "Stays on the board until someone removes it."}
            </p>
          </div>
        </div>

        {/* Preview */}
        <aside aria-label="Preview" className="hidden lg:block">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-400">
            Preview
          </p>
          <div className="sticky top-0 overflow-hidden rounded-3xl border border-[var(--deck-line)] bg-[var(--deck-card)]">
            <div
              className="relative px-5 pb-5 pt-4"
              style={{ background: meta.wash }}
            >
              <PreviewIcon
                aria-hidden
                className="pointer-events-none absolute -right-4 -top-5 h-28 w-28 opacity-[0.08]"
                style={{ color: meta.solid }}
              />
              <div className="relative flex flex-wrap gap-1.5">
                <span
                  className="inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold text-white"
                  style={{ background: meta.solid }}
                >
                  <PreviewIcon className="h-3 w-3" />
                  {meta.label}
                </span>
                {d.pinned && (
                  <span className="inline-flex h-6 items-center gap-1 rounded-full bg-amber-100 px-2 text-[11px] font-semibold text-amber-800 dark:bg-amber-400/15 dark:text-amber-300">
                    <BookmarkIcon className="h-3 w-3" />
                    Pinned
                  </span>
                )}
                {d.audience === "admins" && (
                  <span className="inline-flex h-6 items-center gap-1 rounded-full bg-white/80 px-2 text-[11px] font-semibold text-gray-700 dark:bg-white/10 dark:text-gray-200">
                    <LockClosedIcon className="h-3 w-3" />
                    HR only
                  </span>
                )}
              </div>
              <p
                className={`relative mt-3 break-words font-display text-[18px] font-bold leading-snug ${
                  d.title ? "text-gray-900 dark:text-white" : "text-gray-400"
                }`}
              >
                {d.title || "Your headline"}
              </p>
            </div>
            <p
              className={`line-clamp-[10] whitespace-pre-wrap break-words px-5 py-4 text-[13px] leading-6 ${
                d.body ? "text-gray-600 dark:text-gray-300" : "text-gray-400"
              }`}
            >
              {d.body || "Your message shows here as people will read it."}
            </p>
          </div>
        </aside>
      </div>
    </Modal>
  );
};

export default Composer;
