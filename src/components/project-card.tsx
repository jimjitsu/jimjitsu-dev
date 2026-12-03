import Link from "next/link";
import type { Entry } from "contentful";
import type { ProjectSkeleton } from "@/lib/contentful";
import { ContentfulImage } from "./contentful-image";

interface ProjectCardProps {
  project: Entry<ProjectSkeleton, undefined, string>;
  /** Tailwind text-color class to use for the top accent stripe. */
  accent?: "red" | "teal" | "amber";
  /** Card copy: the full summary (default) or the one-line outcome (Home). */
  text?: "summary" | "outcome";
  /** `sizes` for the cover image; defaults to a two-up grid. */
  sizes?: string;
}

const ACCENT_BG: Record<NonNullable<ProjectCardProps["accent"]>, string> = {
  red: "bg-red",
  teal: "bg-teal",
  amber: "bg-amber",
};

export function ProjectCard({
  project,
  accent = "red",
  text = "summary",
  sizes = "(min-width: 640px) 50vw, 100vw",
}: ProjectCardProps) {
  const { title, slug, summary, outcome, role, platform, coverImage, technologies } =
    project.fields;
  const copy = text === "outcome" ? (outcome ?? summary) : summary;
  const roleLine = [role, platform].filter(Boolean).join(" · ");

  return (
    <Link
      href={`/projects/${slug}`}
      className="group block w-full border-2 border-ink bg-base transition hover:-translate-y-0.5"
    >
      {/* Top accent stripe — flat, brutalist, plays the bowling-stripe role. */}
      <div className={`h-2 w-full ${ACCENT_BG[accent]}`} aria-hidden="true" />
      {coverImage && "fields" in coverImage && (
        <div className="aspect-[16/10] overflow-hidden border-b-2 border-ink">
          <ContentfulImage
            asset={coverImage}
            alt={title}
            sizes={sizes}
            className="h-full w-full object-cover transition group-hover:scale-[1.02]"
          />
        </div>
      )}
      <div className="flex flex-col gap-3 p-5">
        <h3 className="font-display text-2xl leading-8 text-ink">{title}</h3>
        {roleLine && (
          <p className="font-eyebrow text-[11px] font-medium tracking-[0.4px] text-ink">
            {roleLine}
          </p>
        )}
        {copy && <p className="text-sm leading-relaxed text-ink-muted">{copy}</p>}
        {technologies && technologies.length > 0 && (
          <ul className="flex flex-wrap gap-2 font-eyebrow text-xs tracking-[0.04em]">
            {technologies.map((tech) => (
              <li key={tech} className="border border-amber bg-amber/20 px-2 py-0.5 text-ink">
                {tech}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Link>
  );
}
