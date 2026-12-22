import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { CheckIcon } from "@heroicons/react/24/solid";
import { useTheme, type ThemeVariant } from "../context/ThemeContext";

/**
 * The style choice, shown as four small windows.
 *
 * Each preview is drawn in the colours that style would use in the current
 * mode - sidebar, page, a card and the primary button - so the choice is made
 * by looking, not by reading a name. All of them are palette colours; see
 * styles/theme-variants.css.
 */

type Swatch = {
  side: string;
  page: string;
  card: string;
  line: string;
  primary: string;
};

export const LIGHT: Record<ThemeVariant, Swatch> = {
  classic: {
    side: "#ffffff",
    page: "#f3f6f6",
    card: "#ffffff",
    line: "#dde5e6",
    primary: "#2ba59b",
  },
  charcoal: {
    side: "#1e2a2f",
    page: "#f3f6f6",
    card: "#ffffff",
    line: "#dde5e6",
    primary: "#2ba59b",
  },
  mist: {
    side: "#f5fbfa",
    page: "#edf8f7",
    card: "#ffffff",
    line: "#d5f0ed",
    primary: "#2ba59b",
  },
  deep: {
    side: "#ffffff",
    page: "#f3f6f6",
    card: "#ffffff",
    line: "#dde5e6",
    primary: "#1f8a81",
  },
};

export const DARK: Record<ThemeVariant, Swatch> = {
  classic: {
    side: "#0d1315",
    page: "#12191c",
    card: "#1b2529",
    line: "#2c3b42",
    primary: "#2ba59b",
  },
  charcoal: {
    side: "#172125",
    page: "#1e2a2f",
    card: "#253238",
    line: "#34464e",
    primary: "#2ba59b",
  },
  mist: {
    side: "#0e1d1e",
    page: "#112223",
    card: "#18292c",
    line: "#263a3f",
    primary: "#2ba59b",
  },
  deep: {
    side: "#0d1315",
    page: "#12191c",
    card: "#1b2529",
    line: "#2c3b42",
    primary: "#1f8a81",
  },
};

export const VARIANT_NAMES: Record<
  ThemeVariant,
  { name: string; note: string }
> = {
  classic: { name: "Classic", note: "The standard look" },
  charcoal: { name: "Charcoal", note: "Charcoal sidebar, slate dark mode" },
  mist: { name: "Mist", note: "Soft teal page and panels" },
  deep: { name: "Deep teal", note: "Stronger buttons and highlights" },
};

export const VARIANT_ORDER: ThemeVariant[] = [
  "classic",
  "charcoal",
  "mist",
  "deep",
];

const Window: React.FC<{ s: Swatch }> = ({ s }) => (
  <div
    className="flex aspect-[16/10] w-full gap-1.5 overflow-hidden rounded-xl p-1.5"
    style={{ background: s.page }}
  >
    <div
      className="flex w-[30%] flex-col gap-1 rounded-lg p-1.5"
      style={{ background: s.side }}
    >
      <span
        className="h-1.5 w-1.5 rounded-sm"
        style={{ background: s.primary }}
      />
      <span
        className="mt-1 h-2 w-full rounded-full"
        style={{ background: s.primary }}
      />
      <span className="h-1 w-3/4 rounded-full" style={{ background: s.line }} />
      <span className="h-1 w-2/3 rounded-full" style={{ background: s.line }} />
    </div>
    <div className="flex flex-1 flex-col gap-1.5">
      <div className="flex-1 rounded-lg p-1.5" style={{ background: s.card }}>
        <span
          className="block h-1 w-1/2 rounded-full"
          style={{ background: s.line }}
        />
        <span
          className="mt-1 block h-1 w-3/4 rounded-full"
          style={{ background: s.line }}
        />
        <span
          className="mt-2 block h-2.5 w-2/5 rounded-full"
          style={{ background: s.primary }}
        />
      </div>
      <div className="h-3 rounded-lg" style={{ background: s.card }} />
    </div>
  </div>
);

const ThemeVariantPicker: React.FC<{
  layoutId?: string;
  /** One row of four where there is room for it. */
  wide?: boolean;
}> = ({ layoutId = "theme-variant", wide = false }) => {
  const reduce = useReducedMotion();
  const { variant, setVariant, isDark } = useTheme();
  const set = isDark ? DARK : LIGHT;

  return (
    <div className={`grid grid-cols-2 gap-3 ${wide ? "sm:grid-cols-4" : ""}`}>
      {VARIANT_ORDER.map((v) => {
        const on = variant === v;
        return (
          <button
            key={v}
            type="button"
            aria-pressed={on}
            onClick={() => setVariant(v)}
            className={`deck-focus relative rounded-2xl p-2 text-left transition-colors ${
              on ? "" : "hover:bg-[var(--deck-well)]"
            }`}
          >
            {on && (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-0 rounded-2xl ring-2 ring-[rgb(var(--brand-500))]"
                transition={
                  reduce
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 460, damping: 34 }
                }
              />
            )}
            <Window s={set[v]} />
            <span className="mt-2 flex items-start justify-between gap-2 px-1">
              <span className="min-w-0">
                <span className="block text-[12.5px] font-semibold text-gray-800 dark:text-gray-100">
                  {VARIANT_NAMES[v].name}
                </span>
                <span className="block text-[11.5px] leading-snug text-gray-500 dark:text-gray-400">
                  {VARIANT_NAMES[v].note}
                </span>
              </span>
              {on && (
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-600 text-white">
                  <CheckIcon className="h-3 w-3" />
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
};

export default ThemeVariantPicker;
