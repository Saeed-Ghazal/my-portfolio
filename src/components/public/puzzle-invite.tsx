"use client";

import { Lock, LockOpen } from "lucide-react";
import { LETTERS, showNote, usePuzzle } from "./puzzle-store";

/** One quiet line near the hero's robot: the way into the puzzle, and back. */
export function PuzzleInvite() {
  const { found, solved } = usePuzzle();
  const className =
    "puzzle-invite flex min-h-11 items-center gap-2.5 text-left text-[0.9375rem] leading-tight font-medium";

  if (found < LETTERS.length)
    return (
      <button
        type="button"
        onClick={() => showNote(true)}
        className={className}
      >
        <Lock aria-hidden className="size-4 shrink-0" />
        {found === 0 ? (
          <span>
            <span className="xl:block">This robot is locked.</span>{" "}
            <span className="xl:block">Five letters open it.</span>
          </span>
        ) : (
          <span>
            {found} of {LETTERS.length} letters found
          </span>
        )}
      </button>
    );

  return (
    <a href="#robot-lock" className={className}>
      {solved ? (
        <LockOpen aria-hidden className="size-4 shrink-0" />
      ) : (
        <Lock aria-hidden className="size-4 shrink-0" />
      )}
      {solved ? "The robot is open. Drive it" : "All letters found. Open it"}
    </a>
  );
}
