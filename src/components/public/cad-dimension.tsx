"use client";

import { collect, LETTERS, STEP, usePuzzle } from "./puzzle-store";

/** A dimension beside the robot's drawing. Its value is a puzzle letter. */
export function CadDimension() {
  if (usePuzzle().found !== STEP.drawing) return null;
  const letter = LETTERS[STEP.drawing];

  return (
    <button
      type="button"
      onClick={() => collect(STEP.drawing)}
      aria-label={`Height of the robot: ${letter}`}
      className="cad-dimension"
    >
      <span>{letter}</span>
    </button>
  );
}
