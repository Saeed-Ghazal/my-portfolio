"use client";

import { collect, STEP, usePuzzle } from "./puzzle-store";

/**
 * How far down the page the visitor is: a line along the header's edge, drawn
 * by a small A-21 that drives as the page scrolls. The scroll position moves
 * it in CSS. Decorative, until the puzzle asks the visitor to catch it: then an
 * unseen button rides along on top of the header.
 */
export function ScrollProgress() {
  const wanted = usePuzzle().found === STEP.smallRobot;

  return (
    <div
      aria-hidden
      data-wanted={wanted || undefined}
      className="scroll-progress"
    >
      <div className="scroll-progress-line">
        <svg viewBox="0 0 60 74" className="scroll-progress-robot">
          <path className="cap" d="M21 0h10v9H21zM17 8h18v8H17z" />
          <path className="body" d="M8 20q0-5 5-5h27q5 0 5 5v32H8z" />
          <path className="body" d="M4 53h43l11 9v8H4z" />
          <circle className="ball" cx="51" cy="65" r="4.5" />
          <g className="cap">
            <circle cx="12" cy="67" r="7" />
            <circle cx="26" cy="67" r="7" />
            <circle cx="40" cy="67" r="7" />
          </g>
        </svg>
      </div>
    </div>
  );
}

/** Where the small robot can be caught. Goes over the header's own buttons. */
export function ScrollProgressCatch() {
  if (usePuzzle().found !== STEP.smallRobot) return null;

  return (
    <div data-wanted className="scroll-progress scroll-progress-catch">
      <div className="scroll-progress-line">
        <button
          type="button"
          onClick={() => collect(STEP.smallRobot)}
          aria-label="Catch the small robot"
          className="scroll-progress-robot"
        />
      </div>
    </div>
  );
}
