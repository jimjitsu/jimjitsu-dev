import Link from "next/link";
import { getSiteSettings } from "@/lib/contentful";
import { getProfile } from "@/lib/site-profile";
import { BowlingBallIcon } from "./icons";
import { JimboInline } from "./jimbo-inline";
import { ResumeLink } from "./resume-link";
import { SidebarNav } from "./sidebar-nav";

/**
 * Sidebar v2 — identity, availability, the Jimbo-t front door, the
 * short/long nav tracks, and Resume + Email pinned to the bottom.
 * Server component; rendered inside SidebarShell (desktop rail / mobile drawer).
 */
export async function Sidebar() {
  const [settings, profile] = await Promise.all([getSiteSettings(), getProfile()]);
  const socialEntries = Object.entries(settings?.fields.socialLinks ?? {});

  return (
    <div className="flex min-h-full flex-col">
      {/* Logo — full-bleed crop of the square art. */}
      <Link href="/" aria-label="Jim Tierney — home" className="block shrink-0">
        <picture>
          <source srcSet="/jim-jitsu-jpg-inv-2.jpg" media="(prefers-color-scheme: dark)" />
          <img
            src="/jim-jitsu-jpg-2.jpg"
            alt=""
            width={600}
            height={600}
            className="h-[140px] w-full object-cover"
          />
        </picture>
      </Link>

      <div className="flex flex-1 flex-col gap-4 px-6 pb-5 pt-[18px]">
        {/* Identity */}
        <div className="flex flex-col gap-1">
          <Link href="/" className="font-display text-3xl leading-none text-ink">
            Jim Tierney
          </Link>
          <p className="text-xs leading-[1.4] text-ink-muted">{profile.roleLine}</p>
        </div>

        {/* Availability — omitted entirely when hidden or empty. */}
        {profile.statusText && (
          <p className="flex items-center gap-2 self-start border-[1.5px] border-teal bg-teal/[0.08] px-2.5 py-[5px] font-eyebrow text-[11px] font-medium text-teal">
            <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-teal" />
            {profile.statusText}
          </p>
        )}

        <JimboInline />

        {/* Segue into the nav */}
        <div className="flex flex-col gap-0.5">
          <p className="font-display text-xl leading-6 text-ink">Need more info?</p>
          <p className="text-[11px] text-ink-muted">Rather read than chat? Pick your length:</p>
        </div>

        <SidebarNav />

        {/* Actions — pinned to the bottom of the sidebar. */}
        <div className="mt-auto flex gap-2 pt-4">
          <ResumeLink
            href={profile.resumeUrl}
            placement="sidebar"
            className="btn-primary min-w-0 flex-1 justify-center whitespace-nowrap px-2"
          >
            Resume <span aria-hidden="true">↓</span>
          </ResumeLink>
          <a
            href={`mailto:${profile.email}`}
            className="btn-secondary min-w-0 flex-1 justify-center whitespace-nowrap px-2"
          >
            Email me
          </a>
        </div>

        {/* Footer */}
        <div className="flex flex-col gap-3 border-t-2 border-surface pt-3.5">
          {socialEntries.length > 0 && (
            <ul className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              {socialEntries.map(([label, href]) => (
                <li key={label} className="flex items-center gap-1.5">
                  <BowlingBallIcon size={10} className="text-teal" aria-hidden />
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-eyebrow text-xs tracking-[0.04em] text-ink decoration-amber decoration-2 underline-offset-4 hover:underline"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          )}
          <p className="font-eyebrow text-[11px] tracking-[0.04em] text-ink-muted">
            &copy; {new Date().getFullYear()} Jim Tierney
          </p>
        </div>
      </div>
    </div>
  );
}
