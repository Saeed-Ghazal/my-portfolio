"use client";

import type { PointerEvent, ReactNode } from "react";

function followPointer(event: PointerEvent) {
  const card = (event.target as Element).closest<HTMLElement>(".glass-card");
  if (!card) return;
  const rect = card.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  card.style.setProperty("--px", `${x}px`);
  card.style.setProperty("--py", `${y}px`);
  card.style.setProperty("--tilt-x", ((x / rect.width) * 2 - 1).toFixed(3));
  card.style.setProperty("--tilt-y", ((y / rect.height) * 2 - 1).toFixed(3));
}

/** Turns any glass card inside it, and the light on its edge, to the pointer. */
export function ShineArea({ children }: { children: ReactNode }) {
  return <div onPointerMove={followPointer}>{children}</div>;
}
