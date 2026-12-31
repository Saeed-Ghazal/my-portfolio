import { useSyncExternalStore } from "react";

/**
 * The robot's puzzle: five letters hidden in fixed parts of the site, each
 * giving the clue to the next. Progress stays in this browser. The word is a
 * game, not a secret: anyone can read it here.
 */

/** Where each letter is, in the order they are found. */
export const STEP = {
  heroScan: 0,
  smallRobot: 1,
  drawing: 2,
  contactScan: 3,
  closingRobot: 4,
} as const;

/** By step. */
export const LETTERS = ["R", "A", "D", "I", "L"] as const;
const WORD = "LIDAR";

const CLUES = [
  "Follow the light. A letter hides in the dots beside the portrait.",
  "I cross the page with you, up on the line. Catch me.",
  "I was a drawing first. Read my measurements.",
  "Change the light.",
  "Go where the road ends, and tap me.",
];
const LIT_CLUE = "Something lit up. Look where we talk.";
export const WORD_CLUE = "I draw the circles on the floor.";

type Puzzle = {
  /** How many letters are found. */
  found: number;
  /** The theme was switched when the clue asked for it. */
  lit: boolean;
  solved: boolean;
  /** The quickest round of the ball game, in seconds. */
  best: number | null;
  /** The note with the clue is open. */
  note: boolean;
};

const START: Puzzle = {
  found: 0,
  lit: false,
  solved: false,
  best: null,
  note: false,
};
const KEY = "puzzle";

let state: Puzzle | undefined;
const listeners = new Set<() => void>();

function read(): Puzzle {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (Number.isInteger(saved?.found) && saved.found >= 0)
      return {
        ...START,
        found: Math.min(saved.found, LETTERS.length),
        lit: saved.lit === true,
        solved: saved.solved === true && saved.found >= LETTERS.length,
        best: Number.isFinite(saved.best) && saved.best > 0 ? saved.best : null,
      };
  } catch {
    // Storage can be blocked or hold something else; the puzzle starts over.
  }
  return START;
}

const current = () => (state ??= read());

function change(next: Partial<Puzzle>) {
  state = { ...current(), ...next };
  const { found, lit, solved, best } = state;
  try {
    localStorage.setItem(KEY, JSON.stringify({ found, lit, solved, best }));
  } catch {
    // The puzzle still works for this visit.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const usePuzzle = () =>
  useSyncExternalStore(subscribe, current, () => START);

/** Takes the letter of a step. Only the one the last clue led to counts. */
export function collect(step: number) {
  if (current().found === step) change({ found: step + 1, note: true });
}

export function themeSwitched() {
  const { found, lit } = current();
  if (found === STEP.contactScan && !lit) change({ lit: true });
}

export const showNote = (note: boolean) => change({ note });
/** Locks the robot again. The best time stays. */
export const startOver = () => change({ ...START, best: current().best });

/** Keeps a round's time if it is the best so far, and tells whether it is. */
export function keepTime(seconds: number) {
  const { best } = current();
  if (best !== null && best <= seconds) return false;
  change({ best: seconds });
  return true;
}

/** True, and solved, if the letters spell the word. */
export function tryWord(word: string) {
  if (word !== WORD) return false;
  change({ solved: true, note: false });
  return true;
}

export const clueOf = ({ found, lit }: Puzzle) =>
  found === STEP.contactScan && lit ? LIT_CLUE : CLUES[found];
