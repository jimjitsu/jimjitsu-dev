import type { Metadata } from "next";
import type { Asset } from "contentful";
import { draftMode } from "next/headers";
import { ContentfulImage } from "@/components/contentful-image";
import { MarkdownContent } from "@/components/markdown-content";
import {
  getAboutPage,
  getPrimaryAuthor,
  getPrinciples,
  getTimelineStops,
  resolveAssetUrl,
} from "@/lib/contentful";
import { getProfile } from "@/lib/site-profile";
import { BowlingBallIcon, BowlingPinIcon, StarburstIcon } from "@/components/icons";
import { JsonLd } from "@/components/json-ld";
import { PortraitSlider } from "@/components/portrait-slider";
import { ResumeLink } from "@/components/resume-link";
import { Timeline, type TimelineStopData } from "@/components/timeline";
import { SITE_URL } from "@/lib/constants";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "About",
  description: "About Jim Tierney — frontend engineer, Milwaukee.",
  alternates: { canonical: "/about" },
};

const FALLBACK_TAGLINE = "I try to take my work seriously without taking myself too seriously.";
const FALLBACK_CAPTIONS = ["Serious Jim.", "Mostly serious. Ish.", "Not-serious Jim."] as const;
const FALLBACK_OBJECTIVE =
  "I'm looking for an opportunity to join an engineering team with hard problems to solve, plenty of things to learn, and goals to regularly work to make sites, apps, and software better and incrementally improve everything.";

const STORY_PROSE =
  "prose prose-neutral max-w-none font-mono text-sm leading-6 text-ink dark:prose-invert prose-p:my-0 prose-a:text-ink prose-a:decoration-amber prose-a:decoration-2 prose-a:underline-offset-4 prose-strong:text-ink [&>*+*]:mt-3.5";

type Stops = Awaited<ReturnType<typeof getTimelineStops>>["items"];

function resolvedAsset(asset: unknown): Asset<undefined> | null {
  return asset && typeof asset === "object" && "fields" in asset
    ? (asset as Asset<undefined>)
    : null;
}

function portrait(asset: unknown, fallbackAlt: string) {
  const resolved = resolvedAsset(asset);
  const src = resolveAssetUrl(resolved?.fields.file?.url);
  if (!resolved || !src) return null;
  return { src, alt: resolved.fields.description || fallbackAlt };
}

/** "Lead Frontend Developer" → "Lead FE", to fit the mini card. */
function shortRole(role: string | undefined, platform: string | undefined) {
  const short = role?.replace(/Frontend Developer/i, "FE");
  return [short, platform].filter(Boolean).join(" · ") || undefined;
}

/** Flattens timeline entries to the plain props the client timeline takes. */
function toStopData(stops: Stops): TimelineStopData[] {
  return stops.map((stop) => {
    const { anchorId, title, yearLabel, roles, story, projects, posts } = stop.fields;
    return {
      anchorId,
      title,
      yearLabel,
      roles,
      story: story ? <MarkdownContent source={story} className={STORY_PROSE} /> : undefined,
      // Unpublished links arrive unresolved (no `fields`) and are dropped.
      projects: (projects ?? []).flatMap((project) => {
        if (!project || !("fields" in project)) return [];
        const { fields } = project;
        const cover = resolvedAsset(fields.coverImage);
        const thumb = resolveAssetUrl(cover?.fields.file?.url);
        return [
          {
            id: project.sys.id,
            title: fields.title,
            href: fields.comingSoon ? null : `/projects/${fields.slug}`,
            roleLine: shortRole(fields.role, fields.platform),
            thumbUrl: thumb ? `${thumb}?w=112&h=84&fit=fill` : undefined,
          },
        ];
      }),
      posts: (posts ?? []).flatMap((post) =>
        post && "fields" in post
          ? [{ id: post.sys.id, title: post.fields.title, href: `/blog/${post.fields.slug}` }]
          : [],
      ),
    };
  });
}

/** Small-caps section label that is also the section's heading. */
function EyebrowHeading({
  id,
  icon,
  children,
}: {
  id: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <h2 id={id} className="eyebrow flex items-center gap-2">
      {icon}
      {children}
    </h2>
  );
}

export default async function AboutPage() {
  const { isEnabled: draft } = await draftMode();
  const [about, { items: stops }, { items: principles }, author, profile] = await Promise.all([
    getAboutPage({ draft }),
    getTimelineStops({ draft }),
    getPrinciples({ draft }),
    getPrimaryAuthor({ draft }),
    getProfile(),
  ]);

  const name = author?.fields.name ?? "Jim Tierney";
  const socialLinks = author?.fields.socialLinks
    ? Object.values(author.fields.socialLinks as Record<string, string>)
    : [];

  const personSchema = {
    "@context": "https://schema.org",
    "@type": "Person",
    name,
    url: SITE_URL,
    email: profile.email,
    jobTitle: "Frontend Engineer",
    ...(socialLinks.length > 0 && { sameAs: socialLinks }),
  };

  const serious = portrait(about?.fields.portraitSerious, `${name}, looking serious`);
  const notSerious = portrait(about?.fields.portraitNotSerious, `${name}, not looking serious`);
  // Until both portraits exist, fall back to one still photo.
  const stillPhoto =
    resolvedAsset(about?.fields.portraitSerious) ?? resolvedAsset(author?.fields.avatar);
  const cmsCaptions = about?.fields.sliderCaptions;
  const captions =
    cmsCaptions?.length === 3
      ? ([cmsCaptions[0], cmsCaptions[1], cmsCaptions[2]] as const)
      : FALLBACK_CAPTIONS;

  const photos = (about?.fields.outsidePhotos ?? [])
    .map(resolvedAsset)
    .filter((asset): asset is Asset<undefined> => asset !== null);

  const stopData = toStopData(stops);
  const hasPortrait = Boolean((serious && notSerious) || stillPhoto);

  return (
    <main className="mx-auto flex min-h-dvh max-w-[calc(48rem+3rem)] flex-col gap-14 px-6 pb-20 pt-7 sm:max-w-[calc(48rem+5rem)] sm:px-10 lg:gap-[72px] lg:pb-24 lg:pt-[72px]">
      <JsonLd schema={personSchema} />

      {/* Rows 1 and 4 are equal spacers, so the intro centres on the portrait
          while the eyebrow can still come first in the mobile stack. */}
      <header
        className={
          hasPortrait
            ? "grid gap-y-4 md:grid-cols-[272px_minmax(0,1fr)] md:grid-rows-[1fr_auto_auto_1fr] md:gap-x-10 md:gap-y-[18px]"
            : "grid gap-y-4 md:gap-y-[18px]"
        }
      >
        <p
          className={`eyebrow flex items-center gap-2 ${hasPortrait ? "md:col-start-2 md:row-start-2" : ""}`}
        >
          <BowlingPinIcon size={16} className="text-red" />
          About
        </p>

        {hasPortrait && (
          <div className="md:col-start-1 md:row-span-4 md:row-start-1">
            {serious && notSerious ? (
              <PortraitSlider serious={serious} notSerious={notSerious} captions={captions} />
            ) : (
              <div className="relative aspect-[342/400] w-full overflow-hidden border-2 border-ink bg-surface shadow-[3px_3px_0_0_rgb(var(--color-ink))] md:aspect-[272/330] md:w-[272px]">
                <ContentfulImage
                  asset={stillPhoto}
                  alt={name}
                  fill
                  priority
                  sizes="(min-width: 768px) 272px, 100vw"
                  className="object-cover"
                />
              </div>
            )}
          </div>
        )}

        <div
          className={`flex flex-col gap-4 md:gap-[18px] ${hasPortrait ? "md:col-start-2 md:row-start-3" : ""}`}
        >
          <h1 className="font-display text-5xl leading-none tracking-tight text-ink xl:text-7xl">
            {name}.
          </h1>
          <p className="max-w-xl text-[16px] leading-[26px] text-ink">
            {about?.fields.tagline ?? FALLBACK_TAGLINE}
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <ResumeLink
              href={profile.resumeUrl}
              placement="about"
              className="btn-primary justify-center"
            >
              Download resume <span aria-hidden="true">↓</span>
            </ResumeLink>
            <a href={`mailto:${profile.email}`} className="btn-secondary justify-center">
              Email me
            </a>
          </div>
        </div>
      </header>

      {stopData.length > 0 && (
        <section aria-labelledby="career-heading" className="flex flex-col">
          <p className="eyebrow flex items-center gap-2">
            <BowlingBallIcon size={16} className="text-teal" />
            Career
          </p>
          <h2
            id="career-heading"
            className="mb-6 font-display text-[44px] leading-none tracking-tight text-ink sm:text-5xl"
          >
            How I got here.
          </h2>
          <Timeline stops={stopData} />
        </section>
      )}

      {principles.length > 0 && (
        <section aria-labelledby="principles-heading" className="flex flex-col gap-5">
          <EyebrowHeading
            id="principles-heading"
            icon={<StarburstIcon size={16} className="text-teal" />}
          >
            How I see things
          </EyebrowHeading>
          <ul className="grid items-start gap-3.5 md:grid-cols-3 md:gap-4">
            {principles.map((principle) => (
              <li
                key={principle.sys.id}
                className="flex flex-col gap-2 border-2 border-ink bg-base p-5"
              >
                <h3 className="font-display text-2xl leading-7 text-ink">
                  {principle.fields.title}
                </h3>
                <p className="text-[13px] leading-5 text-ink-muted">{principle.fields.body}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {photos.length > 0 && (
        <section aria-labelledby="outside-heading" className="flex flex-col gap-5">
          <EyebrowHeading
            id="outside-heading"
            icon={<BowlingPinIcon size={16} className="text-amber" />}
          >
            Outside the keyboard
          </EyebrowHeading>
          <div className="grid grid-cols-2 gap-3">
            {photos.map((photo) => (
              <div
                key={photo.sys.id}
                className="relative h-[180px] overflow-hidden border-2 border-ink bg-surface sm:h-[220px]"
              >
                <ContentfulImage
                  asset={photo}
                  fill
                  sizes="(min-width: 768px) 380px, 50vw"
                  className="object-cover"
                />
              </div>
            ))}
          </div>
          {about?.fields.outsideCaption && (
            <p className="text-[13px] leading-[22px] text-ink-muted">
              {about.fields.outsideCaption}
            </p>
          )}
        </section>
      )}

      <section
        aria-labelledby="objective-heading"
        className="flex flex-col gap-4 border-l-4 border-amber pl-5 sm:pl-7"
      >
        <EyebrowHeading
          id="objective-heading"
          icon={<BowlingBallIcon size={16} className="text-red" />}
        >
          What I&apos;m looking for
        </EyebrowHeading>
        <blockquote className="text-[16px] font-medium italic leading-[26px] text-ink sm:text-xl sm:leading-8">
          &ldquo;{about?.fields.objectiveQuote ?? FALLBACK_OBJECTIVE}&rdquo;
        </blockquote>
        <div className="flex flex-col gap-3 sm:flex-row">
          <a href={`mailto:${profile.email}`} className="btn-primary justify-center">
            Email me
          </a>
          <ResumeLink
            href={profile.resumeUrl}
            placement="about"
            className="btn-secondary justify-center"
          >
            Download resume <span aria-hidden="true">↓</span>
          </ResumeLink>
        </div>
      </section>
    </main>
  );
}
