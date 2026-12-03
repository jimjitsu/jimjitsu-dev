"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { lockBodyScroll } from "@/lib/scroll-lock";
import { useChat } from "./chat-provider";

interface SidebarShellProps {
  children: React.ReactNode;
  /** Short availability line for the mobile header; omitted when empty. */
  statusShortText?: string | null;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Matches Tailwind's `lg` — where the drawer becomes the permanent rail. */
const DESKTOP_QUERY = "(min-width: 1024px)";

/**
 * Client wrapper for the sidebar. At `lg` and up the aside is a permanent rail;
 * below it the sticky mobile header's hamburger slides it in as a modal drawer.
 *
 * The server-rendered Sidebar is passed in as `children`, which lets us keep
 * Contentful fetching on the server while the open/close state lives here.
 */
export function SidebarShell({ children, statusShortText }: SidebarShellProps) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { open: chatOpen } = useChat();
  const sidebarRef = useRef<HTMLElement>(null);
  const hamburgerRef = useRef<HTMLButtonElement>(null);

  // Explicit close (Escape / backdrop / X): return focus to the hamburger so
  // keyboard users aren't stranded inside the now-hidden drawer.
  const close = useCallback(() => {
    setOpen(false);
    hamburgerRef.current?.focus();
  }, []);

  // Auto-close on route change so navigation feels responsive on mobile.
  // No focus restore here — navigation already moves focus to the new page.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(false);
  }, [pathname]);

  // Asking Jimbo-t from inside the drawer hands off to the chat sheet.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (chatOpen) setOpen(false);
  }, [chatOpen]);

  // Growing past `lg` (rotation, resize) turns the drawer into the rail, which
  // has no close button or scrim — so drop the drawer state with it.
  useEffect(() => {
    const mql = window.matchMedia(DESKTOP_QUERY);
    const onChange = () => {
      if (mql.matches) setOpen(false);
    };
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  // Lock body scroll while the mobile drawer is open.
  useEffect(() => {
    if (!open) return;
    return lockBodyScroll();
  }, [open]);

  // Focus trap: move focus into the drawer when it opens and cycle
  // Tab/Shift+Tab within it. Escape also closes the drawer. Focusables are
  // recomputed per keydown — the drawer's buttons enable/disable while open.
  useEffect(() => {
    if (!open) return;
    const sidebar = sidebarRef.current;
    if (!sidebar) return;

    sidebar.querySelector<HTMLElement>(FOCUSABLE)?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        close();
        return;
      }
      if (e.key !== "Tab") return;
      const focusable = Array.from(sidebar.querySelectorAll<HTMLElement>(FOCUSABLE));
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, close]);

  return (
    <>
      {/* Mobile header — sticky, below lg only. */}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-2.5 border-b-2 border-ink bg-base pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] lg:hidden">
        <Link href="/" className="flex min-w-0 flex-1 items-center gap-2.5">
          <picture className="size-9 shrink-0 border-2 border-ink">
            <source srcSet="/jim-jitsu-jpg-inv-2.jpg" media="(prefers-color-scheme: dark)" />
            <img
              src="/jim-jitsu-jpg-2.jpg"
              alt=""
              width={36}
              height={36}
              className="size-full object-cover"
            />
          </picture>
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="font-display text-xl leading-[22px] text-ink">Jim Tierney</span>
            {statusShortText && (
              // Ink-muted, not teal: 10px teal on the bone background is 4.37:1,
              // just under AA. The dot keeps the teal.
              <span className="flex items-center gap-[5px] font-eyebrow text-[10px] font-medium leading-none text-ink-muted">
                <span aria-hidden="true" className="size-[7px] shrink-0 rounded-full bg-teal" />
                {statusShortText}
              </span>
            )}
          </span>
        </Link>
        <button
          ref={hamburgerRef}
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          aria-expanded={open}
          aria-controls="site-sidebar"
          className="inline-flex size-11 shrink-0 items-center justify-center border-2 border-ink bg-base text-ink shadow-[3px_3px_0_0_rgb(var(--color-ink))] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-base active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
        >
          <HamburgerIcon />
        </button>
      </header>

      {/* Scrim — mobile only, click-away dismiss. Hidden from AT: Escape
          and the X button are the accessible close affordances. */}
      <button
        type="button"
        onClick={close}
        aria-hidden="true"
        tabIndex={-1}
        className={`fixed inset-0 z-40 bg-ink/40 backdrop-blur-sm transition-opacity duration-200 lg:hidden ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      {/* `invisible` when closed removes the off-screen drawer from the tab
          order and accessibility tree on mobile; visibility transitions
          discretely, so the slide-out animation still plays. It only becomes a
          modal dialog while open as a drawer — on desktop it's a plain aside. */}
      <aside
        id="site-sidebar"
        ref={sidebarRef}
        role={open ? "dialog" : undefined}
        aria-modal={open ? true : undefined}
        aria-label="Site navigation"
        // Following a link closes the drawer. The pathname effect above misses
        // same-page links (/#skills on Home, the logo on Home).
        onClick={(e) => {
          if ((e.target as Element).closest("a[href]")) setOpen(false);
        }}
        className={`fixed inset-y-0 left-0 z-50 flex w-[304px] flex-col overflow-y-auto border-r-2 border-ink bg-white pl-[env(safe-area-inset-left)] transition-[transform,visibility] duration-200 ease-out lg:visible lg:w-72 lg:translate-x-0 lg:pl-0 dark:bg-black ${
          open
            ? "visible translate-x-0 shadow-[4px_0_0_0_rgb(var(--color-ink))]"
            : "invisible -translate-x-full"
        }`}
      >
        {/* Mobile-only close button. Sits over the logo art, so it carries
            its own fixed light fill for contrast in both themes. */}
        <button
          type="button"
          onClick={close}
          aria-label="Close menu"
          className="absolute right-3 top-3 z-10 inline-flex size-11 items-center justify-center rounded-full border-2 border-neutral-900 bg-white text-neutral-900 lg:hidden"
        >
          <CloseIcon />
        </button>
        {children}
      </aside>
    </>
  );
}

function HamburgerIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none">
      <path
        d="M4 6h16M4 12h16M4 18h16"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none">
      <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
