import type { Profile } from "@/lib/site-profile";
import { ResumeLink } from "./resume-link";

const ROWS: { key: keyof Omit<Profile["tldr"], "updated">; label: string }[] = [
  { key: "lookingFor", label: "Looking for" },
  { key: "strengths", label: "Strengths" },
  { key: "experience", label: "Experience" },
  { key: "based", label: "Based" },
  { key: "available", label: "Available" },
];

function formatUpdated(date: string) {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
}

/**
 * "The short version": the facts a screener needs plus resume / email /
 * LinkedIn. Facts come from the `siteProfile` singleton; empty rows drop out.
 */
export function TldrCard({ profile }: { profile: Profile }) {
  const rows = ROWS.filter((row) => profile.tldr[row.key]);
  const updated = profile.tldr.updated ? formatUpdated(profile.tldr.updated) : null;

  return (
    <div className="border-2 border-ink bg-base">
      <div className="h-2 w-full bg-teal" aria-hidden="true" />
      <div className="flex flex-col gap-6 p-5 sm:p-7 xl:flex-row xl:gap-10">
        <div className="flex min-w-0 flex-1 flex-col gap-3.5">
          <h2 id="tldr-heading" className="font-display text-4xl leading-none text-ink">
            TL;DR
          </h2>
          {rows.length > 0 && (
            <dl className="flex flex-col gap-3.5">
              {rows.map((row) => (
                <div key={row.key} className="flex flex-col sm:flex-row sm:gap-4">
                  <dt className="shrink-0 font-eyebrow text-[10px] font-bold uppercase leading-[22px] tracking-[1px] text-ink-muted sm:w-28">
                    {row.label}
                  </dt>
                  <dd className="min-w-0 flex-1 text-sm leading-[22px] text-ink">
                    {profile.tldr[row.key]}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        <div className="flex shrink-0 flex-wrap gap-2.5 xl:w-[210px] xl:flex-col xl:flex-nowrap">
          <ResumeLink
            href={profile.resumeUrl}
            placement="tldr"
            className="btn-primary w-full justify-center whitespace-nowrap xl:px-3"
          >
            Download resume <span aria-hidden="true">↓</span>
          </ResumeLink>
          <a
            href={`mailto:${profile.email}`}
            className="btn-secondary min-w-0 flex-1 justify-center whitespace-nowrap xl:w-full xl:flex-none xl:justify-start"
          >
            Email me
          </a>
          {profile.linkedinUrl && (
            <a
              href={profile.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary min-w-0 flex-1 justify-center whitespace-nowrap xl:w-full xl:flex-none xl:justify-start"
            >
              LinkedIn <span aria-hidden="true">↗</span>
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          )}
          {updated && (
            <p className="w-full font-eyebrow text-[10px] font-medium text-ink-muted">
              Updated {updated}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
