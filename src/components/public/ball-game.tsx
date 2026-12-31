"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { DrivePad } from "./drive-pad";
import { keepTime, usePuzzle } from "./puzzle-store";
import { DRIVE_SHRINK, FLOOR, type RobotPlace } from "./robot-floor";
import type { RobotRemote } from "./robot-scene";

const TOTAL = 10;
/** On the floor at the same time. */
const AT_ONCE = 3;
/** Smaller ones are hard to see on a phone. */
const SMALLEST = 20;

// Distances below are in heights of the robot.
const DROP_HEIGHT = 1.05;
const GRAVITY = 11;
const BOUNCE = 0.68;
/** From the robot's middle to the opening it takes balls in through. */
const MOUTH = 0.3;
const GRAB = 0.3;
const GRAB_SECONDS = 0.2;
/** A new ball lands at least this far from the robot and from other balls. */
const CLEAR = 0.95;
const APART = 0.55;

type Ball = {
  /** Place on the floor, from 0 at the parking place to 1 at the far end. */
  left: number;
  back: number;
  height: number;
  speed: number;
  /** Seconds since the robot took it, or null. */
  taken: number | null;
  /** Seconds until it drops. */
  wait: number;
};

const COLORS = [
  { color: "#ff9a4d", shade: "#c2500f" },
  { color: "#f6f3fb", shade: "#a99cc4" },
];

/** A free place on the floor, or the freest of some tries. */
function placeBall(robot: RobotPlace, others: Ball[]) {
  const { size, reach, depth } = robot;
  const distance = (x: number, y: number) =>
    Math.hypot(x, y / FLOOR) / size;
  let best = { left: 0.5, back: 0.5, room: -Infinity };
  for (let i = 0; i < 24; i++) {
    const left = Math.random();
    const back = Math.random();
    const x = -left * reach;
    const y = -back * depth;
    const room = Math.min(
      distance(x - robot.x, y - robot.y) - CLEAR,
      ...others.map(
        (it) => distance(x + it.left * reach, y + it.back * depth) - APART,
      ),
    );
    if (room > best.room) best = { left, back, room };
    if (room > 0) break;
  }
  return best;
}

/**
 * The game that comes with driving the robot: table tennis balls drop on the
 * floor, and it takes them in through the opening at its front, as the real
 * one does. The clock starts when it first moves.
 */
export function BallGame({
  remote,
  onStop,
}: {
  remote: RefObject<RobotRemote | null>;
  onStop: () => void;
}) {
  const layer = useRef<HTMLDivElement>(null);
  const clock = useRef<HTMLSpanElement>(null);
  const { best } = usePuzzle();
  const [round, setRound] = useState(0);
  const [started, setStarted] = useState(false);
  const [count, setCount] = useState(0);
  const [result, setResult] = useState<{
    seconds: number;
    isBest: boolean;
  } | null>(null);

  useEffect(() => {
    const root = layer.current;
    const robot = remote.current;
    if (!root || !robot) return;
    const spots = [...root.children] as HTMLElement[];
    const still = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const balls: (Ball | null)[] = spots.map(() => null);
    let dropped = 0;
    let collected = 0;
    let seconds = 0;
    let moving = false;
    let shownTime = "";
    let previous = 0;
    let request = 0;
    let start = robot.place();
    // After a round it may still be rolling, which is no start yet.
    let rolling = 0.4;

    const drop = (index: number, place: RobotPlace, wait: number) => {
      if (dropped === TOTAL) return;
      const others = balls.filter((it) => it !== null);
      const { left, back } = placeBall(place, others);
      const { color, shade } = COLORS[dropped % COLORS.length];
      spots[index].style.setProperty("--ball-color", color);
      spots[index].style.setProperty("--ball-shade", shade);
      dropped++;
      balls[index] = {
        left,
        back,
        height: still ? 0 : DROP_HEIGHT,
        speed: 0,
        taken: null,
        wait,
      };
    };
    balls.forEach((_, index) => drop(index, start, 0.25 + index * 0.18));

    const step = (now: number) => {
      const time = previous ? Math.min((now - previous) / 1000, 0.05) : 0;
      previous = now;
      const place = robot.place();
      const { size, reach, depth } = place;
      const mouth = {
        x: place.x + Math.sin(place.yaw) * MOUTH * size,
        y: place.y + Math.cos(place.yaw) * MOUTH * size * FLOOR,
      };
      root.style.setProperty("--ball", `${Math.max(SMALLEST, place.ball)}px`);

      if (rolling > 0) {
        const rolled = Math.hypot(place.x - start.x, place.y - start.y);
        rolling = time && rolled / time < 8 ? 0 : rolling - time;
        start = place;
      }
      if (!moving && Math.hypot(place.x - start.x, place.y - start.y) > 3) {
        moving = true;
        setStarted(true);
      }
      if (moving && collected < TOTAL) seconds += time;

      balls.forEach((ball, index) => {
        const spot = spots[index];
        if (!ball) return;
        if (ball.wait > 0) {
          ball.wait -= time;
          return;
        }
        let x = -ball.left * reach;
        let y = -ball.back * depth;

        if (ball.taken === null) {
          if (ball.height > 0 || ball.speed !== 0) {
            ball.speed -= GRAVITY * time;
            ball.height += ball.speed * time;
            if (ball.height <= 0) {
              ball.height = 0;
              ball.speed = ball.speed < -0.7 ? -ball.speed * BOUNCE : 0;
            }
          }
          const off = Math.min(
            Math.hypot(x - mouth.x, (y - mouth.y) / FLOOR),
            Math.hypot(x - place.x, (y - place.y) / FLOOR),
          );
          if (off < GRAB * size && ball.height < 0.3) {
            ball.taken = 0;
            collected++;
            setCount(collected);
            if (collected === TOTAL) {
              const rounded = Math.max(0.1, Math.round(seconds * 10) / 10);
              setResult({ seconds: rounded, isBest: keepTime(rounded) });
              robot.spin();
            }
          }
        } else {
          ball.taken += time;
          if (ball.taken >= GRAB_SECONDS) {
            balls[index] = null;
            spot.style.visibility = "hidden";
            drop(index, place, 0.3);
            return;
          }
        }

        // Taken in: it goes to the middle of the robot and disappears there.
        const inside = (ball.taken ?? 0) / GRAB_SECONDS;
        x += (place.x - x) * inside;
        y += (place.y - y) * inside;
        const scale = (1 + (y / size) * DRIVE_SHRINK) * (1 - inside * 0.5);
        spot.style.visibility = "visible";
        spot.style.zIndex = y > place.y + 1 ? "2" : "0";
        spot.style.opacity = (
          (1 - inside) *
          Math.min(1, (DROP_HEIGHT - ball.height) * 6 + 0.1)
        ).toFixed(2);
        spot.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${scale.toFixed(3)})`;
        (spot.firstElementChild as HTMLElement).style.transform =
          `translateY(${(-ball.height * size).toFixed(1)}px)`;
      });

      const text = seconds.toFixed(1);
      if (clock.current && text !== shownTime)
        clock.current.textContent = shownTime = text;
      request = requestAnimationFrame(step);
    };
    request = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(request);
      for (const spot of spots) spot.style.visibility = "hidden";
    };
  }, [remote, round]);

  function playAgain() {
    setRound(round + 1);
    setStarted(false);
    setCount(0);
    setResult(null);
  }

  return (
    <>
      <div ref={layer} aria-hidden className="ball-layer">
        {Array.from({ length: AT_ONCE }, (_, index) => (
          <div key={index} className="ball-spot">
            <span />
          </div>
        ))}
      </div>
      <DrivePad remote={remote} onStop={onStop}>
        {result ? (
          <>
            <p role="status" className="flex-1">
              {TOTAL} balls in {result.seconds.toFixed(1)} s.{" "}
              <span className="block text-accent-text">
                {result.isBest
                  ? "Your best time."
                  : `Best: ${best?.toFixed(1)} s`}
              </span>
            </p>
            <button
              type="button"
              onClick={(event) => {
                // This button goes away, so the keyboard goes on from the pad.
                event.currentTarget
                  .closest<HTMLElement>(".drive-pad")
                  ?.focus({ preventScroll: true });
                playAgain();
              }}
              className="min-h-11 rounded-full glass glass-violet px-4"
            >
              Play again
            </button>
          </>
        ) : started ? (
          <>
            <p role="status" className="flex-1 text-lg">
              {count} / {TOTAL}
              <span className="sr-only"> balls</span>
            </p>
            <p aria-hidden className="text-lg">
              <span ref={clock}>0.0</span> s
            </p>
          </>
        ) : (
          <p>
            Collect {TOTAL} balls
            <span className="font-medium text-muted [@media(hover:none)]:hidden">
              {" "}
              with the arrow keys
            </span>
          </p>
        )}
      </DrivePad>
    </>
  );
}
