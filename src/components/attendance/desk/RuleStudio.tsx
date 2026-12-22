import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CheckIcon } from "@heroicons/react/24/outline";
import { Card, CardHead } from "../../dashboard/deck/primitives";
import { DECK_EASE } from "../../dashboard/deck/motionKit";
import TimePicker from "../../ui/TimePicker";
import type { LateTimeForm } from "../DeviceSettingsPanel";
import { clockLabel, minutesOf } from "./deskParts";

/**
 * The arrival rule, set on a scale. The three ways of deciding late are
 * cards; the chosen one's time is a marker sliding along an 8 to 10:30 scale,
 * with the late side shaded, so a change is seen before it is saved.
 */

interface Props {
  settings: LateTimeForm;
  onChange: (next: LateTimeForm) => void;
  onSave: () => void;
  canEdit: boolean;
}

const POLICIES = [
  {
    key: "flexible",
    label: "Flexible arrival",
    caption: "A grace period after the day starts",
    field: "flexibleCutoff",
    fallback: "09:15",
  },
  {
    key: "strict",
    label: "Strict deadline",
    caption: "One time, applied to everybody",
    field: "strictCutoff",
    fallback: "09:30",
  },
  {
    key: "custom",
    label: "Another time",
    caption: "A cutoff of your own",
    field: "cutoffTime",
    fallback: "09:00",
  },
] as const;

const LO = 8 * 60;
const HI = 10 * 60 + 30;

const RuleStudio: React.FC<Props> = ({
  settings,
  onChange,
  onSave,
  canEdit,
}) => {
  const reduce = useReducedMotion();
  const [saved, setSaved] = React.useState(false);
  const policy = settings.policy || "flexible";
  const active = POLICIES.find((p) => p.key === policy)!;
  const activeTime =
    ((settings as any)[active.field] as string) || active.fallback;
  const inForce = settings.effectiveCutoffTime || settings.cutoffTime;
  const m = minutesOf(activeTime) ?? 9 * 60;
  const pct = Math.min(100, Math.max(0, ((m - LO) / (HI - LO)) * 100));
  const ticks: number[] = [];
  for (let t = LO; t <= HI; t += 30) ticks.push(t);
  const dirty = minutesOf(inForce) !== m;

  const update = (patch: Partial<LateTimeForm>) =>
    onChange({ ...settings, ...patch });

  return (
    <Card className="!h-auto" label="Arrival rule">
      <CardHead
        title="When does late begin?"
        caption="Changing this re-judges every record on this page"
        action={
          <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[var(--deck-well)] px-3 text-[12px] font-semibold text-gray-600 dark:text-gray-300">
            In force
            <b className="tabular-nums text-gray-900 dark:text-white">
              {clockLabel(minutesOf(inForce) ?? 540)}
            </b>
          </span>
        }
      />

      {/* the scale */}
      <div className="relative mt-8 h-20 rounded-[22px] bg-[var(--deck-well)] px-6">
        <div className="relative h-full">
          <motion.div
            className="absolute inset-y-3 right-0 rounded-r-xl"
            style={{
              background:
                "repeating-linear-gradient(135deg, rgb(var(--warning-400) / 0.22) 0 7px, transparent 7px 14px)",
            }}
            animate={{ left: `${pct}%` }}
            transition={{ type: "spring", stiffness: 200, damping: 26 }}
          />
          <motion.div
            className="absolute inset-y-3 left-0 rounded-l-xl"
            style={{ background: "rgb(var(--brand-400) / 0.16)" }}
            animate={{ width: `${pct}%` }}
            transition={{ type: "spring", stiffness: 200, damping: 26 }}
          />
          {ticks.map((t) => {
            const x = ((t - LO) / (HI - LO)) * 100;
            return (
              <span
                key={t}
                className="absolute bottom-0 -translate-x-1/2 text-[10.5px] font-semibold tabular-nums text-gray-400"
                style={{ left: `${x}%` }}
              >
                <span className="mx-auto mb-1 block h-2 w-px bg-gray-300 dark:bg-gray-600" />
                {clockLabel(t).replace(" AM", "")}
              </span>
            );
          })}
          <motion.div
            className="absolute -top-5 bottom-4 z-10 flex flex-col items-center"
            animate={{ left: `${pct}%` }}
            transition={{ type: "spring", stiffness: 260, damping: 24 }}
            style={{ x: "-50%" }}
          >
            <span className="whitespace-nowrap rounded-full bg-gray-900 px-2.5 py-1 font-display text-[12px] font-extrabold tabular-nums text-white shadow-lg dark:bg-white dark:text-gray-900">
              {clockLabel(m)}
            </span>
            <span className="w-0.5 flex-1 bg-gray-900 dark:bg-white" />
            <span className="h-3 w-3 rounded-full border-2 border-gray-900 bg-white dark:border-white dark:bg-gray-900" />
          </motion.div>
          <span className="absolute left-2 top-4 text-[11px] font-bold text-brand-700 dark:text-brand-300">
            On time
          </span>
          <span className="absolute right-2 top-4 text-[11px] font-bold text-amber-700 dark:text-amber-300">
            Late
          </span>
        </div>
      </div>

      <div className="mt-5 grid gap-3 lg:grid-cols-3">
        {POLICIES.map((p, i) => {
          const on = policy === p.key;
          return (
            <motion.div
              key={p.key}
              initial={reduce ? false : { opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.07, ease: DECK_EASE }}
              className={`relative rounded-[22px] p-4 transition-shadow ${
                on
                  ? "bg-brand-50/70 dark:bg-brand-400/10"
                  : "bg-[var(--deck-well)] hover:shadow-[var(--deck-shadow)]"
              }`}
              style={
                on
                  ? { boxShadow: "inset 0 0 0 2px rgb(var(--brand-500))" }
                  : undefined
              }
            >
              <button
                type="button"
                disabled={!canEdit}
                onClick={() =>
                  update({ policy: p.key, useCustomCutoff: p.key === "custom" })
                }
                className="deck-focus flex w-full items-start gap-3 text-left disabled:cursor-not-allowed"
                aria-pressed={on}
              >
                <span
                  className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 transition-colors ${
                    on
                      ? "border-brand-600 bg-brand-600 text-white"
                      : "border-gray-300 dark:border-gray-600"
                  }`}
                >
                  {on && <CheckIcon className="h-3 w-3" strokeWidth={3} />}
                </span>
                <span className="min-w-0">
                  <span className="block text-[13.5px] font-bold text-gray-900 dark:text-white">
                    {p.label}
                  </span>
                  <span className="block text-[11.5px] text-gray-500 dark:text-gray-400">
                    {p.caption}
                  </span>
                </span>
              </button>
              <div className="mt-3 pl-8">
                <TimePicker
                  size="sm"
                  value={((settings as any)[p.field] as string) || p.fallback}
                  disabled={!canEdit || !on}
                  onChange={(next) => update({ [p.field]: next } as any)}
                  aria-label={`${p.label} time`}
                  className="w-full max-w-[150px]"
                />
              </div>
            </motion.div>
          );
        })}
      </div>

      {canEdit && (
        <div className="mt-5 flex items-center justify-end gap-3">
          <AnimatePresence>
            {dirty && !saved && (
              <motion.span
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0 }}
                className="text-[12.5px] font-medium text-amber-700 dark:text-amber-300"
              >
                Not saved yet
              </motion.span>
            )}
          </AnimatePresence>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              onSave();
              setSaved(true);
              window.setTimeout(() => setSaved(false), 1800);
            }}
            className="deck-focus inline-flex h-10 items-center gap-2 rounded-full bg-brand-600 px-5 text-[13px] font-semibold text-white shadow-[0_10px_24px_-10px_rgb(var(--brand-600)/0.8)] transition-colors hover:bg-brand-700"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={saved ? "s" : "n"}
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -10, opacity: 0 }}
                className="inline-flex items-center gap-1.5"
              >
                {saved && <CheckIcon className="h-4 w-4" />}
                {saved ? "Saved" : "Save rule"}
              </motion.span>
            </AnimatePresence>
          </motion.button>
        </div>
      )}
    </Card>
  );
};

export default RuleStudio;
