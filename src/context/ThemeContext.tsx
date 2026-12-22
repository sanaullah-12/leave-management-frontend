import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

/**
 * Light, dark or follow the system, plus a style (see ThemeVariant). The
 * palette itself is fixed (Charcoal & Teal, see styles/tokens.css); a style
 * only rearranges where its colours go.
 *
 * Classes and keys left by earlier theme systems are removed on load so a
 * browser that ran a previous build does not keep painting a stale ramp.
 */
type ThemeMode = "light" | "dark" | "auto";

/**
 * A style on top of the mode. Each one recombines the palette's own colours
 * (styles/theme-variants.css) - no new hue is introduced by any of them.
 */
type ThemeVariant = "classic" | "charcoal" | "mist" | "deep";

export type { ThemeMode, ThemeVariant };

export const THEME_VARIANTS: ThemeVariant[] = [
  "classic",
  "charcoal",
  "mist",
  "deep",
];

const variantClass = (v: ThemeVariant) => `variant-${v}`;

/**
 * Every class the previous theme system could have left on <html>, plus the
 * two schemes (`theme-green`, `theme-custom`) that were themselves already
 * legacy before the rest were retired.
 */
const LEGACY_THEME_CLASSES = [
  "accent-purple",
  "accent-orange",
  "accent-blue",
  "accent-green",
  "theme-black",
  "theme-purple",
  "theme-blue",
  "theme-pink",
  "theme-violet",
  "theme-indigo",
  "theme-orange",
  "theme-teal",
  "theme-bronze",
  "theme-mint",
  "theme-green",
  "theme-custom",
];

interface ThemeContextType {
  isDark: boolean;
  toggleTheme: () => void;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  variant: ThemeVariant;
  setVariant: (variant: ThemeVariant) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const prefersDark = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-color-scheme: dark)").matches;

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("themeMode");
      if (saved === "light" || saved === "dark" || saved === "auto") {
        return saved;
      }
    }
    return "auto";
  });

  const [variant, setVariantState] = useState<ThemeVariant>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("themeVariant") as ThemeVariant;
      if (THEME_VARIANTS.includes(saved)) return saved;
    }
    return "classic";
  });

  const [systemDark, setSystemDark] = useState<boolean>(prefersDark);

  // Track the OS preference so "auto" stays live.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // One-time cleanup of what the previous theme system left behind. Runs
  // before the effect below so a stale ramp is never painted.
  useEffect(() => {
    window.document.documentElement.classList.remove(...LEGACY_THEME_CLASSES);
    localStorage.removeItem("colorScheme");
    localStorage.removeItem("accent");
    localStorage.removeItem("accentScheme");
  }, []);

  const isDark = themeMode === "dark" || (themeMode === "auto" && systemDark);

  // Where the last click landed, so a theme change can grow out from the
  // control that asked for it.
  const lastPoint = useRef<{ x: number; y: number; at: number } | null>(null);
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      lastPoint.current = { x: e.clientX, y: e.clientY, at: Date.now() };
    };
    window.addEventListener("pointerdown", onDown, true);
    return () => window.removeEventListener("pointerdown", onDown, true);
  }, []);

  // A change of theme is revealed as a circle that grows from the click (or,
  // without a recent click, from the top-right corner) until it covers the
  // screen; what is moving on the page keeps moving. The first paint, an
  // unchanged class and reduced motion switch at once. Browsers without view
  // transitions fade colours instead (.theme-fade in index.css).
  const painted = useRef(false);
  useEffect(() => {
    const root = window.document.documentElement;
    const apply = () => {
      root.classList.toggle("dark", isDark);
      THEME_VARIANTS.forEach((v) =>
        root.classList.toggle(variantClass(v), v === variant),
      );
    };
    const changing =
      root.classList.contains("dark") !== isDark ||
      !root.classList.contains(variantClass(variant));
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };

    if (!painted.current || !changing || reduce) {
      apply();
    } else if (typeof doc.startViewTransition === "function") {
      const p = lastPoint.current;
      const recent = p && Date.now() - p.at < 2000;
      const x = recent ? p.x : window.innerWidth - 40;
      const y = recent ? p.y : 40;
      const radius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      );
      doc
        .startViewTransition(apply)
        .ready.then(() => {
          root.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${radius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 750,
              easing: "cubic-bezier(0.65, 0, 0.35, 1)",
              pseudoElement: "::view-transition-new(root)",
            },
          );
        })
        .catch(() => {});
    } else {
      root.classList.add("theme-fade");
      apply();
      window.setTimeout(() => root.classList.remove("theme-fade"), 500);
    }
    painted.current = true;

    localStorage.setItem("themeMode", themeMode);
    localStorage.setItem("themeVariant", variant);
  }, [isDark, themeMode, variant]);

  const toggleTheme = () =>
    setThemeModeState((prev) => (prev === "dark" ? "light" : "dark"));

  const setThemeMode = (mode: ThemeMode) => setThemeModeState(mode);
  const setVariant = (v: ThemeVariant) => setVariantState(v);

  return (
    <ThemeContext.Provider
      value={{
        isDark,
        toggleTheme,
        themeMode,
        setThemeMode,
        variant,
        setVariant,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
};
