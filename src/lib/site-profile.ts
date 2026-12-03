import { cache } from "react";
import { getSiteProfile, resolveAssetUrl } from "@/lib/contentful";
import { CONTACT_EMAIL } from "@/lib/constants";

const FALLBACK_ROLE_LINE = "Frontend lead · design systems · accessibility";
const FALLBACK_SUGGESTIONS = ["Strongest skills?", "Proudest project?", "Full-time or freelance?"];

export interface Profile {
  roleLine: string;
  /** Sidebar pill text; null when the status is hidden or empty. */
  statusText: string | null;
  /** Mobile header line; hidden together with the pill. */
  statusShortText: string | null;
  suggestions: string[];
  /** CMS resume asset if uploaded, else the bundled /resume.pdf. */
  resumeUrl: string;
  email: string;
  linkedinUrl: string | null;
  tldr: {
    lookingFor?: string;
    strengths?: string;
    experience?: string;
    based?: string;
    available?: string;
    updated?: string;
  };
  coreSkills: string[];
  alsoSkills: string[];
}

/**
 * The siteProfile singleton resolved to plain values with fallbacks, so the
 * shell renders the same without Contentful (CI, fork PRs). Wrapped in React
 * `cache` so the layout and sidebar share one fetch per request.
 */
export const getProfile = cache(async (): Promise<Profile> => {
  let fields: NonNullable<Awaited<ReturnType<typeof getSiteProfile>>>["fields"] | undefined;
  try {
    fields = (await getSiteProfile())?.fields;
  } catch {
    // Contentful unavailable — render with fallbacks.
  }

  const statusVisible = Boolean(fields?.showStatus && fields.statusText);
  const resume = fields?.resume;
  const resumeUrl =
    (resume && "fields" in resume && resolveAssetUrl(resume.fields.file?.url)) || "/resume.pdf";

  return {
    roleLine: fields?.roleLine ?? FALLBACK_ROLE_LINE,
    statusText: statusVisible ? fields!.statusText! : null,
    statusShortText: statusVisible ? (fields!.statusShortText ?? fields!.statusText!) : null,
    suggestions: fields?.jimboSuggestions?.length ? fields.jimboSuggestions : FALLBACK_SUGGESTIONS,
    resumeUrl,
    email: fields?.email ?? CONTACT_EMAIL,
    linkedinUrl: fields?.linkedinUrl ?? null,
    tldr: {
      lookingFor: fields?.tldrLookingFor,
      strengths: fields?.tldrStrengths,
      experience: fields?.tldrExperience,
      based: fields?.tldrBased,
      available: fields?.tldrAvailable,
      updated: fields?.tldrUpdated,
    },
    coreSkills: fields?.coreSkills ?? [],
    alsoSkills: fields?.alsoSkills ?? [],
  };
});
