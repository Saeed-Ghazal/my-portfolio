"use client";

import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from "lucide-react";
import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import type { RobotRemote } from "./robot-scene";

const DIRECTIONS = [
  { key: "ArrowLeft", label: "Left", x: -1, y: 0, Icon: ArrowLeft },
  { key: "ArrowUp", label: "Back", x: 0, y: -1, Icon: ArrowUp },
  { key: "ArrowDown", label: "Forward", x: 0, y: 1, Icon: ArrowDown },
  { key: "ArrowRight", label: "Right", x: 1, y: 0, Icon: ArrowRight },
];

/** Drives the robot with the arrow keys, or with buttons that are held down. */
export function DrivePad({
  remote,
  onStop,
  children,
}: {
  remote: RefObject<RobotRemote | null>;
  onStop: () => void;
  /** The state of the game, above the buttons. */
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const press = useRef<(key: string, down: boolean) => void>(null);
  const stop = useRef(onStop);
  useEffect(() => {
    stop.current = onStop;
  });

  useEffect(() => {
    const pad = root.current;
    const closing = document.querySelector(".closing");
    if (!pad || !closing) return;
    const robot = remote.current;
    const held = new Set<string>();

    const steer = () => {
      const on = DIRECTIONS.filter(({ key }) => held.has(key));
      const x = on.reduce((sum, it) => sum + it.x, 0);
      const y = on.reduce((sum, it) => sum + it.y, 0);
      const length = Math.hypot(x, y) || 1;
      robot?.drive({ x: x / length, y: y / length });
      pad.querySelectorAll<HTMLElement>("[data-key]").forEach((button) => {
        button.toggleAttribute("data-held", held.has(button.dataset.key ?? ""));
      });
    };
    press.current = (key, down) => {
      if (down) held.add(key);
      else held.delete(key);
      steer();
    };
    const release = () => {
      held.clear();
      steer();
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") return stop.current();
      if (!DIRECTIONS.some(({ key }) => key === event.key)) return;
      if ((event.target as Element).closest?.("input, textarea")) return;
      // The arrow keys drive now, and leave the page where it is.
      event.preventDefault();
      if (!event.repeat) press.current?.(event.key, true);
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (held.has(event.key)) press.current?.(event.key, false);
    };
    // Scrolled away: the arrow keys go back to the page.
    let seen = false;
    const observer = new IntersectionObserver(([entry]) => {
      if (seen && !entry.isIntersecting) stop.current();
      seen ||= entry.isIntersecting;
    });

    steer();
    pad.focus({ preventScroll: true });
    window.scrollTo({ top: document.documentElement.scrollHeight });
    observer.observe(closing);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", release);
    return () => {
      observer.disconnect();
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", release);
      robot?.drive(null);
    };
  }, [remote]);

  // Outside the section, whose layout would hold a fixed element.
  return createPortal(
    <div
      ref={root}
      tabIndex={-1}
      role="group"
      aria-label="Drive the robot. Use the arrow keys; Escape stops."
      className="drive-pad"
    >
      <div className="drive-pad-game">{children}</div>
      {DIRECTIONS.map(({ key, label, Icon }) => (
        <button
          key={key}
          type="button"
          data-key={key}
          aria-label={label}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            press.current?.(key, true);
          }}
          onLostPointerCapture={() => press.current?.(key, false)}
          onContextMenu={(event) => event.preventDefault()}
          // Enter, space and screen readers: a short push.
          onClick={(event) => {
            if (event.detail) return;
            press.current?.(key, true);
            window.setTimeout(() => press.current?.(key, false), 350);
          }}
          className="drive-key glass"
        >
          <Icon aria-hidden className="size-5" />
        </button>
      ))}
      <button
        type="button"
        onClick={onStop}
        className="min-h-12 rounded-full glass px-3 font-semibold sm:px-6"
      >
        Stop
      </button>
    </div>,
    document.body,
  );
}
