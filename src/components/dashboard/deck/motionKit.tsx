import React from "react";
import { animate, useInView, useReducedMotion } from "framer-motion";

/**
 * The dashboard's data motion, in one place so every card moves the same way:
 * figures count up from zero, charts draw in, all once, when they first come
 * into view. With reduced motion everything is simply at its final value.
 */

/** The deck's ease: a quick start that settles softly. */
export const DECK_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/** Counting: brisk through most of the way, easing into the final figure. */
export const COUNT_EASE: [number, number, number, number] = [0.25, 0.6, 0.3, 1];

/** Charts: an even pace left to right, as a chart that is being drawn. */
export const DRAW_EASE: [number, number, number, number] = [0.4, 0.1, 0.4, 1];

/**
 * A ticking ease for segmented fills: the gauge lights up a notch at a time.
 */
export const ticks =
  (steps: number) =>
  (t: number): number => {
    const eased = 1 - Math.pow(1 - t, 2);
    return t >= 1 ? 1 : Math.floor(eased * steps) / steps;
  };

/** True once the element has been on screen (or at once with reduced motion). */
export const useSeen = (ref: React.RefObject<Element>, margin = "-40px") => {
  const reduce = useReducedMotion();
  const seen = useInView(ref, { once: true, margin: margin as any });
  return !!reduce || seen;
};

/**
 * Splits a figure into the number to count and what is printed around it.
 * "86%" counts 86 and keeps the %; a time such as "9:05 AM" or a word is not
 * a count and is shown as it is.
 */
const parse = (value: number | string) => {
  if (typeof value === "number")
    return Number.isFinite(value) ? { n: value, pre: "", post: "" } : null;
  const m = /^([^\d:]{0,2})(\d[\d,]*)([^\d:]{0,4})$/.exec(String(value).trim());
  if (!m) return null;
  return { n: Number(m[2].replace(/,/g, "")), pre: m[1], post: m[3] };
};

interface CountUpProps {
  value: number | string;
  /** Seconds. */
  duration?: number;
  delay?: number;
  /** How a whole number is printed; defaults to grouped digits. */
  format?: (n: number) => string;
  className?: string;
}

/** A figure that counts up from zero the first time it is seen. */
export const CountUp: React.FC<CountUpProps> = ({
  value,
  duration = 2,
  delay = 0.45,
  format = (n) => n.toLocaleString(),
  className,
}) => {
  const ref = React.useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const seen = useInView(ref, { once: true, margin: "-20px" });
  const parsed = parse(value);
  const target = parsed?.n ?? 0;
  const [shown, setShown] = React.useState(reduce ? target : 0);
  const from = React.useRef(reduce ? target : 0);

  React.useEffect(() => {
    if (!parsed) return;
    if (reduce) {
      setShown(target);
      from.current = target;
      return;
    }
    if (!seen) return;
    const controls = animate(from.current, target, {
      duration,
      delay: from.current === 0 ? delay : 0,
      ease: COUNT_EASE,
      onUpdate: (v) => {
        from.current = v;
        setShown(Math.round(v));
      },
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, seen, reduce]);

  if (!parsed) return <span className={className}>{value}</span>;
  return (
    <span ref={ref} className={className}>
      {parsed.pre}
      {format(shown)}
      {parsed.post}
    </span>
  );
};
