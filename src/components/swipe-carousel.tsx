"use client";

import { Children, useRef, useState } from "react";

/**
 * Card list that is a swipe carousel (300px cards, next card peeking, position
 * dots) below `sm` and a plain grid from `sm` up. Pass the grid columns through
 * `className`.
 */
export function SwipeCarousel({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const items = Children.toArray(children);
  const listRef = useRef<HTMLUListElement>(null);
  const [index, setIndex] = useState(0);

  function onScroll() {
    const list = listRef.current;
    const first = list?.firstElementChild as HTMLElement | null;
    if (!list || !first) return;
    const step = first.offsetWidth + 14; // card + gap
    setIndex(Math.min(items.length - 1, Math.round(list.scrollLeft / step)));
  }

  return (
    <div>
      {/* Bleeds to the right edge of the section so the next card peeks. */}
      <ul
        ref={listRef}
        onScroll={onScroll}
        className={`-mr-6 flex snap-x snap-mandatory gap-3.5 overflow-x-auto pr-6 [scrollbar-width:none] sm:mr-0 sm:grid sm:gap-6 sm:overflow-visible sm:pr-0 [&::-webkit-scrollbar]:hidden ${className}`}
      >
        {items.map((child, i) => (
          <li key={i} className="flex w-[300px] shrink-0 snap-start sm:w-auto">
            {child}
          </li>
        ))}
      </ul>
      {items.length > 1 && (
        <div aria-hidden="true" className="mt-5 flex items-center gap-2 sm:hidden">
          {items.map((_, i) => (
            <span
              key={i}
              className={`h-2 rounded-full transition-all ${
                i === index ? "w-5 bg-red" : "w-2 bg-ink/25"
              }`}
            />
          ))}
          <span className="font-eyebrow text-[10px] tracking-[0.04em] text-ink-muted">swipe</span>
        </div>
      )}
    </div>
  );
}
