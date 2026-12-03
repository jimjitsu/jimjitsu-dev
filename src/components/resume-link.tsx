"use client";

import { track } from "@vercel/analytics";

export type ResumePlacement = "sidebar" | "tldr" | "contact" | "action-bar" | "about";

interface ResumeLinkProps {
  href: string;
  placement: ResumePlacement;
  className?: string;
  children: React.ReactNode;
}

/** Resume download link that reports where on the site it was clicked. */
export function ResumeLink({ href, placement, className, children }: ResumeLinkProps) {
  return (
    <a
      href={href}
      download
      onClick={() => track("resume_download", { placement })}
      className={className}
    >
      {children}
    </a>
  );
}
