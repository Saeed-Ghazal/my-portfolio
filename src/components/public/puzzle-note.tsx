"use client";

import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import {
  clueOf,
  LETTERS,
  showNote,
  themeSwitched,
  usePuzzle,
} from "./puzzle-store";

/** The letters found so far, and the clue to the next one. Stays until closed. */
export function PuzzleNote() {
  const puzzle = usePuzzle();
  const { found, note } = puzzle;
  const open = note && found < LETTERS.length;
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new MutationObserver(themeSwitched);
    observer.observe(document.documentElement, {
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, []);

  // The button that was just used may be gone, so the keyboard goes on here.
  useEffect(() => {
    if (open) root.current?.focus({ preventScroll: true });
  }, [open, found]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") showNote(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  if (!open) return null;

  return (
    <div
      ref={root}
      tabIndex={-1}
      role="region"
      aria-label="Robot puzzle"
      className="puzzle-note"
    >
      <LetterSlots found={found} />
      <p role="status" className="leading-snug font-medium text-pretty">
        <span className="sr-only">
          {found} of {LETTERS.length} letters found.{" "}
        </span>
        {clueOf(puzzle)}
      </p>
      <button
        type="button"
        onClick={() => showNote(false)}
        aria-label="Close the clue"
        className="grid size-11 shrink-0 place-items-center rounded-full glass"
      >
        <X aria-hidden className="size-5" />
      </button>
    </div>
  );
}

/** Five places, filled in the order the letters are found. */
export function LetterSlots({ found }: { found: number }) {
  return (
    <div aria-hidden className="letter-slots">
      {LETTERS.map((letter, index) => (
        <span
          key={letter}
          data-filled={index < found || undefined}
          className="letter-slot"
        >
          {index < found && letter}
        </span>
      ))}
    </div>
  );
}
