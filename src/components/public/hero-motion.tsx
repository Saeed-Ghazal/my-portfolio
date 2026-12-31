"use client";

import { Pause, Play } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { placeRings } from "./scan-circles";

const MotionContext = createContext({
  paused: false,
  toggle: () => {},
  robotArrived: () => {},
});

/** True once the visitor stops the hero's motion. */
/** Tells the hero that its robot has driven in. Does nothing elsewhere. */
export function useRobotArrival() {
  return useContext(MotionContext).robotArrived;
}

export function useMotionPaused() {
  return useContext(MotionContext).paused;
}

const SWEEP_SECONDS = 7;
const TURN = Math.PI * 2;
type ScanPoint = {
  x: number;
  y: number;
  size: number;
  depth: number;
  azimuth: number;
  /** Distance from the robot, along the ring's wide side. */
  radius: number;
  /** Its light without the pointer: less the farther it is from the robot,
      and none for the rings in between. */
  light: number;
};
/** Points this close to the pointer rise, as if the scan met an obstacle. */
const LIFT_RADIUS = 130;
const LIFT_HEIGHT = 26;
/** One wave runs out over the rings when the robot has driven in. */
const WAVE_SECONDS = 2.2;
const WAVE_WIDTH = 150;
const WAVE_HEIGHT = 12;
/** The rings' light before the wave reaches them. */
const UNLIT = 0.35;
/** Points are drawn in groups of equal opacity to limit canvas state changes. */
const SHADES = 12;

/** Hero section with a drifting gradient, a LiDAR scan and pointer parallax. */
export function HeroStage({ children }: { children: ReactNode }) {
  const [paused, setPaused] = useState(false);
  const stage = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  // Lets the button stop the loop without rebuilding it, so resuming carries on
  // from the exact frame it stopped at.
  const setLoopPaused = useRef<(value: boolean) => void>(null);

  const startWave = useRef<() => void>(null);
  const robotArrived = useCallback(() => startWave.current?.(), []);

  useEffect(() => {
    setLoopPaused.current?.(paused);
  }, [paused]);

  useEffect(() => {
    const hero = stage.current;
    const surface = canvas.current;
    const context = surface?.getContext("2d");
    if (!hero || !surface || !context) return;

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const hasMouse = window.matchMedia("(hover: hover)").matches;

    let points: ScanPoint[] = [];
    let width = 0;
    let height = 0;
    let request = 0;
    let previous = 0;
    let visible = true;
    let stopped = false;
    let sweep = Math.PI;
    // How far the wave has run, from 0 to 1. It waits at 0 for the robot.
    let wave = reduced ? 1 : 0;
    let waving = false;
    let reach = 0;
    let waveWidth = WAVE_WIDTH;
    let color = getComputedStyle(surface).color;
    // Pointer position in pixels, and the parallax offset from -1 to 1.
    let pointer: { x: number; y: number } | null = null;
    const probe = { x: 0, y: 0, strength: 0 };
    const offset = { x: 0, y: 0 };

    const draw = () => {
      // Quick at the robot, slower and lower the farther it gets.
      const front = (1 - Math.pow(1 - wave, 1.7)) * (reach + waveWidth * 2);
      const crest = waving ? 1 - wave * 0.55 : 0;
      const shades: number[][] = Array.from({ length: SHADES + 1 }, () => []);
      for (const point of points) {
        let x = point.x - offset.x * 9 * point.depth;
        let y = point.y - offset.y * 5 * point.depth;
        // Bright where the beam just passed, fading until it comes round again.
        const age = (((sweep - point.azimuth) % TURN) + TURN) % TURN;
        let alpha =
          (reduced ? 0.5 : 0.3 + 0.7 * Math.exp(-age * 1.15)) * point.light;
        if (wave < 1) {
          const behind = (front - point.radius) / waveWidth;
          alpha *= UNLIT + (1 - UNLIT) * Math.min(1, Math.max(0, behind));
          const rise = crest * Math.exp(-((behind - 1) ** 2) * 2.5);
          alpha += rise * 0.75;
          y -= rise * WAVE_HEIGHT * point.depth;
        }
        if (probe.strength > 0.01) {
          const near = 1 - Math.hypot(x - probe.x, y - probe.y) / LIFT_RADIUS;
          if (near > 0) {
            const lift = near * near * probe.strength;
            y -= lift * LIFT_HEIGHT;
            alpha += lift * 0.6 + near * probe.strength * 0.4;
          }
        }
        if (alpha < 0.03) continue;
        x -= point.size / 2;
        y -= point.size / 2;
        shades[Math.min(SHADES, Math.round(alpha * SHADES))].push(
          x,
          y,
          point.size,
        );
      }
      context.clearRect(0, 0, width, height);
      context.fillStyle = color;
      shades.forEach((shade, index) => {
        context.globalAlpha = index / SHADES;
        for (let i = 0; i < shade.length; i += 3)
          context.fillRect(shade[i], shade[i + 1], shade[i + 2], shade[i + 2]);
      });
      context.globalAlpha = 1;
    };

    const move = (frames: number) => {
      sweep = (sweep + (frames / 60 / SWEEP_SECONDS) * TURN) % TURN;
      if (waving) wave = Math.min(1, wave + frames / 60 / WAVE_SECONDS);
      if (wave === 1) waving = false;

      const targetX = pointer ? (pointer.x / width) * 2 - 1 : 0;
      const targetY = pointer ? (pointer.y / height) * 2 - 1 : 0;
      const ease = 1 - Math.pow(0.94, frames);
      offset.x += (targetX - offset.x) * ease;
      offset.y += (targetY - offset.y) * ease;
      hero.style.setProperty("--mx", offset.x.toFixed(4));
      hero.style.setProperty("--my", offset.y.toFixed(4));

      const follow = 1 - Math.pow(0.82, frames);
      if (pointer) {
        // Appears under the pointer instead of sliding in from where it left.
        const jump = probe.strength < 0.02 ? 1 : follow;
        probe.x += (pointer.x - probe.x) * jump;
        probe.y += (pointer.y - probe.y) * jump;
      }
      probe.strength += ((pointer ? 1 : 0) - probe.strength) * ease;
    };

    const step = (now: number) => {
      // Frame-rate independent; capped so a stalled tab does not jump.
      const frames = previous ? Math.min((now - previous) / 16.7, 3) : 1;
      previous = now;
      move(frames);
      draw();
      request = requestAnimationFrame(step);
    };

    startWave.current = () => {
      waving = wave < 1;
    };

    const sync = () => {
      const run = !reduced && !stopped && visible && !document.hidden;
      hero.toggleAttribute("data-still", !run);
      if (run && !request) {
        previous = 0;
        request = requestAnimationFrame(step);
      } else if (!run && request) {
        cancelAnimationFrame(request);
        request = 0;
      }
    };
    setLoopPaused.current = (value) => {
      stopped = value;
      sync();
    };

    const resize = () => {
      const nextWidth = hero.clientWidth;
      const nextHeight = hero.clientHeight;
      if (nextWidth === width && nextHeight === height) return;
      width = nextWidth;
      height = nextHeight;
      // Points keep their proportion where the whole page scales up.
      const unit =
        parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
      const density = Math.min(window.devicePixelRatio || 1, 2);
      surface.width = width * density;
      surface.height = height * density;
      context.setTransform(density, 0, 0, density, 0, 0);

      // The scan spreads out from under the robot's wheels.
      const robot = hero
        .querySelector("[data-robot-slot]")
        ?.getBoundingClientRect();
      const frame = hero.getBoundingClientRect();
      const base = robot
        ? {
            x: robot.left + robot.width / 2 - frame.left,
            y: robot.bottom - frame.top,
          }
        : { x: width * 0.8, y: height * 0.7 };
      points = placeRings({
        center: base,
        width,
        height,
        gap: [17, 38],
        spacing: 14,
        unit,
        margin: 24,
      }).map(({ x, y, radius, angle, ring }) => {
        // Nearer to the viewer toward the bottom: larger, and moving more.
        const depth = Math.max(0.5, 1 + ((y - base.y) / height) * 0.7);
        return {
          x,
          y,
          depth,
          azimuth: angle,
          radius,
          size: (1.1 + depth * 1.1) * unit,
          light: ring % 2 ? 0 : 0.55 + 0.45 * Math.exp(-radius / (620 * unit)),
        };
      });
      reach = points.reduce((most, { radius }) => Math.max(most, radius), 0);
      waveWidth = WAVE_WIDTH * unit;
      draw();
    };

    const onMove = (event: PointerEvent) => {
      const rect = hero.getBoundingClientRect();
      pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };
    const onLeave = () => {
      pointer = null;
    };

    const resizeObserver = new ResizeObserver(resize);
    const themeObserver = new MutationObserver(() => {
      color = getComputedStyle(surface).color;
      draw();
    });
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });

    resize();
    sync();
    resizeObserver.observe(hero);
    visibilityObserver.observe(hero);
    themeObserver.observe(document.documentElement, {
      attributeFilter: ["data-theme"],
    });
    document.addEventListener("visibilitychange", sync);
    if (hasMouse && !reduced) {
      hero.addEventListener("pointermove", onMove);
      hero.addEventListener("pointerleave", onLeave);
    }

    return () => {
      cancelAnimationFrame(request);
      setLoopPaused.current = null;
      startWave.current = null;
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      themeObserver.disconnect();
      document.removeEventListener("visibilitychange", sync);
      hero.removeEventListener("pointermove", onMove);
      hero.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <MotionContext
      value={{
        paused,
        toggle: () => setPaused((value) => !value),
        robotArrived,
      }}
    >
      <section ref={stage} id="top" className="hero on-violet">
        <div aria-hidden className="hero-glow">
          <span />
          <span />
          <span />
        </div>
        <canvas ref={canvas} aria-hidden className="hero-scan" />
        {children}
      </section>
    </MotionContext>
  );
}

export function MotionToggle() {
  const { paused, toggle } = useContext(MotionContext);
  const Icon = paused ? Play : Pause;

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={paused ? "Play background motion" : "Pause background motion"}
      className="grid size-11 shrink-0 place-items-center rounded-full glass motion-reduce:hidden"
    >
      <Icon aria-hidden className="size-4" />
    </button>
  );
}
