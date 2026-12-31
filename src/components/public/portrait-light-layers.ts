/**
 * Lights a cut-out portrait with the hero's colors. Everything is worked out
 * from the photo's own transparency, so a new photo is lit the same way.
 */

export type PortraitLayers = {
  /** The photo's dark clothes and hair with some of the page's violet. */
  tint: ImageData;
  /** Violet light on the edges facing the robot. */
  right: ImageData;
  /** A weaker, pinker light on the other side. */
  left: ImageData;
};

type Vector = [x: number, y: number];
type Color = [red: number, green: number, blue: number];

// Unit vectors towards the lights; y points down.
const TO_RIGHT: Vector = [0.86, -0.51];
const TO_LEFT: Vector = [-0.9, -0.44];

const VIOLET: Color = [172, 98, 255];
const ORCHID: Color = [204, 96, 255];
/** Color of the highlights. */
const PALE: Color = [226, 196, 255];

const clamp = (value: number) => Math.min(1, Math.max(0, value));

const smooth = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};

/** One box blur along rows or columns, repeating the outermost value. */
function blurLines(
  source: Float32Array,
  target: Float32Array,
  lines: number,
  length: number,
  lineStep: number,
  step: number,
  radius: number,
) {
  const size = radius * 2 + 1;
  for (let line = 0; line < lines; line++) {
    const start = line * lineStep;
    const end = start + (length - 1) * step;
    let sum = source[start] * (radius + 1);
    for (let i = 1; i <= radius; i++)
      sum += source[Math.min(start + i * step, end)];
    for (let i = 0; i < length; i++) {
      const at = start + i * step;
      target[at] = sum / size;
      sum +=
        source[Math.min(at + (radius + 1) * step, end)] -
        source[Math.max(at - radius * step, start)];
    }
  }
}

/** Two box passes each way, close enough to a gaussian. */
function blur(
  source: Float32Array,
  width: number,
  height: number,
  radius: number,
) {
  const result = new Float32Array(source);
  const spare = new Float32Array(source.length);
  for (let pass = 0; pass < 2; pass++) {
    blurLines(result, spare, height, width, width, 1, radius);
    blurLines(spare, result, width, height, 1, width, radius);
  }
  return result;
}

export function lightPortrait(photo: ImageData): PortraitLayers {
  const { data, width, height } = photo;
  const count = width * height;
  const alpha = new Float32Array(count);
  const light = new Float32Array(count);
  const warm = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const r = data[i * 4] / 255;
    const g = data[i * 4 + 1] / 255;
    const b = data[i * 4 + 2] / 255;
    const a = data[i * 4 + 3] / 255;
    alpha[i] = a;
    light[i] = r * 0.3 + g * 0.59 + b * 0.11;
    warm[i] = a * smooth(0.07, 0.17, r - b);
  }

  const near = blur(alpha, width, height, Math.round(width * 0.009));
  const far = blur(alpha, width, height, Math.round(width * 0.034));
  // Skin keeps its own color, including the beard and lips between.
  const skin = blur(warm, width, height, Math.round(width * 0.014));

  const layers = {
    tint: new ImageData(width, height),
    right: new ImageData(width, height),
    left: new ImageData(width, height),
  };

  /** How strongly an edge of the blurred outline turns towards a light. */
  const facing = (outline: Float32Array, i: number, [lx, ly]: Vector) => {
    const x = i % width;
    const dx = outline[x < width - 1 ? i + 1 : i] - outline[x ? i - 1 : i];
    const dy =
      outline[i + width < count ? i + width : i] -
      outline[i >= width ? i - width : i];
    const length = Math.hypot(dx, dy);
    return length < 1e-5 ? 0 : clamp(-(dx * lx + dy * ly) / length);
  };

  const paint = (
    target: ImageData,
    i: number,
    color: Color,
    amount: number,
  ) => {
    // Threads and strands that were already bright become the highlights.
    const heat = 0.75 * smooth(0.16, 0.5, light[i]);
    for (let c = 0; c < 3; c++)
      target.data[i * 4 + c] = color[c] + (PALE[c] - color[c]) * heat;
    target.data[i * 4 + 3] = amount * 255;
  };

  for (let i = 0; i < count; i++) {
    const a = alpha[i];
    if (a < 0.02) continue;
    const face = clamp(skin[i] * 1.8);

    // A thin bright line on the outline and a softer glow behind it.
    const line = clamp((1 - near[i]) * 1.9) ** 1.4;
    const glow = clamp((1 - far[i]) * 1.7) ** 1.8;
    if (line > 0.01 || glow > 0.01) {
      // Threads and curls catch the light, the gaps between them do not.
      const surface = Math.min(1.6, 0.36 + light[i] * 3.2);
      // The cut-out's half-clear outer pixels would turn into a hard outline.
      const strength = smooth(0.12, 0.95, a) * surface * (1 - face * 0.68);
      // Levels off, so the photo always shows through.
      const edge = (to: Vector) =>
        0.78 *
        (1 -
          Math.exp(
            -strength *
              (line * 0.5 * facing(near, i, to) +
                glow * 1.5 * facing(far, i, to)),
          ));
      paint(layers.right, i, VIOLET, edge(TO_RIGHT));
      paint(layers.left, i, ORCHID, edge(TO_LEFT));
    }

    const depth = 0.22 + 0.5 * smooth(0.35, 1, i / count);
    const base = light[i] * 255;
    layers.tint.data[i * 4] = base * 0.98 + 10;
    layers.tint.data[i * 4 + 1] = base * 0.76 + 2;
    layers.tint.data[i * 4 + 2] = base * 1.42 + 24;
    layers.tint.data[i * 4 + 3] = a * depth * (1 - face) * 255;
  }
  return layers;
}
