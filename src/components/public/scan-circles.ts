/**
 * The scan the A-21 draws on the floor: rings of points around a sensor, seen
 * from above at an angle. The rings run on past every edge, so there is no
 * place where the scan starts or stops.
 */

export type RingPoint = {
  x: number;
  y: number;
  /** Distance from the sensor, along the ring's wide side. */
  radius: number;
  /** Direction from the sensor, from 0 to a full turn, clockwise on screen. */
  angle: number;
  /** Which ring it is on, from the sensor outward. */
  ring: number;
};

type Options = {
  center: { x: number; y: number };
  width: number;
  height: number;
  /** Space between two rings: at the sensor, and the most it grows to. */
  gap: [near: number, far: number];
  /** The most room between two points of one ring. */
  spacing?: number;
  /** Scales every distance, where the whole page is scaled up. */
  unit?: number;
  /** How far past the edges points are still placed. */
  margin?: number;
};

/** How much flatter than wide the rings are. */
const FLATTEN = 2.2;
const TURN = Math.PI * 2;
/** Turns each ring against the last, so their points never line up. */
const TWIST = 2.4;

/** The length walked along a ring for each radian, at radius 1. */
const speed = (angle: number) =>
  Math.hypot(Math.sin(angle), Math.cos(angle) / FLATTEN);

const PERIMETER = (() => {
  let sum = 0;
  for (let i = 0; i < 360; i++) sum += speed((i / 360) * TURN);
  return (sum / 360) * TURN;
})();

export function placeRings({
  center,
  width,
  height,
  gap: [near, far],
  spacing: loose = 19,
  unit = 1,
  margin = 0,
}: Options): RingPoint[] {
  const reach = Math.hypot(
    Math.max(center.x, width - center.x) + margin,
    (Math.max(center.y, height - center.y) + margin) * FLATTEN,
  );
  const points: RingPoint[] = [];
  let gap = near * unit;
  for (
    let radius = 44 * unit, ring = 0;
    radius < reach;
    radius += gap, ring++
  ) {
    gap = Math.min(far * unit, gap * 1.045);
    // A whole number of equal steps, so the ring closes without a seam.
    const spacing = Math.min(loose * unit, 10 * unit + radius / 90);
    const count = Math.round((radius * PERIMETER) / spacing);
    const step = PERIMETER / count;
    let angle = (ring * TWIST) % TURN;
    for (let i = 0; i < count; i++) {
      const x = center.x + Math.cos(angle) * radius;
      const y = center.y + (Math.sin(angle) * radius) / FLATTEN;
      if (
        x > -margin &&
        x < width + margin &&
        y > -margin &&
        y < height + margin
      )
        points.push({ x, y, radius, angle: angle % TURN, ring });
      // Measured halfway along the step, which keeps the steps equal.
      angle += step / speed(angle + step / speed(angle) / 2);
    }
  }
  return points;
}
