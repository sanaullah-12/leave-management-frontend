import React from "react";
import { useReducedMotion } from "framer-motion";
import { ArrowUpRightIcon } from "@heroicons/react/24/outline";
import Avatar from "../../Avatar";

/* -------------------------------------------------------------------------
   Status tones

   One colour per attendance state, used the same way by every card: the
   gauge's slices, the list's pills, the strip's tiles. On time is the brand
   colour because it is the figure the dashboard is about; the rest are the
   status colours, each meaning one thing.
   ------------------------------------------------------------------------- */

export type ToneKey =
  "onTime" | "late" | "remote" | "leave" | "absent" | "none";

export const TONES: Record<
  ToneKey,
  { label: string; dot: string; pill: string; fill: string }
> = {
  onTime: {
    label: "On time",
    dot: "bg-brand-500",
    pill: "bg-brand-50 text-brand-700 dark:bg-brand-400/15 dark:text-brand-200",
    fill: "rgb(var(--brand-500))",
  },
  late: {
    label: "Late",
    dot: "bg-amber-500",
    pill: "bg-amber-50 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300",
    fill: "rgb(var(--warning-500))",
  },
  remote: {
    label: "Remote",
    dot: "bg-[var(--tone-remote)]",
    pill: "bg-[var(--tone-remote-soft)] text-[var(--tone-remote-text)]",
    fill: "var(--tone-remote)",
  },
  leave: {
    label: "On leave",
    dot: "bg-[var(--tone-leave)]",
    pill: "bg-[var(--tone-leave-soft)] text-[var(--tone-leave-text)]",
    fill: "var(--tone-leave)",
  },
  absent: {
    label: "Absent",
    dot: "bg-rose-500",
    pill: "bg-rose-50 text-rose-700 dark:bg-rose-400/15 dark:text-rose-300",
    fill: "rgb(var(--danger-500))",
  },
  none: {
    label: "No record",
    dot: "bg-gray-300 dark:bg-gray-600",
    pill: "bg-gray-100 text-gray-500 dark:bg-white/5 dark:text-gray-400",
    fill: "rgb(var(--gray-300))",
  },
};

/** The server's status words, read as a tone. */
export const toneOf = (status?: string | null): ToneKey => {
  switch (status) {
    case "On time":
    case "Present":
      return "onTime";
    case "Late":
      return "late";
    case "Work from home":
      return "remote";
    case "On leave":
      return "leave";
    case "Absent":
      return "absent";
    default:
      return "none";
  }
};

/* -------------------------------------------------------------------------
   Motion

   On first paint each card arrives as an empty shell, one after another in
   reading order, and its contents rise into it a beat later (.deck-intro in
   deck.css). Figures then count up and charts draw in (motionKit.tsx). With
   reduced motion everything simply appears.
   ------------------------------------------------------------------------- */

/**
 * The deck's grid and its entrance. Every child is numbered (--cell-i) after
 * render, so a fragment of cells counts the same as a cell. Once the sequence
 * has played the grid switches to .deck-live, so content that arrives later
 * (data after a slow load) still comes into focus, without the delays.
 */
export const DeckGrid: React.FC<{
  className?: string;
  children: React.ReactNode;
}> = ({ className = "", children }) => {
  const ref = React.useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [intro, setIntro] = React.useState(!reduce);

  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    Array.from(el.children).forEach((c, i) =>
      (c as HTMLElement).style.setProperty("--cell-i", String(i)),
    );
  });

  React.useEffect(() => {
    if (!intro) return;
    const t = window.setTimeout(() => setIntro(false), 3600);
    return () => window.clearTimeout(t);
  }, [intro]);

  return (
    <div
      ref={ref}
      className={`${className} ${intro ? "deck-intro" : reduce ? "" : "deck-live"}`}
    >
      {children}
    </div>
  );
};

/** A grid cell; DeckGrid times its entrance. */
export const Cell: React.FC<{
  className?: string;
  children: React.ReactNode;
}> = ({ className = "", children }) => (
  <div className={`min-w-0 ${className}`}>{children}</div>
);

/* -------------------------------------------------------------------------
   Card and header
   ------------------------------------------------------------------------- */

type Tone = "plain" | "ink" | "tint" | "accent";

export const Card: React.FC<{
  tone?: Tone;
  className?: string;
  as?: "section" | "div" | "article";
  label?: string;
  children: React.ReactNode;
}> = ({ tone = "plain", className = "", as = "section", label, children }) => {
  const Tag = as;
  const toneClass = tone === "plain" ? "" : `deck-card--${tone}`;
  return (
    <Tag
      aria-label={label}
      className={`deck-card ${toneClass} h-full ${className}`}
    >
      {children}
    </Tag>
  );
};

export const CardHead: React.FC<{
  title: React.ReactNode;
  caption?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}> = ({ title, caption, action, className = "" }) => (
  <header className={`flex items-start justify-between gap-4 ${className}`}>
    <div className="min-w-0">
      <h2 className="deck-title text-gray-900 dark:text-white">{title}</h2>
      {caption && (
        <p className="mt-1 text-[13px] leading-snug text-gray-500 dark:text-gray-400">
          {caption}
        </p>
      )}
    </div>
    {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
  </header>
);

/** A quiet text link with an arrow, for "see the whole thing" in a header. */
export const HeadLink: React.FC<{
  onClick: () => void;
  children: React.ReactNode;
}> = ({ onClick, children }) => (
  <button
    type="button"
    onClick={onClick}
    className="deck-focus inline-flex h-8 items-center gap-1 rounded-full px-3 text-[13px] font-semibold text-brand-700 transition-colors hover:bg-brand-50 dark:text-brand-300 dark:hover:bg-white/5"
  >
    {children}
    <ArrowUpRightIcon className="h-3.5 w-3.5" />
  </button>
);

/** A status pill: a dot and a word, in the state's colour. */
export const StatusPill: React.FC<{
  tone: ToneKey;
  children?: React.ReactNode;
  className?: string;
}> = ({ tone, children, className = "" }) => (
  <span
    className={`inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[11.5px] font-semibold ${TONES[tone].pill} ${className}`}
  >
    <span className={`h-1.5 w-1.5 rounded-full ${TONES[tone].dot}`} />
    {children ?? TONES[tone].label}
  </span>
);

/* -------------------------------------------------------------------------
   People
   ------------------------------------------------------------------------- */

const FACE_TINTS = [
  "bg-brand-100 text-brand-800 dark:bg-brand-400/20 dark:text-brand-100",
  "bg-[var(--tone-leave-soft)] text-[var(--tone-leave-text)]",
  "bg-amber-100 text-amber-800 dark:bg-amber-400/20 dark:text-amber-100",
  "bg-rose-100 text-rose-800 dark:bg-rose-400/20 dark:text-rose-100",
  "bg-emerald-100 text-emerald-800 dark:bg-emerald-400/20 dark:text-emerald-100",
  "bg-[var(--tone-remote-soft)] text-[var(--tone-remote-text)]",
];

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("") || "?";

const tintOf = (name: string) => {
  let h = 0;
  for (let i = 0; i < name.length; i += 1)
    h = (h * 31 + name.charCodeAt(i)) | 0;
  return FACE_TINTS[Math.abs(h) % FACE_TINTS.length];
};

/**
 * A person's face: their photo when they have one, otherwise their initials
 * on a tint picked from their name, so the same person is always the same
 * colour and a list of people does not read as a column of identical discs.
 */
export const Face: React.FC<{
  name?: string;
  src?: string | null;
  size?: number;
  ring?: boolean;
  /** One letter instead of two, for faces stacked over each other. */
  single?: boolean;
  className?: string;
}> = ({
  name = "",
  src,
  size = 36,
  ring = false,
  single = false,
  className = "",
}) => {
  const ringClass = ring ? "ring-[3px] ring-[color:var(--deck-card)]" : "";
  if (src) {
    return (
      <span
        className={`inline-block shrink-0 rounded-full ${ringClass} ${className}`}
        style={{ width: size, height: size }}
      >
        <Avatar src={src} name={name} size="sm" className="!h-full !w-full" />
      </span>
    );
  }
  return (
    <span
      aria-hidden
      className={`inline-grid shrink-0 place-items-center rounded-full font-semibold ${tintOf(name)} ${ringClass} ${className}`}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}
    >
      {single ? initialsOf(name).charAt(0) : initialsOf(name)}
    </span>
  );
};

/* -------------------------------------------------------------------------
   Placeholders
   ------------------------------------------------------------------------- */

export const Shimmer: React.FC<{ className?: string }> = ({
  className = "",
}) => (
  <span
    aria-hidden
    className={`deck-shimmer block rounded-xl bg-[var(--deck-well)] ${className}`}
  />
);

export const EmptyNote: React.FC<{
  icon?: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  title: string;
  text?: string;
}> = ({ icon: Icon, title, text }) => (
  <div className="flex flex-col items-center justify-center rounded-2xl bg-[var(--deck-well)] px-6 py-9 text-center">
    {Icon && (
      <span className="grid h-10 w-10 place-items-center rounded-full bg-white text-brand-600 shadow-sm dark:bg-white/10 dark:text-brand-200">
        <Icon className="h-5 w-5" />
      </span>
    )}
    <p className="mt-3 text-sm font-semibold text-gray-900 dark:text-gray-100">
      {title}
    </p>
    {text && (
      <p className="mt-1 max-w-[30ch] text-[12.5px] text-gray-500 dark:text-gray-400">
        {text}
      </p>
    )}
  </div>
);
