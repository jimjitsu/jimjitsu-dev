"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

export interface TimelineProject {
  id: string;
  title: string;
  /** Null for coming-soon stubs, which have no detail page. */
  href: string | null;
  /** "Lead FE · Kentico" */
  roleLine?: string;
  thumbUrl?: string;
}

export interface TimelinePost {
  id: string;
  title: string;
  href: string;
}

export interface TimelineStopData {
  /** Element id and deep-link hash, e.g. "hanson-dodge". */
  anchorId: string;
  title: string;
  yearLabel: string;
  roles?: string;
  /** Rendered story (server-rendered markdown), if written. */
  story?: React.ReactNode;
  projects: TimelineProject[];
  posts: TimelinePost[];
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/** Muted summary beside the toggle, e.g. "3 projects · 3 coming soon". */
function summarize(stop: TimelineStopData) {
  const live = stop.projects.filter((p) => p.href).length;
  const soon = stop.projects.length - live;
  const parts: string[] = [];
  if (live > 0) parts.push(plural(live, "project"));
  if (soon > 0)
    parts.push(live > 0 ? `${soon} coming soon` : `${plural(soon, "project")} coming soon`);
  if (stop.posts.length > 0) parts.push(plural(stop.posts.length, "post"));
  return parts.join(" · ");
}

const CHIP = "border-[1.5px] px-2.5 py-[5px] font-eyebrow text-[11px] font-medium";
const ERA_LABEL = "font-eyebrow text-[10px] font-bold uppercase tracking-[1.2px] text-ink-muted";
const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

function EraProjects({ projects }: { projects: TimelineProject[] }) {
  const live = projects.filter((p) => p.href);
  const soon = projects.filter((p) => !p.href);

  return (
    <div className="flex flex-col gap-2.5 border-ink/20 [&:not(:first-child)]:border-t [&:not(:first-child)]:pt-3.5">
      <h4 className={ERA_LABEL}>Projects from this era</h4>
      {live.length === 1 && (
        <div className="flex">
          <Link href={live[0].href!} className={`${CHIP} ${FOCUS} border-ink bg-base text-ink`}>
            {live[0].title} <span aria-hidden="true">→</span>
          </Link>
        </div>
      )}
      {live.length > 1 && (
        <ul className="flex flex-wrap gap-2.5">
          {live.map((project) => (
            <li key={project.id} className="w-full sm:w-[232px]">
              <Link
                href={project.href!}
                className={`${FOCUS} flex h-full items-center gap-2.5 border-2 border-ink bg-base p-2 transition hover:-translate-y-0.5`}
              >
                <span className="relative block h-[42px] w-14 shrink-0 overflow-hidden border border-ink bg-surface">
                  {project.thumbUrl && (
                    <Image
                      src={project.thumbUrl}
                      alt=""
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  )}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="font-display text-base leading-5 text-ink">{project.title}</span>
                  <span className="font-eyebrow text-[10px] font-medium text-ink-muted">
                    {project.roleLine} <span aria-hidden="true">→</span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {soon.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {soon.map((project) => (
            <li
              key={project.id}
              className={`${CHIP} border-dashed border-ink-muted text-ink-muted`}
            >
              {project.title} · soon
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function EraPosts({ posts }: { posts: TimelinePost[] }) {
  return (
    <div className="flex flex-col gap-2.5 border-ink/20 [&:not(:first-child)]:border-t [&:not(:first-child)]:pt-3.5">
      <h4 className={ERA_LABEL}>Posts from this era</h4>
      <ul className="flex flex-wrap gap-2">
        {posts.map((post) => (
          <li key={post.id} className="flex">
            <Link href={post.href} className={`${CHIP} ${FOCUS} border-ink bg-base text-ink`}>
              {post.title} <span aria-hidden="true">→</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Career timeline. Stops start collapsed except the one named in the URL
 * hash; several can be open at once. Without JS every panel is shown (see the
 * `<noscript>` rule at the bottom).
 */
export function Timeline({ stops }: { stops: TimelineStopData[] }) {
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());

  // Open (and scroll to) the stop named in the hash — on load and when a link
  // elsewhere on the page changes it.
  useEffect(() => {
    function openFromHash() {
      // Raw, not decodeURIComponent: anchor ids are plain slugs, and decoding
      // a mangled hash ("#%") throws and takes the page down with it.
      const id = window.location.hash.slice(1);
      if (!id || !stops.some((stop) => stop.anchorId === id)) return;
      setOpen((current) => new Set(current).add(id));
      // After the panel has started opening, so the offset is right.
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
    }
    openFromHash();
    window.addEventListener("hashchange", openFromHash);
    return () => window.removeEventListener("hashchange", openFromHash);
  }, [stops]);

  function toggle(id: string) {
    // Outside the state updater: Next's router listens to replaceState, and
    // updating it mid-render is an error.
    if (!open.has(id)) history.replaceState(null, "", `#${id}`);
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div>
      <ol>
        {stops.map((stop, index) => {
          const isOpen = open.has(stop.anchorId);
          const hasPanel = Boolean(stop.story) || stop.projects.length > 0 || stop.posts.length > 0;
          const titleId = `${stop.anchorId}-title`;
          const panelId = `${stop.anchorId}-panel`;
          const summary = summarize(stop);
          const last = index === stops.length - 1;

          return (
            <li
              key={stop.anchorId}
              id={stop.anchorId}
              className="grid scroll-mt-20 grid-cols-[14px_minmax(0,1fr)] gap-x-3 sm:grid-cols-[104px_14px_minmax(0,1fr)] sm:gap-x-6 lg:scroll-mt-6"
            >
              <p className="col-start-2 row-start-1 font-eyebrow text-[11px] font-bold uppercase leading-5 tracking-[0.8px] text-ink sm:col-start-1 sm:leading-7">
                {stop.yearLabel}
              </p>

              <div
                aria-hidden="true"
                className="col-start-1 row-span-2 row-start-1 flex flex-col items-center pt-[3px] sm:col-start-2 sm:row-span-1 sm:pt-[7px]"
              >
                <span
                  className={`size-3.5 shrink-0 rounded-full border-2 border-ink transition-colors ${
                    isOpen ? "bg-red" : "bg-base"
                  }`}
                />
                {!last && <span className="w-0.5 flex-1 bg-ink/20" />}
              </div>

              <div className="col-start-2 row-start-2 flex min-w-0 flex-col pb-8 sm:col-start-3 sm:row-start-1">
                <h3 id={titleId} className="font-display text-[26px] leading-[30px] text-ink">
                  {stop.title}
                </h3>
                {stop.roles && (
                  <p className="mt-2 text-[13px] leading-5 text-ink-muted">{stop.roles}</p>
                )}

                {hasPanel && (
                  <>
                    {/* 0fr → 1fr animates the height; `invisible` takes the
                      collapsed content out of the tab order and a11y tree. */}
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={titleId}
                      className={`timeline-panel grid transition-[grid-template-rows,visibility] duration-200 ${
                        isOpen ? "visible grid-rows-[1fr]" : "invisible grid-rows-[0fr]"
                      }`}
                    >
                      <div className="min-h-0 overflow-hidden">
                        <div className="mt-2 flex flex-col gap-3.5 border-2 border-ink bg-surface p-4 sm:p-5">
                          {stop.story}
                          {stop.projects.length > 0 && <EraProjects projects={stop.projects} />}
                          {stop.posts.length > 0 && <EraPosts posts={stop.posts} />}
                        </div>
                      </div>
                    </div>

                    <p className="timeline-toggle mt-2 flex flex-wrap items-center gap-x-2 font-eyebrow text-xs font-medium">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => toggle(stop.anchorId)}
                        className="-my-2 py-2 text-ink underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber"
                      >
                        <span aria-hidden="true">{isOpen ? "－" : "＋"}</span>{" "}
                        {isOpen ? "Hide the story" : "Read the story"}
                        <span className="sr-only">: {stop.title}</span>
                      </button>
                      {!isOpen && summary && (
                        <span className="text-[11px] text-ink-muted">· {summary}</span>
                      )}
                    </p>
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      <noscript>
        <style>{`.timeline-panel{grid-template-rows:1fr!important;visibility:visible!important}.timeline-toggle{display:none!important}`}</style>
      </noscript>
    </div>
  );
}
