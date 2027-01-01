import { MAX_FILE_BYTES } from "@/lib/files";

export type PreparedImage = {
  file: Blob;
  /** Shows the image before it is uploaded. */
  url: string;
  width: number;
  height: number;
  hasTransparency: boolean;
  /** Its strongest color, for the light on a card's edge. */
  color: string;
};

const LONGEST_SIDE = 2000;

/**
 * Makes an image ready for the site: no larger than the page needs, and drawn
 * anew, which leaves out what cameras add to a photo, such as the place.
 */
export async function prepareImage(file: File): Promise<PreparedImage> {
  const source = await createImageBitmap(file);
  const scale = Math.min(
    1,
    LONGEST_SIDE / Math.max(source.width, source.height),
  );
  const canvas = draw(source, source.width * scale, source.height * scale);
  const sample = draw(source, 48, 48);
  source.close();

  const { hasTransparency, color } = study(sample);
  let image = await encode(canvas, "image/webp");
  // Safari cannot write WebP and answers with a PNG, which is large for photos.
  if (image.type !== "image/webp" && !hasTransparency)
    image = await encode(canvas, "image/jpeg");
  if (image.size > MAX_FILE_BYTES) throw new Error("The image is too large");

  return {
    file: image,
    url: URL.createObjectURL(image),
    width: canvas.width,
    height: canvas.height,
    hasTransparency,
    color,
  };
}

function draw(source: ImageBitmap, width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser cannot draw the image");
  context.imageSmoothingQuality = "high";
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function encode(canvas: HTMLCanvasElement, type: string) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("Writing the image failed")),
      type,
      0.9,
    ),
  );
}

function study(sample: HTMLCanvasElement) {
  const { data } = sample
    .getContext("2d")!
    .getImageData(0, 0, sample.width, sample.height);
  let hasTransparency = false;
  const sum = [0, 0, 0];
  let weights = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 250) hasTransparency = true;
    const pixel = [data[i], data[i + 1], data[i + 2]];
    const strongest = Math.max(...pixel);
    // Vivid pixels count far more than gray ones.
    const weight =
      ((strongest - Math.min(...pixel)) / 255) ** 2 * (data[i + 3] / 255);
    pixel.forEach((value, channel) => (sum[channel] += value * weight));
    weights += weight;
  }
  if (weights < 1) return { hasTransparency, color: "#b79cff" };
  // As bright as a light has to be.
  const brightest = Math.max(...sum);
  const color = sum
    .map((value) =>
      Math.round((value / brightest) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
  return { hasTransparency, color: `#${color}` };
}
