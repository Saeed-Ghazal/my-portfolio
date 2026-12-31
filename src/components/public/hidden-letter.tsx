"use client";

import { useEffect, useRef } from "react";
import { collect, LETTERS, STEP, usePuzzle } from "./puzzle-store";

const GLYPHS: Partial<Record<string, string[]>> = {
  R: ["1111", "1..1", "1..1", "1111", "1.1.", "1..1", "1..1"],
  I: ["111", ".1.", ".1.", ".1.", ".1.", ".1.", "111"],
};
/** How near the light has to come, in pixels. */
const REACH = 150;
/** A tap lights the letter up for this long. */
const TAP_MS = 2400;

/**
 * A letter of the puzzle, made of points like the scan around it. The one in
 * the hero shows only where the pointer is, or after a tap; the one in the
 * contact section lights up once the theme has been switched.
 */
export function HiddenLetter({
  where,
  className,
}: {
  where: "hero" | "contact";
  className: string;
}) {
  const puzzle = usePuzzle();
  const button = useRef<HTMLButtonElement>(null);
  const shines = where === "contact";
  const step = shines ? STEP.contactScan : STEP.heroScan;
  const here = puzzle.found === step && (!shines || puzzle.lit);

  useEffect(() => {
    const root = button.current;
    const section = root?.closest("section");
    if (!root || !section || shines) return;
    const dots = [...root.querySelectorAll("circle")];
    let timer = 0;

    const fade = () =>
      dots.forEach((dot) => dot.style.setProperty("opacity", "0"));
    const light = (event: PointerEvent) => {
      window.clearTimeout(timer);
      const box = root.getBoundingClientRect();
      const offX = event.clientX - (box.left + box.width / 2);
      const offY = event.clientY - (box.top + box.height / 2);
      if (Math.hypot(offX, offY) > REACH * 2) return fade();
      for (const dot of dots) {
        const place = dot.getBoundingClientRect();
        const distance = Math.hypot(
          event.clientX - place.left - place.width / 2,
          event.clientY - place.top - place.height / 2,
        );
        const near = Math.min(1, Math.max(0, 1.35 - distance / REACH));
        dot.style.opacity = near.toFixed(2);
      }
      if (event.pointerType !== "mouse")
        timer = window.setTimeout(fade, TAP_MS);
    };
    const leave = (event: PointerEvent) => {
      if (event.pointerType === "mouse") fade();
    };
    section.addEventListener("pointermove", light);
    section.addEventListener("pointerdown", light);
    section.addEventListener("pointerleave", leave);
    return () => {
      window.clearTimeout(timer);
      section.removeEventListener("pointermove", light);
      section.removeEventListener("pointerdown", light);
      section.removeEventListener("pointerleave", leave);
    };
  }, [here, shines]);

  if (!here) return null;
  const rows = GLYPHS[LETTERS[step]] ?? [];

  return (
    <button
      ref={button}
      type="button"
      onClick={() => collect(step)}
      aria-label={`Hidden letter ${LETTERS[step]}`}
      data-shines={shines || undefined}
      className={`hidden-letter ${className}`}
    >
      <svg aria-hidden viewBox={`0 0 ${rows[0].length} ${rows.length}`}>
        {rows.flatMap((row, y) =>
          [...row].map(
            (cell, x) =>
              cell === "1" && (
                <circle key={`${x}-${y}`} cx={x + 0.5} cy={y + 0.5} r={0.2} />
              ),
          ),
        )}
      </svg>
    </button>
  );
}
