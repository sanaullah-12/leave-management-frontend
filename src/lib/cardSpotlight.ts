/**
 * Feeds the card hover in styles/deck.css: the pointer's position inside the
 * card under it, as --mx and --my, so the lit part of the card's edge
 * follows the pointer. One listener for the whole app, at most one update
 * per frame, and nothing at all on touch screens or with reduced motion.
 */

const CARD = ".deck-card";

export function startCardSpotlight() {
  if (typeof window === "undefined") return;
  if (!window.matchMedia("(hover: hover)").matches) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  let frame = 0;
  let last: PointerEvent | null = null;

  const paint = () => {
    frame = 0;
    const e = last;
    if (!e || !(e.target instanceof Element)) return;
    const card = e.target.closest<HTMLElement>(CARD);
    if (!card) return;
    const box = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${e.clientX - box.left}px`);
    card.style.setProperty("--my", `${e.clientY - box.top}px`);
  };

  window.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      last = e;
      if (!frame) frame = requestAnimationFrame(paint);
    },
    { passive: true },
  );
}
