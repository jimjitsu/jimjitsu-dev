"use client";

import { useEffect, useRef, useState } from "react";

export interface JumpBarItem {
  /** Id of the section this item scrolls to. */
  id: string;
  label: string;
}

/**
 * Sticky in-page nav for Home with scroll-spy. One ink bar at `lg` and up
 * (after the hero); below `lg` a horizontally scrolling chip row that sticks
 * under the mobile header.
 *
 * In dark mode `ink` flips to bone, so the bar switches to the surface colour
 * with ink text rather than becoming a bright slab.
 */
export function JumpBar({ items, className = "" }: { items: JumpBarItem[]; className?: string }) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const scrollerRef = useRef<HTMLUListElement>(null);
  // Set by a jump click: the clicked item stays current until that scroll has
  // ended, so sections passing by on the way don't steal the highlight.
  const lockedRef = useRef(false);
  const unlockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Scroll-spy: the current section is the last one whose top has reached the
  // line a jump parks it on (its scroll-margin-top, just under the sticky
  // bars). At the bottom of the page it is the last section, which may be too
  // short to ever reach that line. Above the first section nothing is current.
  useEffect(() => {
    const sections = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => el !== null);
    if (sections.length === 0) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      if (lockedRef.current) return;
      const doc = document.documentElement;
      const atBottom =
        window.scrollY > 0 && window.innerHeight + window.scrollY >= doc.scrollHeight - 2;
      let current: string | null = null;
      if (atBottom) {
        current = sections[sections.length - 1].id;
      } else {
        for (const section of sections) {
          const line = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
          if (section.getBoundingClientRect().top <= line + 8) current = section.id;
        }
      }
      setActiveId(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const unlock = () => {
      lockedRef.current = false;
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    // The jump's own scroll is over, or the visitor took over scrolling.
    window.addEventListener("scrollend", unlock);
    window.addEventListener("wheel", unlock, { passive: true });
    window.addEventListener("touchmove", unlock, { passive: true });
    window.addEventListener("keydown", unlock);
    return () => {
      cancelAnimationFrame(frame);
      if (unlockTimerRef.current) clearTimeout(unlockTimerRef.current);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("scrollend", unlock);
      window.removeEventListener("wheel", unlock);
      window.removeEventListener("touchmove", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, [items]);

  // Keep the active chip in view in the mobile row. Scrolls the row itself
  // (not scrollIntoView) so an in-flight page scroll isn't interrupted.
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller || !activeId) return;
    if (scroller.scrollWidth <= scroller.clientWidth) return;
    const link = scroller.querySelector<HTMLElement>(`a[href="#${activeId}"]`);
    if (!link) return;
    const left = link.offsetLeft - (scroller.clientWidth - link.offsetWidth) / 2;
    scroller.scrollTo({ left, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, [activeId]);

  function jumpTo(event: React.MouseEvent<HTMLAnchorElement>, id: string) {
    const section = document.getElementById(id);
    if (!section) return;
    event.preventDefault();
    lockedRef.current = true;
    // Fallback for browsers without `scrollend`.
    if (unlockTimerRef.current) clearTimeout(unlockTimerRef.current);
    unlockTimerRef.current = setTimeout(() => {
      lockedRef.current = false;
    }, 1500);
    section.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth" });
    // Move focus with the jump so keyboard users continue from the section.
    section.focus({ preventScroll: true });
    history.replaceState(null, "", `#${id}`);
    setActiveId(id);
  }

  return (
    <nav
      aria-label="On this page"
      className={`sticky top-14 z-20 bg-ink text-[rgb(var(--color-base))] lg:top-0 dark:border-y dark:border-ink/15 dark:bg-surface dark:text-ink ${className}`}
    >
      <div className="flex items-center lg:h-[52px] lg:gap-7 lg:px-[clamp(48px,9vw,128px)]">
        <p
          aria-hidden="true"
          className="hidden shrink-0 font-eyebrow text-[10px] font-bold uppercase tracking-[1.5px] text-amber lg:block"
        >
          Jump to
        </p>
        <ul
          ref={scrollerRef}
          className="flex w-full gap-2 overflow-x-auto px-4 [scrollbar-width:none] lg:w-auto lg:gap-7 lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden"
        >
          {items.map((item) => {
            const active = item.id === activeId;
            return (
              <li key={item.id} className="shrink-0">
                <a
                  href={`#${item.id}`}
                  aria-current={active ? "true" : undefined}
                  onClick={(event) => jumpTo(event, item.id)}
                  className="group flex h-11 items-center focus-visible:outline-none lg:h-[52px]"
                >
                  {/* Below lg: bordered chip, amber when current. At lg: plain
                      label with an amber underline when current. */}
                  <span
                    className={`relative whitespace-nowrap border px-3 py-1.5 font-eyebrow text-xs tracking-[0.5px] group-focus-visible:ring-2 group-focus-visible:ring-amber lg:border-0 lg:px-0 lg:py-0 lg:text-[13px] group-hover:lg:underline group-hover:lg:decoration-amber group-hover:lg:decoration-2 group-hover:lg:underline-offset-8 ${
                      active
                        ? "border-amber bg-amber font-bold text-[#1a1a1a] lg:bg-transparent lg:text-inherit lg:after:absolute lg:after:-bottom-2 lg:after:left-1/2 lg:after:h-[3px] lg:after:w-7 lg:after:-translate-x-1/2 lg:after:bg-amber group-hover:lg:no-underline"
                        : "border-current"
                    }`}
                  >
                    {item.label}
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
