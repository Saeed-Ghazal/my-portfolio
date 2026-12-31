"use client";

import { useEffect, useRef } from "react";
import { placeRings } from "./scan-circles";
import { ScanRings } from "./scan-rings";

/** `rest` is the light without the pointer: none for the rings in between. */
type Point = { x: number; y: number; rest: number; lit: number };
type Area = { left: number; top: number; right: number; bottom: number };

/** Points are drawn in groups of equal opacity: one path for each. */
const SHADES = [0.06, 0.12, 0.2, 0.3, 0.42];
/** Points this close to the pointer light up and rise, as in the hero. */
const REACH = 170;
const LIFT = 24;
const CANVAS_SIZE = (REACH + LIFT + 8) * 2;
const POINT_SIZE = 2;
/** What is left of a point's light behind text. */
const BEHIND_TEXT = 0.35;

/** An element's place in the section, before any scroll-driven transform. */
function areaOf(element: HTMLElement, section: HTMLElement, margin: number) {
  let left = 0;
  let top = 0;
  let node: HTMLElement | null = element;
  while (node && node !== section) {
    left += node.offsetLeft;
    top += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return {
    left: left - margin,
    top: top - margin,
    right: left + element.offsetWidth + margin,
    bottom: top + element.offsetHeight + margin,
  };
}

const inside = (areas: Area[], x: number, y: number) =>
  areas.some((a) => x > a.left && x < a.right && y > a.top && y < a.bottom);

/** Rings of points around the section's sensor, over all of its background. */
function placePoints(section: HTMLElement, sensor: HTMLElement): Point[] {
  const width = section.clientWidth;
  const height = section.clientHeight;
  const place = areaOf(sensor, section, 0);
  const centerX = (place.left + place.right) / 2;
  const centerY = (place.top + place.bottom) / 2;
  // Cards are left out: they cover the points themselves, wherever they are
  // while they move into place.
  const all = (selector: string, margin: number) =>
    [...section.querySelectorAll<HTMLElement>(selector)]
      .filter((element) => !element.closest(".glass-card, .certificate"))
      .map((element) => areaOf(element, section, margin));
  const fields = all("input, textarea", 0);
  const text = all("h2, p, label, li a, .cad-drawing", 10);

  const points: Point[] = [];
  const center = { x: centerX, y: centerY };
  for (const { x, y, radius, ring } of placeRings({
    center,
    width,
    height,
    gap: [18, 37],
  })) {
    if (inside(fields, x, y)) continue;
    const fade = Math.exp(-radius / 620);
    const share = inside(text, x, y) ? BEHIND_TEXT : 1;
    points.push({
      x,
      y,
      // Every other ring only comes out where the pointer is.
      rest: ring % 2 ? 0 : (0.12 + 0.3 * fade) * share,
      lit: (0.7 + 0.25 * fade) * share,
    });
  }
  return points;
}

/**
 * The hero's scan, carried on quietly behind a plain section. The points rest
 * until the pointer comes near; then they light up and rise, and a soft light
 * follows it. Nothing moves on its own, and drawing stops with the pointer.
 * Touch screens get the still rings instead. `className` places the rings; the
 * section can also hold its own. Decorative.
 */
export function ScanField({ className }: { className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const field = useRef<SVGSVGElement>(null);
  const light = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const section = root.current?.closest("section");
    const sensor = section?.querySelector<HTMLElement>(".scan-rings");
    const lightEl = light.current;
    const surface = canvas.current;
    const context = surface?.getContext("2d");
    if (!section || !sensor || !lightEl || !surface || !context) return;
    if (!window.matchMedia("(hover: hover)").matches) return;

    let points: Point[] = [];
    let width = 0;
    let height = 0;
    const layOut = () => {
      if (section.clientWidth === width && section.clientHeight === height)
        return;
      width = section.clientWidth;
      height = section.clientHeight;
      points = placePoints(section, sensor);
      const paths = SHADES.map(() => "");
      for (const { x, y, rest } of points) {
        if (!rest) continue;
        const above = SHADES.findIndex((shade) => shade >= rest);
        const shade = above < 0 ? SHADES.length - 1 : above;
        paths[shade] += `M${x.toFixed(1)} ${y.toFixed(1)}h0`;
      }
      field.current
        ?.querySelectorAll("path")
        .forEach((path, index) => path.setAttribute("d", paths[index]));
    };
    const resizeObserver = new ResizeObserver(layOut);
    resizeObserver.observe(section);

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return () => resizeObserver.disconnect();

    // The pointer in the window, so scrolling under a resting one counts too.
    let pointer: { x: number; y: number } | null = null;
    const probe = { x: 0, y: 0, strength: 0 };
    let request = 0;
    let previous = 0;

    const draw = () => {
      lightEl.style.transform = `translate(${probe.x}px, ${probe.y}px)`;
      lightEl.style.opacity = probe.strength.toFixed(3);
      context.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
      const originX = probe.x - CANVAS_SIZE / 2;
      const originY = probe.y - CANVAS_SIZE / 2;
      for (const point of points) {
        const offX = point.x - probe.x;
        const offY = point.y - probe.y;
        if (Math.abs(offX) > REACH || Math.abs(offY) > REACH) continue;
        const near = 1 - Math.hypot(offX, offY) / REACH;
        if (near <= 0) continue;
        const lift = near * near * probe.strength;
        context.globalAlpha = point.lit * Math.min(1, near * 1.5);
        const size = POINT_SIZE + near * 1.8;
        context.beginPath();
        context.arc(
          point.x - originX,
          point.y - originY - lift * LIFT,
          size / 2,
          0,
          Math.PI * 2,
        );
        context.fill();
      }
    };

    const step = (now: number) => {
      const frames = previous ? Math.min((now - previous) / 16.7, 3) : 1;
      previous = now;
      let distance = 0;
      if (pointer) {
        const frame = section.getBoundingClientRect();
        const x = pointer.x - frame.left;
        const y = pointer.y - frame.top;
        // Appears under the pointer instead of sliding in from where it left.
        const follow = probe.strength < 0.02 ? 1 : 1 - Math.pow(0.84, frames);
        probe.x += (x - probe.x) * follow;
        probe.y += (y - probe.y) * follow;
        distance = Math.hypot(x - probe.x, y - probe.y);
      }
      const goal = pointer ? 1 : 0;
      probe.strength += (goal - probe.strength) * (1 - Math.pow(0.92, frames));
      const settled = distance < 0.3 && Math.abs(goal - probe.strength) < 0.01;
      if (settled) probe.strength = goal;
      draw();
      request = settled ? 0 : requestAnimationFrame(step);
    };
    const wake = () => {
      if (request) return;
      const density = Math.min(window.devicePixelRatio || 1, 2);
      if (surface.width !== CANVAS_SIZE * density) {
        surface.width = CANVAS_SIZE * density;
        surface.height = CANVAS_SIZE * density;
      }
      context.setTransform(density, 0, 0, density, 0, 0);
      context.fillStyle = getComputedStyle(surface).color;
      previous = 0;
      request = requestAnimationFrame(step);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      pointer = { x: event.clientX, y: event.clientY };
      wake();
    };
    const onLeave = () => {
      pointer = null;
      wake();
    };
    const onScroll = () => {
      if (pointer) wake();
    };
    section.addEventListener("pointermove", onMove);
    section.addEventListener("pointerleave", onLeave);
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(request);
      resizeObserver.disconnect();
      section.removeEventListener("pointermove", onMove);
      section.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <div ref={root} aria-hidden className="scan-field">
      {className && <ScanRings className={className} />}
      <svg
        ref={field}
        className="scan-points"
        fill="none"
        stroke="currentColor"
        strokeWidth={POINT_SIZE}
        strokeLinecap="round"
      >
        {SHADES.map((shade) => (
          <path key={shade} opacity={shade} />
        ))}
      </svg>
      <div ref={light} className="scan-light">
        <canvas
          ref={canvas}
          style={{ width: CANVAS_SIZE, height: CANVAS_SIZE }}
        />
      </div>
    </div>
  );
}
