"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/** Silent looping clip. Loads near the viewport and plays only while visible. */
export function ProjectVideo({ src, label }: { src: string; label: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const stoppedByVisitor = useRef(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    stoppedByVisitor.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const loader = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        // Opens on a frame where the robot is active.
        element.src = `${src}#t=3.5`;
        loader.disconnect();
      },
      { rootMargin: "600px" },
    );
    const player = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) element.pause();
        else if (!stoppedByVisitor.current)
          // Autoplay can be refused; the button still works.
          element.play().catch(() => {});
      },
      { threshold: 0.3 },
    );
    loader.observe(element);
    player.observe(element);
    return () => {
      loader.disconnect();
      player.disconnect();
    };
  }, [src]);

  function toggle() {
    const element = video.current;
    if (!element) return;
    stoppedByVisitor.current = !element.paused;
    if (element.paused) element.play().catch(() => {});
    else element.pause();
  }

  const Icon = playing ? Pause : Play;

  return (
    <div className="relative size-full overflow-hidden bg-ink">
      <video
        ref={video}
        muted
        loop
        playsInline
        aria-label={label}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className="absolute inset-0 size-full object-cover"
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? "Pause video" : "Play video"}
        className="absolute right-3 bottom-3 z-10 grid size-11 place-items-center rounded-full glass glass-dark"
      >
        <Icon aria-hidden className="size-4" />
      </button>
    </div>
  );
}
