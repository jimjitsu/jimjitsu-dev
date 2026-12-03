import type { Metadata } from "next";
import Link from "next/link";
import {
  getAllBlogPosts,
  getFeaturedProjects,
  getPrimaryAuthor,
  getSiteSettings,
  getStoryChapters,
  type SkillGroup,
} from "@/lib/contentful";
import { getProfile, type Profile } from "@/lib/site-profile";
import { SITE_URL } from "@/lib/constants";
import { JsonLd } from "@/components/json-ld";
import { JumpBar, type JumpBarItem } from "@/components/jump-bar";
import { ProjectCard } from "@/components/project-card";
import { SectionHeader } from "@/components/section-header";
import { SwipeCarousel } from "@/components/swipe-carousel";
import { HomeSkills } from "@/components/home-skills";
import { TldrCard } from "@/components/tldr-card";
import { ResumeLink } from "@/components/resume-link";
import {
  BowlingBallIcon,
  BowlingPinIcon,
  LaneArrowIcon,
  StarburstIcon,
  StrikeIcon,
} from "@/components/icons";

export const revalidate = 60;

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

const FALLBACK_HERO_TITLE = "Frontend developer";

const FALLBACK_HERO_BIO =
  "I'm a frontend developer focused on performance, accessibility, and design systems. I build mobile-first, lean on progressive enhancement, and love incremental improvements. Hard problems and elegant solutions are my jam.";

const FALLBACK_SKILLS: SkillGroup[] = [
  { label: "Languages", items: ["HTML", "CSS", "JavaScript", "TypeScript"] },
  { label: "Frameworks", items: ["React", "Next.js", "Vue", "Svelte", "jQuery"] },
  { label: "Styling", items: ["Tailwind CSS", "Bootstrap", "Foundation"] },
  { label: "Tooling", items: ["Webpack", "Node.js", "npm", "Grunt", "Gulp", "GSAP", "Git"] },
  { label: "CMS", items: ["Contentful", "Kentico", "Sitecore", "Wordpress"] },
  { label: "AI", items: ["Claude Code", "Cursor", "GitHub Copilot"] },
];

const FALLBACK_ATTRIBUTES: string[] = [
  "Design systems development and governance",
  "Web performance optimization",
  "Accessibility (WCAG 2.1 AA)",
  "Agile / user story refinement",
  "Cross-functional collaboration with UX and design",
  "Freelance developer hiring and management",
];

// Rotates through the three accent colors so the cards have a bowling-stripe rhythm.
const ACCENT_CYCLE = ["red", "teal", "amber"] as const;

type Projects = Awaited<ReturnType<typeof getFeaturedProjects>>["items"];
type Posts = Awaited<ReturnType<typeof getAllBlogPosts>>["items"];
type Chapters = Awaited<ReturnType<typeof getStoryChapters>>["items"];

/**
 * Home page: hero, jump bar, then six full-bleed sections on alternating
 * backgrounds. The jump bar's ids are the section ids below.
 */
export default async function HomePage() {
  const [{ items: projects }, { items: allPosts }, { items: chapters }, author, settings, profile] =
    await Promise.all([
      getFeaturedProjects({ limit: 3 }),
      getAllBlogPosts(),
      // Optional section: a Contentful error here (e.g. an environment without
      // the storyChapter type) drops the section instead of failing the page.
      getStoryChapters({ limit: 3 }).catch(() => ({ items: [] as Chapters })),
      getPrimaryAuthor(),
      getSiteSettings(),
      getProfile(),
    ]);
  const posts = allPosts.slice(0, 3);

  const socialLinks = author?.fields.socialLinks
    ? Object.values(author.fields.socialLinks as Record<string, string>)
    : [];

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Jim Tierney — Frontend Engineer",
    url: SITE_URL,
  };

  const personSchema = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: author?.fields.name ?? "Jim Tierney",
    url: SITE_URL,
    email: profile.email,
    jobTitle: "Frontend Engineer",
    ...(socialLinks.length > 0 && { sameAs: socialLinks }),
  };

  const jumpItems: JumpBarItem[] = [
    { id: "tldr", label: "TL;DR" },
    { id: "projects", label: "Projects" },
    { id: "skills", label: "Skills" },
    { id: "story", label: "My story" },
    { id: "writing", label: "Writing" },
    { id: "contact", label: "Contact" },
  ];

  return (
    <main className="flex flex-col">
      <JsonLd schema={websiteSchema} />
      <JsonLd schema={personSchema} />

      <HeroSection
        title={settings?.fields.heroTitle ?? FALLBACK_HERO_TITLE}
        bio={settings?.fields.heroBio ?? FALLBACK_HERO_BIO}
      />

      {/* After the hero at lg; below lg it is the chip row under the header. */}
      <JumpBar items={jumpItems} className="max-lg:-order-1" />

      <Section id="tldr" bg="surface" labelledBy="tldr-heading" className="lg:pb-[72px] lg:pt-16">
        <div className="flex flex-col gap-6">
          <p className="eyebrow flex items-center gap-2">
            <BowlingBallIcon size={16} className="text-teal" />
            The short version
          </p>
          <TldrCard profile={profile} />
        </div>
      </Section>

      <Section id="projects" bg="base" labelledBy="projects-heading">
        <FeaturedProjects projects={projects} />
      </Section>

      <Section id="skills" bg="surface" labelledBy="skills-heading">
        <HomeSkills
          headingId="skills-heading"
          core={profile.coreSkills}
          also={profile.alsoSkills}
          groups={settings?.fields.skills ?? FALLBACK_SKILLS}
          attributes={settings?.fields.attributes ?? FALLBACK_ATTRIBUTES}
        />
      </Section>

      <Section id="story" bg="base" labelledBy="story-heading">
        <LongVersion chapters={chapters} />
      </Section>

      <Section id="writing" bg="surface" labelledBy="writing-heading">
        <RecentWriting posts={posts} />
      </Section>

      <Section id="contact" bg="base" labelledBy="contact-heading" className="lg:pb-24">
        <Contact profile={profile} />
      </Section>
    </main>
  );
}

/** Inline padding shared by the hero and every section. */
const SECTION_INLINE = "px-6 sm:px-8 lg:px-[clamp(48px,9vw,128px)]";

/**
 * Full-bleed section: carries its own background, boxes content at 896px, and
 * is a jump-bar target (scroll margin clears the sticky bar; focusable so the
 * jump bar can move focus with the scroll).
 */
function Section({
  id,
  bg,
  labelledBy,
  className = "",
  children,
}: {
  id: string;
  bg: "base" | "surface";
  labelledBy: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      tabIndex={-1}
      className={`scroll-mt-[116px] border-t border-ink/10 py-14 outline-none lg:scroll-mt-[68px] lg:py-[88px] ${SECTION_INLINE} ${
        bg === "surface" ? "bg-surface" : "bg-base"
      } ${className}`}
    >
      <div className="mx-auto max-w-4xl">{children}</div>
    </section>
  );
}

function HeroSection({ title, bio }: { title: string; bio: string }) {
  return (
    <section
      aria-labelledby="hero-heading"
      className={`overflow-hidden bg-base pb-12 pt-10 lg:pb-[72px] lg:pt-20 ${SECTION_INLINE}`}
    >
      <div className="relative mx-auto flex max-w-4xl flex-col gap-5 lg:gap-6">
        {/* Decorative sparkles float behind the heading, clipped by the section. */}
        <StarburstIcon
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-10 size-[260px] text-amber/20 lg:-right-10 lg:size-[320px]"
        />
        <p className="eyebrow relative flex items-center gap-2">
          <BowlingPinIcon size={16} className="text-red" />
          Jim Tierney · Frontend lead
        </p>
        <h1
          id="hero-heading"
          className="display-heading relative xl:text-[80px] xl:tracking-[-2px]"
        >
          {title}
        </h1>
        <p className="relative max-w-[640px] text-sm leading-[22px] text-ink-muted sm:text-[16px] sm:leading-[26px]">
          {bio}
        </p>
        <div className="relative flex flex-col gap-4 sm:flex-row">
          <Link href="/projects" className="btn-primary justify-center">
            See projects
            <LaneArrowIcon size={14} className="rotate-90" />
          </Link>
          <Link href="/about" className="btn-secondary justify-center">
            Read my story
          </Link>
        </div>
      </div>
    </section>
  );
}

function FeaturedProjects({ projects }: { projects: Projects }) {
  return (
    <div className="flex flex-col gap-6">
      <SectionHeader
        id="projects-heading"
        eyebrow="Selected work"
        icon={<StrikeIcon size={16} className="text-red" />}
        title="Featured projects."
        seeAllHref="/projects"
        seeAllLabel="All projects"
        seeAllShortLabel="All"
      />
      {projects.length === 0 ? (
        <p className="text-sm text-ink-muted">
          Mark a few projects as <code>Featured</code> in Contentful to populate this section.
        </p>
      ) : (
        <SwipeCarousel className="sm:grid-cols-2 xl:grid-cols-3">
          {projects.map((project, index) => (
            <ProjectCard
              key={project.sys.id}
              project={project}
              accent={ACCENT_CYCLE[index % ACCENT_CYCLE.length]}
              text="outcome"
              sizes="(min-width: 1280px) 300px, (min-width: 640px) 50vw, 300px"
            />
          ))}
        </SwipeCarousel>
      )}
    </div>
  );
}

function LongVersion({ chapters }: { chapters: Chapters }) {
  return (
    <div className="flex flex-col gap-6">
      <SectionHeader
        id="story-heading"
        eyebrow="The long version"
        icon={<BowlingBallIcon size={16} className="text-teal" />}
        title="How I got here."
        seeAllHref="/about"
        seeAllLabel="Read the full story"
        seeAllDesktopOnly
      />
      {chapters.length > 0 && (
        <ul className="grid gap-5 xl:grid-cols-3 xl:gap-6">
          {chapters.map((chapter) => {
            const { title, label, line, link } = chapter.fields;
            const anchor = link && "fields" in link ? link.fields.anchorId : null;
            return (
              <li key={chapter.sys.id} className="flex">
                <Link
                  href={anchor ? `/about#${anchor}` : "/about"}
                  className="flex w-full flex-col gap-2 border-2 border-ink bg-base p-5 transition hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-base"
                >
                  <span className="font-eyebrow text-[10px] font-bold uppercase tracking-[1.2px] text-ink-muted">
                    {label}
                  </span>
                  <h3 className="font-display text-2xl leading-7 text-ink">{title}</h3>
                  {line && <p className="text-[13px] leading-5 text-ink-muted">{line}</p>}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <Link href="/about" className="btn-secondary justify-center sm:hidden">
        Read the full story <span aria-hidden="true">→</span>
      </Link>
    </div>
  );
}

function formatPostDate(date: string) {
  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function RecentWriting({ posts }: { posts: Posts }) {
  return (
    <div className="flex flex-col gap-6">
      <SectionHeader
        id="writing-heading"
        eyebrow="From the blog"
        icon={<BowlingPinIcon size={16} className="text-amber" />}
        title="Recent writing."
        seeAllHref="/blog"
        seeAllLabel="All posts"
        seeAllShortLabel="All"
      />
      {posts.length === 0 ? (
        <p className="text-sm text-ink-muted">
          No blog posts yet — publish one in Contentful and it&apos;ll show up here.
        </p>
      ) : (
        <ul>
          {posts.map((post) => {
            const { title, slug, publishDate } = post.fields;
            return (
              <li key={post.sys.id} className="border-b border-ink/15">
                <Link
                  href={`/blog/${slug}`}
                  className="group flex flex-col gap-1 py-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber sm:flex-row sm:items-center sm:gap-6"
                >
                  {publishDate && (
                    <time
                      dateTime={publishDate}
                      className="shrink-0 font-eyebrow text-xs font-medium text-ink-muted sm:w-[120px]"
                    >
                      {formatPostDate(publishDate)}
                    </time>
                  )}
                  <h3 className="min-w-0 flex-1 font-display text-xl leading-[26px] text-ink decoration-amber decoration-2 underline-offset-4 group-hover:underline">
                    {title}
                  </h3>
                  <span
                    aria-hidden="true"
                    className="hidden font-eyebrow text-[16px] font-bold text-ink transition group-hover:translate-x-1 sm:inline"
                  >
                    →
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

const CONTACT_CARD = "flex flex-col gap-3 border-2 border-ink bg-base p-6";

function Contact({ profile }: { profile: Profile }) {
  const projectMailto = `mailto:${profile.email}?subject=${encodeURIComponent("Freelance project")}`;

  return (
    <div className="flex flex-col gap-6">
      <SectionHeader
        id="contact-heading"
        eyebrow="Get in touch"
        icon={<BowlingBallIcon size={16} className="text-red" />}
        title="Let's talk."
      />
      <div className="grid gap-5 md:grid-cols-2 md:gap-6">
        <div className={CONTACT_CARD}>
          <h3 className="font-display text-[28px] leading-[30px] text-ink">Hiring full-time?</h3>
          <p className="text-[13px] leading-5 text-ink-muted">
            Resume, LinkedIn, and what kind of team I&apos;m looking for.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <ResumeLink href={profile.resumeUrl} placement="contact" className="btn-primary">
              Download resume <span aria-hidden="true">↓</span>
            </ResumeLink>
            {profile.linkedinUrl && (
              <a
                href={profile.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary"
              >
                LinkedIn <span aria-hidden="true">↗</span>
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            )}
          </div>
        </div>
        <div className={CONTACT_CARD}>
          <h3 className="font-display text-[28px] leading-[30px] text-ink">
            Have a freelance project?
          </h3>
          <p className="text-[13px] leading-5 text-ink-muted">
            Tell me the scope, timeline and stack. I&apos;ll get back to you within a day.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <a href={projectMailto} className="btn-primary">
              Email me about a project
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
