import { lightPortrait } from "./portrait-light-layers";

/** Works out the portrait's light away from the page's own thread. */
self.onmessage = (event: MessageEvent<ImageData>) => {
  const layers = lightPortrait(event.data);
  self.postMessage(layers, {
    transfer: Object.values(layers).map((layer) => layer.data.buffer),
  });
};
