"use client";

import { useState } from "react";
import type { SkillGroup as SkillGroupData } from "@/lib/contentful";
import { StarburstIcon } from "./icons";
import { SECTION_ACTION_CLASS, SectionHeader } from "./section-header";
import { SkillGroup } from "./skill-group";

interface HomeSkillsProps {
  headingId: string;
  /** "Core — what I'd be hired for". */
  core: string[];
  /** "Also comfortable with". */
  also: string[];
  /** The full six-group toolkit, behind the "Full toolkit" toggle. */
  groups: SkillGroupData[];
  attributes: string[];
}

const TIER_LABEL = "font-eyebrow text-[10px] font-bold uppercase tracking-[1px] text-ink-muted";

function Pills({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((item) => (
        <li
          key={item}
          className="border border-amber bg-amber/20 px-2 py-0.5 font-eyebrow text-xs tracking-[0.04em] text-ink"
        >
          {item}
        </li>
      ))}
    </ul>
  );
}

/**
 * Home skills section: two tiers up front, the full toolkit one click away.
 * Below `md` the second tier collapses into an accordion.
 */
export function HomeSkills({ headingId, core, also, groups, attributes }: HomeSkillsProps) {
  const hasTiers = core.length > 0 || also.length > 0;
  const [toolkitOpen, setToolkitOpen] = useState(false);
  const [alsoOpen, setAlsoOpen] = useState(false);
  // Without tier content (no CMS) the full toolkit is the section.
  const showToolkit = toolkitOpen || !hasTiers;

  // Rendered twice: in the header from `sm` up, under the tiers below it
  // (the mobile heading has no room beside it).
  const toolkitToggle = (className: string) => (
    <button
      type="button"
      aria-expanded={toolkitOpen}
      aria-controls="full-toolkit"
      onClick={() => setToolkitOpen((open) => !open)}
      className={`${SECTION_ACTION_CLASS} ${className}`}
    >
      Full toolkit <span aria-hidden="true">{toolkitOpen ? "↑" : "↓"}</span>
    </button>
  );

  return (
    <div className="flex flex-col gap-6">
      <SectionHeader
        id={headingId}
        eyebrow="Toolkit"
        icon={<StarburstIcon size={16} className="text-teal" />}
        title="Skills & tech."
        action={hasTiers ? toolkitToggle("hidden sm:inline") : undefined}
      />

      {hasTiers && (
        <div className="grid gap-x-10 gap-y-5 md:grid-cols-2">
          {core.length > 0 && (
            <div className="flex flex-col gap-3">
              <h3 className={TIER_LABEL}>Core — what I&apos;d be hired for</h3>
              <Pills items={core} />
            </div>
          )}
          {also.length > 0 && (
            <div className="flex flex-col gap-3 border-y border-ink/15 md:border-0">
              <h3 className={`${TIER_LABEL} hidden md:block`}>Also comfortable with</h3>
              <h3 className="md:hidden">
                <button
                  type="button"
                  aria-expanded={alsoOpen}
                  aria-controls="also-skills"
                  onClick={() => setAlsoOpen((open) => !open)}
                  className="flex min-h-[50px] w-full items-center justify-between gap-4 text-left font-eyebrow text-[13px] font-medium tracking-[0.04em] text-ink"
                >
                  Also comfortable with ({also.length})
                  {/* Not `text-base`: with a `base` colour in the theme that class also
                      sets the colour, hiding the glyph on this background. */}
                  <span aria-hidden="true" className="text-[16px]">
                    {alsoOpen ? "−" : "+"}
                  </span>
                </button>
              </h3>
              <div id="also-skills" className={`${alsoOpen ? "pb-4" : "hidden"} md:block md:pb-0`}>
                <Pills items={also} />
              </div>
            </div>
          )}
        </div>
      )}

      {hasTiers && toolkitToggle("self-start py-2 sm:hidden")}

      <div id="full-toolkit" className={showToolkit ? "flex flex-col gap-8 pt-2" : "hidden"}>
        <dl className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {groups.map(({ label, items }) => (
            <SkillGroup key={label} label={label} items={items} />
          ))}
        </dl>
        <ul className="grid gap-2 text-sm text-ink-muted sm:grid-cols-2">
          {attributes.map((attr) => (
            <li key={attr}>{attr}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
