"use client";

import { useEffect, useRef, type RefObject } from "react";
import { useMotionPaused, useRobotArrival } from "./hero-motion";
import type { RobotRemote, RobotScene } from "./robot-scene";

/**
 * The A-21 robot in 3D. It drives in when its place is first seen, then faces
 * the pointer, or the form field in use. With `sway` it also moves on its own,
 * which needs a pause button nearby (see HeroStage). `leaves` ties
 * it to the scroll position: "down" drives it off as the page moves on, "up" as
 * the visitor goes back up from the end of the page. It returns the same way.
 * A `free` one stays on the page, wherever it was driven to.
 * `remote` receives what is needed to drive it, once it has loaded.
 */
export function Robot({
  className,
  sway = false,
  leaves,
  free = false,
  remote,
}: {
  className: string;
  sway?: boolean;
  leaves?: "down" | "up";
  free?: boolean;
  remote?: RefObject<RobotRemote | null>;
}) {
  const paused = useMotionPaused();
  const onArrive = useRobotArrival();
  const slot = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const syncScene = useRef<() => void>(null);
  const pausedNow = useRef(paused);
  const syncFree = useRef<() => void>(null);
  const freeNow = useRef(free);

  useEffect(() => {
    pausedNow.current = paused;
    syncScene.current?.();
  }, [paused]);

  useEffect(() => {
    freeNow.current = free;
    syncFree.current?.();
  }, [free]);

  useEffect(() => {
    const slotEl = slot.current;
    const canvasEl = canvas.current;
    const area = slotEl?.closest<HTMLElement>("section");
    if (!slotEl || !canvasEl || !area) return;

    let scene: RobotScene | undefined;
    let cancelled = false;
    let visible = false;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const sync = () =>
      scene?.setRunning(!pausedNow.current && visible && !document.hidden);
    syncScene.current = sync;

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "mouse")
        scene?.lookAt({ x: event.clientX, y: event.clientY });
    };
    const onLeave = () => scene?.lookAt(null);
    const onFocus = (event: FocusEvent) => {
      const field = (event.target as Element).closest("input, textarea");
      if (!field) return;
      const box = field.getBoundingClientRect();
      scene?.lookAt({ x: box.left + box.width / 2, y: box.top });
    };
    const followScroll = (now = false) => {
      if (!leaves) return;
      let gone = window.scrollY / area.offsetHeight;
      if (leaves === "up") {
        const page = document.documentElement;
        const left = page.scrollHeight - window.innerHeight - window.scrollY;
        // All the scrolling there is between its place showing and the end.
        const span =
          left + window.innerHeight - slotEl.getBoundingClientRect().top;
        gone = left / span;
      }
      const [start, length] = leaves === "up" ? [0.08, 0.55] : [0.03, 0.35];
      scene?.leave(Math.min(1, Math.max(0, (gone - start) / length)), now);
    };
    const onScroll = () => followScroll();
    syncFree.current = () => {
      scene?.setFree(freeNow.current);
      followScroll();
    };
    const resizeObserver = new ResizeObserver(() => {
      scene?.resize();
      followScroll();
    });
    // Waits until half of its place shows, so nobody misses the entrance. One
    // called in by scrolling needs no such wait.
    let entered = leaves === "up";
    const visibilityObserver = new IntersectionObserver(
      ([entry]) => {
        entered ||= entry.intersectionRatio >= 0.5;
        visible = entered && entry.isIntersecting;
        // Nobody sees it now, so it need not finish the drive.
        if (!entry.isIntersecting) followScroll(true);
        sync();
      },
      { threshold: [0, 0.5] },
    );

    // The 3D code and model load after the page is usable. If either fails, or
    // the browser has no WebGL, the page is complete without the robot.
    const load = async () => {
      try {
        const { createRobotScene } = await import("./robot-scene");
        if (cancelled) return;
        const created = await createRobotScene(canvasEl, slotEl, {
          still,
          sway,
          away: leaves === "up",
          onArrive,
        });
        if (cancelled) return created.dispose();
        scene = created;
        if (remote) remote.current = created;
        syncFree.current?.();
        sync();
      } catch (error) {
        console.warn("The 3D robot could not be shown.", error);
        onArrive();
      }
    };
    let timer = 0;
    const loader = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        loader.disconnect();
        timer = window.setTimeout(load, 300);
      },
      { rootMargin: "900px" },
    );

    window.addEventListener("scroll", onScroll, { passive: true });
    area.addEventListener("pointermove", onMove);
    area.addEventListener("pointerleave", onLeave);
    area.addEventListener("focusin", onFocus);
    document.addEventListener("visibilitychange", sync);
    resizeObserver.observe(canvasEl);
    visibilityObserver.observe(slotEl);
    loader.observe(slotEl);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      syncScene.current = null;
      syncFree.current = null;
      window.removeEventListener("scroll", onScroll);
      area.removeEventListener("pointermove", onMove);
      area.removeEventListener("pointerleave", onLeave);
      area.removeEventListener("focusin", onFocus);
      document.removeEventListener("visibilitychange", sync);
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      loader.disconnect();
      if (remote) remote.current = null;
      scene?.dispose();
    };
  }, [sway, leaves, remote, onArrive]);

  return (
    <div
      ref={slot}
      data-robot-slot
      role="img"
      aria-label="3D model of the A-21 robot, a six-wheeled robot with a round tower"
      className={`robot ${className}`}
    >
      <canvas ref={canvas} className="robot-canvas" />
    </div>
  );
}
