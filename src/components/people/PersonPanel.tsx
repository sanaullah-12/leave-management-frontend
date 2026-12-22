import React from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowTopRightOnSquareIcon,
  DocumentChartBarIcon,
  EnvelopeIcon,
  ExclamationTriangleIcon,
  NoSymbolIcon,
  PhoneIcon,
  PowerIcon,
  TrashIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { Face, TONES } from "../dashboard/deck/primitives";
import { DECK_EASE } from "../dashboard/deck/motionKit";
import {
  ACCOUNT,
  accountOf,
  deptOf,
  longDate,
  tenureOf,
  todayOf,
  type Person,
  type TodayRow,
} from "./peopleParts";

/**
 * Everything about one person and everything that can be done to them, in a
 * sheet over the directory: from the right on a wide screen, from the bottom
 * on a phone. Deleting is confirmed inside the sheet, so the decision is made
 * looking at the person it removes.
 */

interface Props {
  person: Person | null;
  today: Map<string, TodayRow>;
  busy: boolean;
  deleting: boolean;
  deleteError: string;
  onClose: () => void;
  onProfile: (p: Person) => void;
  onReport: (p: Person) => void;
  onToggle: (p: Person) => void;
  onDelete: (p: Person) => void;
  onDeleteReset: () => void;
}

const QUOTA_KEYS = ["annual", "casual", "sick"] as const;

const Detail: React.FC<{ label: string; children: React.ReactNode }> = ({
  label,
  children,
}) => (
  <div className="min-w-0 rounded-2xl bg-[var(--deck-well)] px-4 py-3">
    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-400 dark:text-gray-500">
      {label}
    </p>
    <div className="mt-1 truncate text-[13.5px] font-semibold text-gray-900 dark:text-gray-100">
      {children}
    </div>
  </div>
);

const PersonPanel: React.FC<Props> = ({
  person,
  today,
  busy,
  deleting,
  deleteError,
  onClose,
  onProfile,
  onReport,
  onToggle,
  onDelete,
  onDeleteReset,
}) => {
  const reduce = useReducedMotion();
  const [confirming, setConfirming] = React.useState(false);
  const [phone, setPhone] = React.useState(
    typeof window !== "undefined" && window.innerWidth < 768,
  );

  React.useEffect(() => {
    const onResize = () => setPhone(window.innerWidth < 768);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  React.useEffect(() => {
    setConfirming(false);
  }, [person?._id]);

  React.useEffect(() => {
    if (!person) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [person, onClose]);

  const sheet = phone
    ? { initial: { y: "100%" }, animate: { y: 0 }, exit: { y: "100%" } }
    : { initial: { x: "100%" }, animate: { x: 0 }, exit: { x: "100%" } };

  // Portalled to the body: the page sits inside a transformed container,
  // which would otherwise pin the sheet and its scrim to the page, not the
  // window.
  return createPortal(
    <AnimatePresence>
      {person && (
        <>
          <motion.div
            key="scrim"
            className="fixed inset-0 z-[90] bg-[var(--overlay-scrim)]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            key="sheet"
            role="dialog"
            aria-modal="true"
            aria-label={person.name}
            {...(reduce ? {} : sheet)}
            transition={{ duration: 0.42, ease: DECK_EASE }}
            className={`fixed z-[95] flex flex-col bg-[var(--deck-card)] shadow-[0_30px_80px_-30px_rgba(15,23,42,0.6)] ${
              phone
                ? "inset-x-0 bottom-0 max-h-[90dvh] rounded-t-[28px]"
                : "bottom-3 right-3 top-3 w-[440px] rounded-[28px]"
            }`}
          >
            <PanelBody
              person={person}
              today={today}
              busy={busy}
              deleting={deleting}
              deleteError={deleteError}
              confirming={confirming}
              setConfirming={(v) => {
                setConfirming(v);
                if (!v) onDeleteReset();
              }}
              onClose={onClose}
              onProfile={onProfile}
              onReport={onReport}
              onToggle={onToggle}
              onDelete={onDelete}
            />
          </motion.aside>
        </>
      )}
    </AnimatePresence>,
    document.body,
  );
};

const PanelBody: React.FC<{
  person: Person;
  today: Map<string, TodayRow>;
  busy: boolean;
  deleting: boolean;
  deleteError: string;
  confirming: boolean;
  setConfirming: (v: boolean) => void;
  onClose: () => void;
  onProfile: (p: Person) => void;
  onReport: (p: Person) => void;
  onToggle: (p: Person) => void;
  onDelete: (p: Person) => void;
}> = ({
  person,
  today,
  busy,
  deleting,
  deleteError,
  confirming,
  setConfirming,
  onClose,
  onProfile,
  onReport,
  onToggle,
  onDelete,
}) => {
  const confirmRef = React.useRef<HTMLDivElement>(null);
  const acc = accountOf(person);
  const now = todayOf(person, today);
  const isEmployee = person.role !== "admin";
  const joined = person.joinDate || person.createdAt;

  return (
    <>
      <div className="flex items-start gap-4 px-6 pb-5 pt-6">
        <Face name={person.name} src={person.profilePicture} size={64} />
        <div className="min-w-0 flex-1 pt-1">
          <h2 className="truncate font-display text-[21px] font-bold tracking-[-0.03em] text-gray-900 dark:text-white">
            {person.name}
          </h2>
          <p className="mt-0.5 truncate text-[13.5px] text-gray-500 dark:text-gray-400">
            {[person.position, deptOf(person)].filter(Boolean).join(" / ")}
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-[11.5px] font-semibold ${ACCOUNT[acc].pill}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${ACCOUNT[acc].dot}`} />
              {ACCOUNT[acc].label}
            </span>
            {now && (
              <span
                className={`inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-[11.5px] font-semibold ${TONES[now.tone].pill}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${TONES[now.tone].dot}`} />
                {now.label}
                {now.detail ? ` at ${now.detail}` : ""}
              </span>
            )}
            {!isEmployee && (
              <span className="inline-flex h-6 items-center rounded-full bg-gray-900 px-2.5 text-[11.5px] font-semibold text-white dark:bg-white dark:text-gray-900">
                Admin
              </span>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="deck-focus -mr-2 -mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full text-gray-500 transition-colors hover:bg-gray-500/10 hover:text-gray-900 dark:hover:text-white"
        >
          <XMarkIcon className="h-5 w-5" />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-6">
        {/* Contact */}
        <div className="flex flex-col gap-2">
          <a
            href={`mailto:${person.email}`}
            className="deck-focus flex items-center gap-3 rounded-2xl bg-[var(--deck-well)] px-4 py-3 text-[13.5px] font-medium text-gray-800 transition-colors hover:bg-gray-500/10 dark:text-gray-100"
          >
            <EnvelopeIcon className="h-[18px] w-[18px] shrink-0 text-brand-600 dark:text-brand-300" />
            <span className="truncate">{person.email}</span>
          </a>
          {person.phone && (
            <a
              href={`tel:${person.phone}`}
              className="deck-focus flex items-center gap-3 rounded-2xl bg-[var(--deck-well)] px-4 py-3 text-[13.5px] font-medium text-gray-800 transition-colors hover:bg-gray-500/10 dark:text-gray-100"
            >
              <PhoneIcon className="h-[18px] w-[18px] shrink-0 text-brand-600 dark:text-brand-300" />
              <span className="truncate">{person.phone}</span>
            </a>
          )}
        </div>

        {/* Record */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Detail label="Employee ID">{person.employeeId || "Not set"}</Detail>
          <Detail label="Department">{deptOf(person)}</Detail>
          <Detail label="Joined">{longDate(joined) || "Not set"}</Detail>
          <Detail label="With the team">{tenureOf(joined) || "Not set"}</Detail>
        </div>

        {/* Allowance */}
        {isEmployee && person.leaveQuota && (
          <div className="mt-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gray-500 dark:text-gray-400">
              Yearly leave allowance
            </p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {QUOTA_KEYS.map((k) => (
                <div
                  key={k}
                  className="rounded-2xl bg-[var(--deck-well)] px-3 py-2.5 text-center"
                >
                  <p className="font-display text-[22px] font-bold leading-tight tabular-nums text-gray-900 dark:text-white">
                    {person.leaveQuota?.[k] ?? 0}
                  </p>
                  <p className="text-[11.5px] font-medium capitalize text-gray-500 dark:text-gray-400">
                    {k} days
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Report */}
        <button
          type="button"
          onClick={() => onReport(person)}
          className="deck-focus mt-6 flex w-full items-center gap-3 rounded-2xl bg-[var(--deck-well)] px-4 py-3.5 text-left transition-colors hover:bg-gray-500/10"
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-brand-600 shadow-sm dark:bg-white/10 dark:text-brand-200">
            <DocumentChartBarIcon className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[13.5px] font-semibold text-gray-900 dark:text-gray-100">
              Attendance and leave report
            </span>
            <span className="block text-[12.5px] text-gray-500 dark:text-gray-400">
              Arrivals, hours and leave, ready to export
            </span>
          </span>
          <ArrowTopRightOnSquareIcon className="h-4 w-4 shrink-0 text-gray-400" />
        </button>

        {/* Delete confirmation */}
        <AnimatePresence initial={false}>
          {confirming && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              onAnimationComplete={() =>
                confirmRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" })
              }
              className="overflow-hidden"
            >
              <div ref={confirmRef} className="mt-6 rounded-2xl bg-rose-50 px-4 py-4 dark:bg-rose-500/10">
                <p className="flex items-center gap-2 text-[14px] font-semibold text-rose-700 dark:text-rose-300">
                  <ExclamationTriangleIcon className="h-5 w-5" />
                  Delete {person.name}?
                </p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-rose-700/85 dark:text-rose-200/80">
                  Their account and all their leave requests are removed for
                  good. This cannot be undone. To stop access but keep the
                  record, deactivate them instead.
                </p>
                {deleteError && (
                  <p className="mt-2 text-[12.5px] font-semibold text-rose-700 dark:text-rose-300">
                    {deleteError}
                  </p>
                )}
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirming(false)}
                    disabled={deleting}
                    className="deck-focus h-10 flex-1 rounded-full bg-white text-[13px] font-semibold text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-60 dark:bg-white/10 dark:text-gray-100"
                  >
                    Keep
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(person)}
                    disabled={deleting}
                    className="deck-focus h-10 flex-[1.4] rounded-full bg-rose-600 text-[13px] font-semibold text-white transition-colors hover:bg-rose-700 disabled:opacity-60"
                  >
                    {deleting ? "Deleting..." : "Delete for good"}
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Actions */}
      <div
        className="flex flex-wrap gap-2 px-6 pt-4"
        style={{ paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom, 0px))" }}
      >
        <button
          type="button"
          onClick={() => onProfile(person)}
          className="deck-focus inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-brand-600 px-4 text-[13.5px] font-semibold text-white shadow-[0_14px_28px_-14px_rgb(var(--brand-600))] transition-colors hover:bg-brand-700"
        >
          <ArrowTopRightOnSquareIcon className="h-[18px] w-[18px]" />
          Full profile
        </button>
        {isEmployee && acc !== "invited" && (
          <button
            type="button"
            onClick={() => onToggle(person)}
            disabled={busy}
            className={`deck-focus inline-flex h-11 items-center justify-center gap-2 rounded-full px-4 text-[13.5px] font-semibold transition-colors disabled:opacity-60 ${
              acc === "active"
                ? "bg-[var(--deck-well)] text-gray-800 hover:bg-gray-500/10 dark:text-gray-100"
                : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-400/15 dark:text-emerald-300"
            }`}
          >
            {acc === "active" ? (
              <NoSymbolIcon className="h-[18px] w-[18px]" />
            ) : (
              <PowerIcon className="h-[18px] w-[18px]" />
            )}
            {busy ? "Saving..." : acc === "active" ? "Deactivate" : "Activate"}
          </button>
        )}
        {isEmployee && (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            aria-label={`Delete ${person.name}`}
            className="deck-focus grid h-11 w-11 place-items-center rounded-full bg-[var(--deck-well)] text-gray-500 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
          >
            <TrashIcon className="h-[18px] w-[18px]" />
          </button>
        )}
      </div>
    </>
  );
};

export default PersonPanel;
