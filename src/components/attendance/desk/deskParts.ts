import React from "react";

/**
 * Small shared pieces for the desktop attendance page: colour washes, clock
 * maths and a ticking "now".
 */

/** A colour at a given strength, for washes behind an icon or a figure. */
export const soft = (ink: string, pct: number) =>
  `color-mix(in srgb, ${ink} ${pct}%, transparent)`;

/** "9:15 AM" or "09:15" -> minutes after midnight, or null. */
export const minutesOf = (value?: string | null): number | null => {
  if (!value) return null;
  const m = /(\d{1,2}):(\d{2})\s*([AaPp][Mm])?/.exec(value);
  if (!m) return null;
  let h = Number(m[1]);
  const min = Number(m[2]);
  const suffix = m[3]?.toUpperCase();
  if (suffix === "PM" && h < 12) h += 12;
  if (suffix === "AM" && h === 12) h = 0;
  return h * 60 + min;
};

/** Minutes after local midnight for an ISO instant, or null. */
export const minutesAt = (iso?: string | null): number | null => {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.getHours() * 60 + d.getMinutes();
};

/** 545 -> "9:05 AM". */
export const clockLabel = (minutes: number) => {
  const h = Math.floor(minutes / 60) % 24;
  const m = Math.round(minutes % 60);
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
};

export const greeting = (date: Date) => {
  const h = date.getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
};

/** The current time, re-read every `ms`. */
export const useNow = (ms = 1000) => {
  const [now, setNow] = React.useState(() => new Date());
  React.useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), ms);
    return () => window.clearInterval(t);
  }, [ms]);
  return now;
};

/** Scrolls an element into view, under the sticky navbar. */
export const scrollToEl = (el: HTMLElement | null) => {
  if (!el) return;
  requestAnimationFrame(() =>
    el.scrollIntoView({ behavior: "smooth", block: "start" }),
  );
};

/** A ref and the element's current width, kept up to date. */
export function useWidth<T extends HTMLElement>() {
  const ref = React.useRef<T>(null);
  const [width, setWidth] = React.useState(0);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setWidth(el.getBoundingClientRect().width);
    const ro = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}
