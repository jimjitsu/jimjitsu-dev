"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TRACKS = [
  {
    id: "nav-track-short",
    label: "The short version",
    links: [
      { label: "Skills", href: "/#skills" },
      { label: "Projects", href: "/projects" },
    ],
  },
  {
    id: "nav-track-long",
    label: "The long version",
    links: [
      { label: "My story", href: "/about" },
      { label: "Writing", href: "/blog" },
    ],
  },
];

/** "Short version / long version" nav. Client-side only to mark the current page. */
export function SidebarNav() {
  const pathname = usePathname();
  // Anchor links (/#skills) are never "the current page".
  const isCurrent = (href: string) =>
    !href.includes("#") && (pathname === href || pathname.startsWith(`${href}/`));

  return (
    <nav aria-label="Main" className="flex flex-col gap-3">
      {TRACKS.map((track) => (
        <div key={track.id} className="flex flex-col gap-1.5">
          <p
            id={track.id}
            className="font-eyebrow text-[9px] font-bold uppercase tracking-[1.2px] text-ink-muted"
          >
            {track.label}
          </p>
          <ul aria-labelledby={track.id} className="flex flex-wrap gap-x-5">
            {track.links.map((link) => {
              const current = isCurrent(link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={current ? "page" : undefined}
                    className={`font-eyebrow text-base leading-[22px] tracking-[0.04em] text-ink decoration-amber decoration-2 underline-offset-4 hover:underline ${
                      current ? "underline" : ""
                    }`}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
