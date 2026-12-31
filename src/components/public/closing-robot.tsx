"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { BallGame } from "./ball-game";
import {
  clueOf,
  collect,
  LETTERS,
  startOver,
  STEP,
  tryWord,
  usePuzzle,
  WORD_CLUE,
} from "./puzzle-store";
import { LetterSlots } from "./puzzle-note";
import { Robot } from "./robot";
import type { RobotRemote } from "./robot-scene";

/** How long a wrong word stays before its letters go back. */
const WRONG_MS = 750;

/** The robot at the end of the page, with the lock the puzzle opens. */
export function ClosingRobot() {
  const puzzle = usePuzzle();
  const { found, solved } = puzzle;
  const remote = useRef<RobotRemote>(null);
  const driveButton = useRef<HTMLButtonElement>(null);
  const [driving, setDriving] = useState(false);
  const [justOpened, setJustOpened] = useState(false);
  const [missing, setMissing] = useState(false);

  function takeLetter() {
    remote.current?.spin();
    collect(STEP.closingRobot);
  }

  function opened() {
    remote.current?.spin();
    setJustOpened(true);
  }

  function startDriving() {
    setMissing(!remote.current);
    setDriving(Boolean(remote.current));
  }

  function stopDriving() {
    // The button can take the focus only once it is back.
    flushSync(() => setDriving(false));
    driveButton.current?.focus({ preventScroll: true });
  }

  return (
    <>
      <div
        id="robot-lock"
        role="group"
        aria-label="Robot lock"
        data-driving={driving || undefined}
        data-free={solved || undefined}
        className="robot-lock"
      >
        {solved ? (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <button
                ref={driveButton}
                type="button"
                autoFocus={justOpened}
                onClick={startDriving}
                className="rounded-full glass glass-violet px-6 py-3 font-semibold"
              >
                Drive the robot
              </button>
              <button
                type="button"
                onClick={() => {
                  setJustOpened(false);
                  startOver();
                }}
                className="rounded-full glass px-5 py-3 font-semibold"
              >
                Lock it again
              </button>
            </div>
            <p role="status" className="robot-lock-text">
              <span>
                {missing
                  ? "The 3D robot could not be shown in this browser."
                  : "LIDAR. The robot is open. It collects table tennis balls."}
              </span>
            </p>
          </>
        ) : found < LETTERS.length ? (
          <>
            <LetterSlots found={found} />
            <p className="robot-lock-text">
              {found === 0
                ? "This robot is locked. Five letters open it."
                : clueOf(puzzle)}
            </p>
          </>
        ) : (
          <WordLock onOpen={opened} />
        )}
      </div>

      {justOpened && (
        <div aria-hidden className="open-wave">
          <span />
          <span />
          <span />
        </div>
      )}
      <Robot className="contact-robot" leaves="up" free={solved} remote={remote} />
      {found === STEP.closingRobot && (
        <button
          type="button"
          onClick={takeLetter}
          aria-label="Tap the robot"
          className="contact-robot robot-touch"
        />
      )}
      {driving && <BallGame remote={remote} onStop={stopDriving} />}
    </>
  );
}

/** Puts the five letters in order, by clicking them or typing. */
function WordLock({ onOpen }: { onOpen: () => void }) {
  const [picked, setPicked] = useState<number[]>([]);
  const [wrong, setWrong] = useState(false);
  const [tried, setTried] = useState(false);

  useEffect(() => {
    if (!wrong) return;
    const timer = window.setTimeout(() => {
      setWrong(false);
      setPicked([]);
    }, WRONG_MS);
    return () => window.clearTimeout(timer);
  }, [wrong]);

  function pick(index: number) {
    if (wrong || picked.includes(index)) return;
    const next = [...picked, index];
    setPicked(next);
    if (next.length < LETTERS.length) return;
    if (tryWord(next.map((at) => LETTERS[at]).join(""))) return onOpen();
    setWrong(true);
    setTried(true);
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === "Backspace" && !wrong)
      return setPicked(picked.slice(0, -1));
    const index = LETTERS.findIndex((it) => it === event.key.toUpperCase());
    if (index >= 0) pick(index);
  }

  return (
    <div onKeyDown={onKeyDown}>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
        <div data-wrong={wrong || undefined} className="letter-slots">
          {LETTERS.map((_, place) => {
            const index = picked[place];
            return index === undefined ? (
              <span key={place} aria-hidden className="letter-slot" />
            ) : (
              <button
                key={place}
                type="button"
                data-filled
                onClick={() =>
                  !wrong && setPicked(picked.filter((it) => it !== index))
                }
                aria-label={`Take back ${LETTERS[index]}`}
                className="letter-slot"
              >
                {LETTERS[index]}
              </button>
            );
          })}
        </div>
        <div className="letter-slots">
          {LETTERS.map((letter, index) => (
            <button
              key={letter}
              type="button"
              aria-disabled={picked.includes(index)}
              onClick={() => pick(index)}
              aria-label={`Letter ${letter}`}
              className="letter-tile"
            >
              {letter}
            </button>
          ))}
        </div>
      </div>
      <p role="status" className="robot-lock-text">
        {tried ? "Not in that order. " : "Put the letters in order. "}
        {WORD_CLUE}
      </p>
    </div>
  );
}
