import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { EllipsisHorizontalIcon } from "@heroicons/react/24/outline";
import Dropdown, { type DropdownSection } from "../ui/Dropdown";
import { Face, TONES } from "../dashboard/deck/primitives";
import { DECK_EASE } from "../dashboard/deck/motionKit";
import {
  ACCOUNT,
  accountOf,
  tenureOf,
  todayOf,
  type Person,
  type TodayRow,
} from "./peopleParts";

/**
 * One person in the directory, as a card (grid view) or a row (list view).
 * Clicking it opens the person panel; the menu holds the same actions for
 * when the panel is not needed.
 */

interface Props {
  person: Person;
  today: Map<string, TodayRow>;
  selected: boolean;
  index: number;
  menu: DropdownSection[];
  onOpen: () => void;
}

const MENU_BUTTON =
  "deck-focus grid h-8 w-8 place-items-center rounded-full text-gray-400 transition-colors hover:bg-gray-500/10 hover:text-gray-700 dark:hover:text-gray-200";

const enter = (reduce: boolean | null, index: number) =>
  reduce
    ? {}
    : {
        initial: { opacity: 0, y: 12 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.4, delay: Math.min(index, 12) * 0.03, ease: DECK_EASE },
      };

const TodayLine: React.FC<{ person: Person; today: Map<string, TodayRow> }> = ({
  person,
  today,
}) => {
  const t = todayOf(person, today);
  if (!t) return null;
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 text-[12px] font-medium text-gray-500 dark:text-gray-400">
      <span className={`h-2 w-2 shrink-0 rounded-full ${TONES[t.tone].dot}`} />
      <span className="truncate">
        {t.label}
        {t.detail ? ` at ${t.detail}` : ""}
      </span>
    </span>
  );
};

export const PersonCard: React.FC<Props> = ({
  person,
  today,
  selected,
  index,
  menu,
  onOpen,
}) => {
  const reduce = useReducedMotion();
  const acc = accountOf(person);
  return (
    <motion.article
      {...enter(reduce, index)}
      className={`group relative flex flex-col rounded-[24px] p-5 transition-all duration-300 hover:-translate-y-0.5 ${
        selected
          ? "bg-brand-50 dark:bg-brand-400/10"
          : "bg-[var(--deck-well)] hover:bg-[var(--deck-card)] hover:shadow-[0_18px_36px_-24px_rgba(15,23,42,0.4)] dark:hover:shadow-[0_18px_36px_-20px_rgba(0,0,0,0.8)]"
      } ${acc === "inactive" ? "opacity-75" : ""}`}
    >
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Open ${person.name}`}
        className="deck-focus absolute inset-0 rounded-[24px]"
      />
      <div className="pointer-events-none relative flex items-start gap-3.5">
        <Face name={person.name} src={person.profilePicture} size={52} />
        <div className="min-w-0 flex-1 pt-0.5">
          <p className="truncate text-[15px] font-semibold tracking-[-0.01em] text-gray-900 dark:text-white">
            {person.name}
          </p>
          <p className="mt-0.5 truncate text-[13px] text-gray-500 dark:text-gray-400">
            {person.position || "No position set"}
          </p>
        </div>
        <div className="pointer-events-auto -mr-1.5 -mt-1">
          <Dropdown
            align="right"
            widthClass="w-56"
            bareButton
            buttonClassName={MENU_BUTTON}
            sections={menu}
          >
            <EllipsisHorizontalIcon className="h-5 w-5" aria-label="Actions" />
          </Dropdown>
        </div>
      </div>

      <div className="pointer-events-none relative mt-4 flex flex-wrap items-center gap-1.5">
        <span
          className={`inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-[11.5px] font-semibold ${ACCOUNT[acc].pill}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${ACCOUNT[acc].dot}`} />
          {ACCOUNT[acc].label}
        </span>
        {person.employeeId && (
          <span className="inline-flex h-6 items-center rounded-full bg-[var(--deck-card)] px-2.5 text-[11.5px] font-semibold tabular-nums text-gray-600 dark:text-gray-300">
            ID {person.employeeId}
          </span>
        )}
      </div>

      <div className="pointer-events-none relative mt-auto flex items-center justify-between gap-3 pt-4">
        <TodayLine person={person} today={today} />
        <span className="shrink-0 text-[12px] text-gray-400 dark:text-gray-500">
          {tenureOf(person.joinDate || person.createdAt)}
        </span>
      </div>
    </motion.article>
  );
};

export const PersonRow: React.FC<Props> = ({
  person,
  today,
  selected,
  index,
  menu,
  onOpen,
}) => {
  const reduce = useReducedMotion();
  const acc = accountOf(person);
  return (
    <motion.div
      {...enter(reduce, index)}
      className={`group relative grid grid-cols-[minmax(0,2.2fr)_minmax(0,1.3fr)_minmax(0,1.4fr)_auto_auto] items-center gap-4 rounded-2xl px-4 py-3 transition-all duration-300 ${
        selected ? "bg-brand-50 dark:bg-brand-400/10" : "bg-[var(--deck-well)] hover:bg-[var(--deck-card)] hover:shadow-[0_18px_36px_-24px_rgba(15,23,42,0.4)] dark:hover:shadow-[0_18px_36px_-20px_rgba(0,0,0,0.8)]"
      } ${acc === "inactive" ? "opacity-75" : ""}`}
    >
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Open ${person.name}`}
        className="deck-focus absolute inset-0 rounded-2xl"
      />
      <div className="pointer-events-none relative flex min-w-0 items-center gap-3">
        <Face name={person.name} src={person.profilePicture} size={40} />
        <div className="min-w-0">
          <p className="truncate text-[14px] font-semibold text-gray-900 dark:text-white">
            {person.name}
          </p>
          <p className="truncate text-[12.5px] text-gray-500 dark:text-gray-400">
            {person.email}
          </p>
        </div>
      </div>
      <div className="pointer-events-none relative min-w-0">
        <p className="truncate text-[13px] font-medium text-gray-700 dark:text-gray-200">
          {person.position || "No position set"}
        </p>
        <p className="truncate text-[12px] text-gray-400 dark:text-gray-500">
          {person.employeeId ? `ID ${person.employeeId} / ` : ""}
          {tenureOf(person.joinDate || person.createdAt)}
        </p>
      </div>
      <div className="pointer-events-none relative min-w-0">
        <TodayLine person={person} today={today} />
      </div>
      <span
        className={`pointer-events-none relative inline-flex h-6 items-center gap-1.5 justify-self-start rounded-full px-2.5 text-[11.5px] font-semibold ${ACCOUNT[acc].pill}`}
      >
        <span className={`h-1.5 w-1.5 rounded-full ${ACCOUNT[acc].dot}`} />
        {ACCOUNT[acc].label}
      </span>
      <div className="relative">
        <Dropdown
          align="right"
          widthClass="w-56"
          bareButton
          buttonClassName={MENU_BUTTON}
          sections={menu}
        >
          <EllipsisHorizontalIcon className="h-5 w-5" aria-label="Actions" />
        </Dropdown>
      </div>
    </motion.div>
  );
};

/** The phone's row: one line of who, one of where they are today. */
export const PersonPhoneRow: React.FC<Props> = ({
  person,
  today,
  selected,
  index,
  menu,
  onOpen,
}) => {
  const reduce = useReducedMotion();
  const acc = accountOf(person);
  const t = todayOf(person, today);
  return (
    <motion.div
      {...enter(reduce, index)}
      className={`relative flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors ${
        selected ? "bg-brand-50 dark:bg-brand-400/10" : "bg-[var(--deck-well)] active:bg-[var(--deck-card)]"
      } ${acc === "inactive" ? "opacity-75" : ""}`}
    >
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Open ${person.name}`}
        className="deck-focus absolute inset-0 rounded-2xl"
      />
      <span className="pointer-events-none relative">
        <Face name={person.name} src={person.profilePicture} size={44} />
        {t && (
          <span
            className={`absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full ring-[3px] ring-[color:var(--deck-card)] ${TONES[t.tone].dot}`}
          />
        )}
      </span>
      <div className="pointer-events-none relative min-w-0 flex-1">
        <p className="truncate text-[14.5px] font-semibold text-gray-900 dark:text-white">
          {person.name}
        </p>
        <p className="truncate text-[12.5px] text-gray-500 dark:text-gray-400">
          {acc !== "active"
            ? `${ACCOUNT[acc].label} / ${person.position || "No position set"}`
            : t
              ? `${t.label}${t.detail ? ` at ${t.detail}` : ""}`
              : person.position || "No position set"}
        </p>
      </div>
      <div className="relative">
        <Dropdown
          align="right"
          widthClass="w-56"
          bareButton
          buttonClassName={MENU_BUTTON}
          sections={menu}
        >
          <EllipsisHorizontalIcon className="h-5 w-5" aria-label="Actions" />
        </Dropdown>
      </div>
    </motion.div>
  );
};
