"use client";

import { useEffect, useRef } from "react";
import type { PortraitLayers } from "./portrait-light-layers";

/**
 * Width the light is worked out at, close to the photo's own. A responsive
 * image reports its layout size as its natural size, so that is no guide.
 */
const WIDTH = 900;

/**
 * The page's light on the portrait: violet edges, and some violet in the
 * clothes. Sits over the photo in the same layer. Decorative; without scripts
 * the plain photo stays.
 */
export function PortraitLight() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = root.current;
    const photo = element?.parentElement?.querySelector("img");
    if (!element || !photo) return;
    let worker: Worker | undefined;

    const show = ({ data: layers }: MessageEvent<PortraitLayers>) => {
      for (const surface of element.querySelectorAll("canvas")) {
        const layer = layers[surface.dataset.layer as keyof PortraitLayers];
        surface.width = layer.width;
        surface.height = layer.height;
        surface.getContext("2d")?.putImageData(layer, 0, 0);
      }
      element.dataset.ready = "";
      worker?.terminate();
    };

    const light = () => {
      if (!photo.naturalWidth) return;
      const reader = document.createElement("canvas");
      reader.width = WIDTH;
      reader.height = Math.round(
        (WIDTH * photo.naturalHeight) / photo.naturalWidth,
      );
      const context = reader.getContext("2d", { willReadFrequently: true });
      if (!context) return;
      context.drawImage(photo, 0, 0, reader.width, reader.height);
      const pixels = context.getImageData(0, 0, reader.width, reader.height);

      worker = new Worker(
        new URL("./portrait-light-worker.ts", import.meta.url),
      );
      worker.onmessage = show;
      worker.postMessage(pixels, [pixels.data.buffer]);
    };

    if (photo.complete) light();
    else photo.addEventListener("load", light, { once: true });
    return () => {
      photo.removeEventListener("load", light);
      worker?.terminate();
    };
  }, []);

  return (
    <div ref={root} aria-hidden className="portrait-light">
      <canvas data-layer="tint" />
      <canvas data-layer="left" />
      <canvas data-layer="right" />
    </div>
  );
}
