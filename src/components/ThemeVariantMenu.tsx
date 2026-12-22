import React from "react";
import { SwatchIcon } from "@heroicons/react/24/outline";
import Dropdown from "./ui/Dropdown";
import { useTheme } from "../context/ThemeContext";
import {
  DARK,
  LIGHT,
  VARIANT_NAMES,
  VARIANT_ORDER,
} from "./ThemeVariantPicker";

/**
 * The theme style, from the header: the same choice as the Appearance
 * window, one click away. Each row carries a small swatch of that style's
 * sidebar and primary colour in the current mode.
 */
const ThemeVariantMenu: React.FC = () => {
  const { variant, setVariant, isDark } = useTheme();
  const swatches = isDark ? DARK : LIGHT;

  return (
    <Dropdown
      align="right"
      widthClass="w-72"
      bareButton
      buttonClassName="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-transparent text-gray-600 transition-colors hover:border-gray-200/80 hover:bg-white/60 hover:text-gray-900 dark:text-gray-300 dark:hover:border-white/10 dark:hover:bg-white/10 dark:hover:text-white"
      header={
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-400">
          Theme style
        </p>
      }
      sections={[
        {
          items: VARIANT_ORDER.map((v) => ({
            label: VARIANT_NAMES[v].name,
            description: VARIANT_NAMES[v].note,
            onClick: () => setVariant(v),
            selected: v === variant,
            icon: (p: { className?: string }) => (
              <span
                {...p}
                aria-hidden="true"
                className="flex h-5 w-5 overflow-hidden rounded-full"
                style={{
                  boxShadow: "inset 0 0 0 1px rgb(var(--charcoal-900) / 0.12)",
                }}
              >
                <span
                  className="h-full w-1/2"
                  style={{ background: swatches[v].side }}
                />
                <span
                  className="h-full w-1/2"
                  style={{ background: swatches[v].primary }}
                />
              </span>
            ),
          })),
        },
      ]}
    >
      <SwatchIcon className="h-[18px] w-[18px]" aria-label="Theme style" />
    </Dropdown>
  );
};

export default React.memo(ThemeVariantMenu);
