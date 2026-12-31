"use client";

import { useEffect, useRef } from "react";

type Edges = { left: number; top: number; right: number; bottom: number };

/** Half the frame's size while it only follows the pointer. */
const LOOSE = 20;
/** Room between the frame and what it holds. */
const ROOM = 5;
/** How far the corners close in while the button is down. */
const SQUEEZE = 5;
/** Targets may still move after the last event: they lift, tilt or scroll. */
const WATCH_MS = 700;

/** Nothing to aim at here: the frame steps aside for reading and typing. */
const QUIET = "p, h1, h2, h3, label, input, textarea, dialog";

/** Cards whose link covers them whole. */
const CARDS = ".project-card, .certificate";

/** What the frame closes around, or null. */
function targetOf(element: Element | null) {
  const control = element?.closest("a, button");
  if (!control || control.closest("dialog")) return null;
  return control.closest(CARDS) ?? control;
}

/**
 * The tracking frame, on the visitor's pointer. It trails the arrow, which
 * stays as it is, and closes around whatever can be clicked. Only for a mouse,
 * and not with reduced motion. Decorative.
 */
export function CursorFrame() {
  const frame = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = frame.current;
    if (!root) return;
    const suits = window.matchMedia(
      "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    );
    const corners = [...root.children] as HTMLElement[];

    const pointer = { x: 0, y: 0 };
    let edges: Edges | null = null;
    let target: Element | null = null;
    let shown = false;
    let pressed = false;
    let squeeze = 0;
    let request = 0;
    let previous = 0;
    let watchUntil = 0;

    const goal = (): Edges => {
      if (target?.isConnected) {
        const box = target.getBoundingClientRect();
        if (box.width)
          return {
            left: box.left - ROOM,
            top: box.top - ROOM,
            right: box.right + ROOM,
            bottom: box.bottom + ROOM,
          };
      }
      // A little below the tip, so the arrow sits in the middle.
      const x = pointer.x + 4;
      const y = pointer.y + 6;
      return {
        left: x - LOOSE,
        top: y - LOOSE,
        right: x + LOOSE,
        bottom: y + LOOSE,
      };
    };

    const step = (now: number) => {
      const frames = previous ? Math.min((now - previous) / 16.7, 3) : 1;
      previous = now;
      const next = goal();
      // Opens wide where the pointer comes in, then closes on it.
      edges ??= {
        left: next.left - 16,
        top: next.top - 16,
        right: next.right + 16,
        bottom: next.bottom + 16,
      };
      const follow = 1 - Math.pow(0.74, frames);
      let distance = 0;
      for (const side of ["left", "top", "right", "bottom"] as const) {
        const rest = next[side] - edges[side];
        edges[side] += rest * follow;
        distance = Math.max(distance, Math.abs(rest));
      }
      const wanted = pressed ? SQUEEZE : 0;
      squeeze += (wanted - squeeze) * (1 - Math.pow(0.6, frames));

      const left = edges.left + squeeze;
      const top = edges.top + squeeze;
      const right = edges.right - squeeze;
      const bottom = edges.bottom - squeeze;
      const places = [
        [left, top],
        [right, top],
        [right, bottom],
        [left, bottom],
      ];
      corners.forEach((corner, index) => {
        const [x, y] = places[index];
        corner.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
      });

      const settled =
        distance < 0.1 && Math.abs(wanted - squeeze) < 0.05 && now > watchUntil;
      request = settled ? 0 : requestAnimationFrame(step);
    };
    const wake = () => {
      watchUntil = performance.now() + WATCH_MS;
      if (request) return;
      previous = 0;
      request = requestAnimationFrame(step);
    };

    const show = (value: boolean) => {
      if (value === shown) return;
      shown = value;
      root.toggleAttribute("data-shown", value);
    };
    const aim = (element: Element | null) => {
      target = targetOf(element);
      root.toggleAttribute("data-locked", target !== null);
      root.toggleAttribute("data-card", Boolean(target?.matches(CARDS)));
      root.toggleAttribute(
        "data-header",
        Boolean(element?.closest(".site-header")),
      );
      show(target !== null || !element?.closest(QUIET));
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !suits.matches) return hide();
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      aim(event.target instanceof Element ? event.target : null);
      wake();
    };
    // The page moves under a resting pointer, which then points at something
    // else.
    const onScroll = () => {
      if (!edges) return;
      aim(document.elementFromPoint(pointer.x, pointer.y));
      wake();
    };
    const hide = () => {
      show(false);
      target = null;
      edges = null;
      cancelAnimationFrame(request);
      request = 0;
    };
    const onDown = () => {
      pressed = true;
      if (edges) wake();
    };
    const onUp = () => {
      pressed = false;
      if (edges) wake();
    };

    const page = document.documentElement;
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    page.addEventListener("pointerleave", hide);
    suits.addEventListener("change", hide);

    return () => {
      cancelAnimationFrame(request);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      page.removeEventListener("pointerleave", hide);
      suits.removeEventListener("change", hide);
    };
  }, []);

  return (
    <div ref={frame} aria-hidden className="cursor-frame">
      <span />
      <span />
      <span />
      <span />
    </div>
  );
}
