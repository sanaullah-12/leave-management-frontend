import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  AdjustmentsHorizontalIcon,
  ArrowPathIcon,
  BellAlertIcon,
  CheckIcon,
  ComputerDesktopIcon,
  MoonIcon,
  SunIcon,
} from "@heroicons/react/24/outline";
import { useTheme } from "../../context/ThemeContext";
import ThemeVariantPicker from "../ThemeVariantPicker";
import { useLocale } from "../../i18n/LocaleProvider";
import { usePushNotifications } from "../../hooks/usePushNotifications";
import { Section } from "./fields";

/**
 * Preferences that take effect: the app's own theme and language switches,
 * and this browser's notifications. Each changes the moment it is picked;
 * there is nothing to save.
 */

const MODES = [
  { key: "light", label: "Light", icon: SunIcon },
  { key: "dark", label: "Dark", icon: MoonIcon },
  { key: "auto", label: "Match device", icon: ComputerDesktopIcon },
] as const;

/** A tiny drawing of the app in a mode. */
const Preview: React.FC<{ mode: "light" | "dark" | "auto" }> = ({ mode }) => {
  const pane = (dark: boolean) => (
    <span
      className={`flex h-full flex-1 gap-1 p-1.5 ${dark ? "bg-[#1f2427]" : "bg-[#f3f5f5]"}`}
    >
      <span
        className={`w-3 rounded-sm ${dark ? "bg-[#2b3134]" : "bg-white"}`}
      />
      <span className="flex flex-1 flex-col gap-1">
        <span className="h-1.5 w-2/3 rounded-full bg-[rgb(var(--brand-500))]" />
        <span
          className={`flex-1 rounded-sm ${dark ? "bg-[#2b3134]" : "bg-white"}`}
        />
      </span>
    </span>
  );
  return (
    <span className="flex h-16 w-full overflow-hidden rounded-xl ring-1 ring-[var(--deck-line)]">
      {mode === "auto" ? (
        <>
          {pane(false)}
          {pane(true)}
        </>
      ) : (
        pane(mode === "dark")
      )}
    </span>
  );
};

const Row: React.FC<{
  title: string;
  caption: string;
  children: React.ReactNode;
}> = ({ title, caption, children }) => (
  <div className="grid gap-4 border-t border-[var(--deck-line)] py-6 first:border-t-0 first:pt-0 last:pb-0 2xl:grid-cols-[220px_minmax(0,1fr)]">
    <div>
      <p className="text-[14px] font-semibold text-gray-900 dark:text-white">
        {title}
      </p>
      <p className="mt-0.5 text-[12.5px] text-gray-500 dark:text-gray-400">
        {caption}
      </p>
    </div>
    <div>{children}</div>
  </div>
);

const PreferencesSection = React.forwardRef<HTMLElement>((_, ref) => {
  const reduce = useReducedMotion();
  const { themeMode, setThemeMode } = useTheme();
  const { language, languages, setLanguage, isChanging } = useLocale();
  const push = usePushNotifications();

  return (
    <Section
      ref={ref}
      id="preferences"
      icon={AdjustmentsHorizontalIcon}
      title="Preferences"
      caption="Applied as soon as you pick them, on this device."
    >
      <Row
        title="Appearance"
        caption="Light, dark, or whatever your device uses."
      >
        <div className="grid grid-cols-3 gap-3">
          {MODES.map((m) => {
            const on = themeMode === m.key;
            return (
              <button
                key={m.key}
                type="button"
                aria-pressed={on}
                onClick={() => setThemeMode(m.key)}
                className={`deck-focus relative rounded-2xl p-2 text-left transition-colors ${
                  on ? "" : "hover:bg-[var(--deck-well)]"
                }`}
              >
                {on && (
                  <motion.span
                    layoutId="acct-theme"
                    className="absolute inset-0 rounded-2xl ring-2 ring-[rgb(var(--brand-500))]"
                    transition={
                      reduce
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 460, damping: 34 }
                    }
                  />
                )}
                <Preview mode={m.key} />
                <span className="mt-2 flex items-center gap-1.5 px-1 text-[12.5px] font-semibold text-gray-800 dark:text-gray-100">
                  <m.icon className="h-4 w-4 text-gray-400" />
                  {m.label}
                </span>
              </button>
            );
          })}
        </div>
      </Row>

      <Row
        title="Style"
        caption="Where the palette's colours go. Works with light and dark."
      >
        <ThemeVariantPicker layoutId="acct-theme-variant" />
      </Row>

      <Row title="Language" caption="Menus and labels across the app.">
        <div className="grid gap-2 sm:grid-cols-2">
          {languages.map((l) => {
            const on = language === l.code;
            return (
              <button
                key={l.code}
                type="button"
                aria-pressed={on}
                onClick={() => setLanguage(l.code)}
                className={`deck-focus flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors ${
                  on
                    ? "bg-brand-50 ring-1 ring-[rgb(var(--brand-500)/0.4)] dark:bg-brand-400/10"
                    : "bg-[var(--deck-well)] hover:bg-[color-mix(in_srgb,var(--deck-well)_50%,var(--deck-line))]"
                }`}
              >
                <span className="grid h-8 w-10 shrink-0 place-items-center rounded-lg bg-[var(--deck-card)] font-mono text-[11px] font-bold uppercase text-gray-500">
                  {l.code}
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className="block truncate text-[13.5px] font-semibold text-gray-900 dark:text-white"
                    dir={l.dir}
                  >
                    {l.nativeName}
                  </span>
                  <span className="block truncate text-[12px] text-gray-500 dark:text-gray-400">
                    {l.name}
                  </span>
                </span>
                {on &&
                  (isChanging ? (
                    <ArrowPathIcon className="h-4 w-4 animate-spin text-brand-600" />
                  ) : (
                    <CheckIcon className="h-4 w-4 text-brand-600 dark:text-brand-300" />
                  ))}
              </button>
            );
          })}
        </div>
      </Row>

      <Row
        title="Notifications"
        caption="Alerts in this browser for leave, attendance and announcements."
      >
        <div className="flex flex-col gap-3 rounded-2xl bg-[var(--deck-well)] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span
              className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${
                push.isEnabled
                  ? "bg-brand-600 text-white"
                  : "bg-[var(--deck-card)] text-gray-400"
              }`}
            >
              <BellAlertIcon className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[13.5px] font-semibold text-gray-900 dark:text-white">
                {push.state === "checking"
                  ? "Checking this browser"
                  : push.isEnabled
                    ? "On for this browser"
                    : push.isBlocked
                      ? "Blocked by the browser"
                      : push.isUnavailable
                        ? "Not available here"
                        : "Off for this browser"}
              </p>
              <p className="text-[12.5px] text-gray-500 dark:text-gray-400">
                {push.isBlocked
                  ? "Allow notifications for this site in the browser's settings, then come back."
                  : push.isUnavailable && push.state !== "checking"
                    ? "This browser or this server does not support notifications."
                    : push.error || "You can turn them off again at any time."}
              </p>
            </div>
          </div>
          {!push.isUnavailable && !push.isBlocked && (
            <button
              type="button"
              role="switch"
              aria-checked={push.isEnabled}
              disabled={push.busy}
              onClick={() => (push.isEnabled ? push.disable() : push.enable())}
              className={`deck-focus relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-60 ${
                push.isEnabled ? "bg-brand-600" : "bg-gray-300 dark:bg-gray-600"
              }`}
            >
              <motion.span
                className="absolute top-1 h-5 w-5 rounded-full bg-white shadow"
                animate={{ left: push.isEnabled ? 24 : 4 }}
                transition={{ type: "spring", stiffness: 520, damping: 32 }}
              />
              <span className="sr-only">Browser notifications</span>
            </button>
          )}
        </div>
      </Row>
    </Section>
  );
});
PreferencesSection.displayName = "PreferencesSection";

export default PreferencesSection;
