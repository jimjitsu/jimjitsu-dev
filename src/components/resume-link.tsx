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
  // Browsers ignore `download` on cross-origin links (the Contentful asset
  // CDN) and would navigate this tab away to the PDF, so open those in a new
  // tab instead. The bundled /resume.pdf still downloads.
  const external = /^(https?:)?\/\//.test(href);

  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : { download: true })}
      onClick={() => track("resume_download", { placement })}
      className={className}
    >
      {children}
    </a>
  );
}
