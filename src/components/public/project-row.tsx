"use client";

import { useRef, useState, type ReactNode } from "react";

/**
 * The smaller project cards: a grid from tablets up, and on phones a row to
 * swipe through with a count under it.
 */
export function ProjectRow({
  count,
  children,
}: {
  count: number;
  children: ReactNode;
}) {
  const row = useRef<HTMLUListElement>(null);
  const [current, setCurrent] = useState(1);

  function countCards() {
    const list = row.current;
    if (!list) return;
    const travel = list.scrollWidth - list.clientWidth;
    if (travel <= 0) return;
    const progress = Math.min(1, Math.max(0, list.scrollLeft / travel));
    setCurrent(Math.round(progress * (count - 1)) + 1);
  }

  return (
    <>
      <ul
        ref={row}
        onScroll={countCards}
        className="project-row mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-12"
      >
        {children}
      </ul>
      {/* The list already tells screen readers how many cards it holds. */}
      <div aria-hidden className="mt-2 flex items-center gap-4 md:hidden">
        <span className="row-progress">
          <span style={{ scale: `${current / count} 1` }} />
        </span>
        <span className="font-semibold tabular-nums">
          {current} / {count}
        </span>
      </div>
    </>
  );
}
