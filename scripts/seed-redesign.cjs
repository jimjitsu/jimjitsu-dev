/**
 * Seed the redesign content (run after migration 0003).
 *
 *   node scripts/seed-redesign.cjs                      # create + publish seed entries
 *   node scripts/seed-redesign.cjs --publish-coming-soon # also publish the coming-soon project stubs
 *
 * Safe to re-run: entries use fixed ids and anything that already exists is
 * left untouched, so edits made in Contentful are never overwritten.
 *
 * Coming-soon project stubs are created as DRAFTS by default. Publish them only
 * once the site code that filters `comingSoon` out of project lists is deployed
 * — older code would list them (with no cover image) on /projects.
 */
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

const env = Object.fromEntries(
  readFileSync(join(__dirname, "..", ".env.local"), "utf8")
    .split(/\r?\n/)
    .filter((line) => line.trim() && !line.startsWith("#") && line.includes("="))
    .map((line) => {
      const idx = line.indexOf("=");
      return [line.slice(0, idx).trim(), line.slice(idx + 1).trim()];
    }),
);

const { CONTENTFUL_SPACE_ID, CONTENTFUL_ENVIRONMENT, CONTENTFUL_MANAGEMENT_TOKEN } = env;
const BASE = `https://api.contentful.com/spaces/${CONTENTFUL_SPACE_ID}/environments/${CONTENTFUL_ENVIRONMENT}`;
const LOCALE = "en-US";
const PUBLISH_COMING_SOON = process.argv.includes("--publish-coming-soon");

async function cma(method, path, { body, headers } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      Authorization: `Bearer ${CONTENTFUL_MANAGEMENT_TOKEN}`,
      "Content-Type": "application/vnd.contentful.management.v1+json",
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 404) return null;
  const json = await res.json();
  if (!res.ok) {
    throw new Error(`${method} ${path} → ${res.status}: ${JSON.stringify(json.details ?? json)}`);
  }
  return json;
}

const localize = (fields) =>
  Object.fromEntries(
    Object.entries(fields)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => [k, { [LOCALE]: v }]),
  );

const link = (id) => ({ sys: { type: "Link", linkType: "Entry", id } });

const publish = (entry) =>
  cma("PUT", `/entries/${entry.sys.id}/published`, {
    headers: { "X-Contentful-Version": String(entry.sys.version) },
  });

/** Create an entry with a fixed id unless it already exists. */
async function ensure(id, contentType, fields, { publish: shouldPublish = true } = {}) {
  let entry = await cma("GET", `/entries/${id}`);
  if (entry) {
    const isDraft = !entry.sys.publishedVersion;
    if (isDraft && shouldPublish) {
      await publish(entry);
      console.log(`published ${contentType}/${id} (already existed as draft)`);
    } else {
      console.log(`skip      ${contentType}/${id} (exists)`);
    }
    return;
  }
  entry = await cma("PUT", `/entries/${id}`, {
    headers: { "X-Contentful-Content-Type": contentType },
    body: { fields: localize(fields) },
  });
  if (shouldPublish) await publish(entry);
  console.log(`${shouldPublish ? "created+published" : "created draft"} ${contentType}/${id}`);
}

/** Find an existing entry id by content type + slug. */
async function idBySlug(contentType, slug) {
  const res = await cma("GET", `/entries?content_type=${contentType}&fields.slug=${slug}&limit=1`);
  const id = res?.items[0]?.sys.id;
  if (!id) console.warn(`warn      ${contentType} with slug "${slug}" not found — link skipped`);
  return id;
}

/** Fill empty fields on an existing project; never overwrites a value. */
async function fillProject(slug, values) {
  const res = await cma("GET", `/entries?content_type=project&fields.slug=${slug}&limit=1`);
  const entry = res?.items[0];
  if (!entry)
    return console.warn(`warn      project "${slug}" not found — outcome/platform skipped`);

  const missing = Object.entries(values).filter(([k]) => entry.fields[k]?.[LOCALE] === undefined);
  if (missing.length === 0) return console.log(`skip      project/${slug} (fields already set)`);

  // Only republish if the entry had no unpublished edits of its own.
  const wasClean =
    entry.sys.publishedVersion && entry.sys.version === entry.sys.publishedVersion + 1;
  for (const [k, v] of missing) entry.fields[k] = { [LOCALE]: v };
  const updated = await cma("PUT", `/entries/${entry.sys.id}`, {
    headers: { "X-Contentful-Version": String(entry.sys.version) },
    body: { fields: entry.fields },
  });
  if (wasClean) await publish(updated);
  console.log(
    `updated   project/${slug} (${missing.map(([k]) => k).join(", ")})${wasClean ? "" : " — left as draft changes: entry had unpublished edits"}`,
  );
}

async function main() {
  console.log(`Seeding ${CONTENTFUL_SPACE_ID}/${CONTENTFUL_ENVIRONMENT}\n`);

  // ---- Existing projects: card outcome + platform (drafts from the comps) ----
  await fillProject("visit-utah", {
    outcome: "Editors build visually rich story pages without a developer for every new layout.",
    platform: "design system",
  });
  await fillProject("sv-sb", {
    outcome: "Two responsive resort sites built in parallel on Kentico.",
    platform: "Kentico",
  });
  await fillProject("mcw-edu", {
    outcome: "Responsive website and design system built on Sitecore.",
    platform: "Sitecore",
  });

  // ---- Coming-soon project stubs (drafts unless --publish-coming-soon) ----
  const comingSoon = [
    ["project-mgic", "MGIC", "mgic"],
    ["project-bristol-health", "Bristol Health", "bristol-health"],
    ["project-asq", "ASQ", "asq"],
  ];
  for (const [id, title, slug] of comingSoon) {
    await ensure(
      id,
      "project",
      { title, slug, comingSoon: true },
      { publish: PUBLISH_COMING_SOON },
    );
  }

  // ---- Site profile ----
  await ensure("siteProfile", "siteProfile", {
    internalName: "Site profile",
    roleLine: "Frontend lead · design systems · accessibility",
    statusText: "Open to full-time & freelance",
    statusShortText: "Open to work",
    showStatus: true,
    tldrLookingFor: "Senior / lead frontend role on a product team, or freelance FE projects",
    tldrStrengths:
      "Design systems · web performance · accessibility (WCAG 2.1 AA) · leading FE teams",
    tldrExperience: "Hanson Dodge (9 yrs, Frontend Team Lead) · ascedia · Smart Marketing",
    tldrBased: "Milwaukee, WI (CST) · remote-friendly",
    tldrAvailable: "Now · full-time or freelance",
    tldrUpdated: "2026-12-01",
    linkedinUrl: "https://www.linkedin.com/in/jimbo-c-tierney/",
    email: "jimbo.c.tierney@gmail.com",
    jimboSuggestions: ["Strongest skills?", "Proudest project?", "Full-time or freelance?"],
    coreSkills: [
      "HTML",
      "CSS / Sass",
      "JavaScript",
      "TypeScript",
      "React / Next.js",
      "Design systems",
      "Accessibility",
      "Web performance",
    ],
    alsoSkills: [
      "Vue",
      "Svelte",
      "Tailwind CSS",
      "Contentful",
      "Sitecore",
      "Kentico",
      "WordPress",
      "GSAP",
      "Claude Code",
      "Cursor",
    ],
  });

  // ---- Timeline stops ----
  const projectLinks = async (...slugs) =>
    (await Promise.all(slugs.map((s) => idBySlug("project", s)))).filter(Boolean).map(link);
  const postLinks = async (...slugs) =>
    (await Promise.all(slugs.map((s) => idBySlug("blogPost", s)))).filter(Boolean).map(link);

  await ensure("stop-first-website", "timelineStop", {
    title: "Fine arts degree → first website",
    anchorId: "first-website",
    yearLabel: "Early 2000s",
    roles: "Built a site to show off my art. People asked about the site instead.",
    story: [
      "When I was in art class in grade school doing figure drawing, I had an older art teacher tell me how artists were always employable, because even if you weren't gonna be out there selling artwork, advertising agencies would always need someone who could render out imagery. Photoshop came out either that year or the year after.",
      "When I got out of college (with a fine arts degree) and wanted to promote my work, I made myself a website to do so. Everyone I talked to asked me more questions about the website than they did about my art. Eventually I said screw it, and leaned into tech, and I haven't really looked back since.",
    ].join("\n\n"),
    projects: await projectLinks("my-first-website"),
    order: 1,
  });

  await ensure("stop-smart-marketing", "timelineStop", {
    title: "Smart Marketing for Small Businesses",
    anchorId: "smart-marketing",
    yearLabel: "2006 – 2010",
    roles: "Graphic designer → creative director → frontend web developer · 4.5 yrs",
    order: 2,
  });

  await ensure("stop-ascedia", "timelineStop", {
    title: "ascedia",
    anchorId: "ascedia",
    yearLabel: "2010 – 2016",
    roles: "Frontend dev → frontend supervisor → technical team lead · 5.5 yrs",
    order: 3,
  });

  await ensure("stop-hanson-dodge", "timelineStop", {
    title: "Hanson Dodge",
    anchorId: "hanson-dodge",
    yearLabel: "2016 – 2025",
    roles: "Frontend Team Lead · ~9 yrs",
    // story: to be written in Contentful.
    projects: [
      ...(await projectLinks("visit-utah", "sv-sb", "mcw-edu")),
      ...comingSoon.map(([id]) => link(id)),
    ],
    order: 4,
  });

  await ensure("stop-now", "timelineStop", {
    title: "Now",
    anchorId: "now",
    yearLabel: "Aug 2025 →",
    roles: "Re-evaluating, building, writing, and looking for the next team.",
    story: [
      "I've spent the last almost 20 years working in advertising agencies and working on all kinds of projects. Ideally I'll even post about them on this website eventually.",
      "In August of 2025, my position at the last agency was terminated due to a lack of billable work for a full-time frontend developer, and I wasn't interested in shifting to part-time or freelance work.",
      "Since then, while looking for my next opportunity, I've been taking time to re-evaluate my existence, think about what it is I care about, and consider where I want to go from here.",
    ].join("\n\n"),
    posts: await postLinks("building-a-portfolio-site-with-ai-an-introduction", "my-digitial-twin"),
    order: 5,
  });

  // ---- Story chapters (Home) ----
  await ensure("chapter-1", "storyChapter", {
    title: "Art school kid",
    label: "Ch. 1",
    line: "Built a site to promote my art. People asked about the site instead.",
    link: link("stop-first-website"),
    order: 1,
  });
  await ensure("chapter-2", "storyChapter", {
    title: "Agency years",
    label: "Ch. 2",
    line: "Designer → frontend dev → team lead, across three agencies.",
    link: link("stop-smart-marketing"),
    order: 2,
  });
  await ensure("chapter-3", "storyChapter", {
    title: "What's next",
    label: "Ch. 3",
    line: "Looking for a team with hard problems to solve and plenty to learn.",
    link: link("stop-now"),
    order: 3,
  });

  // ---- Principles (About) ----
  await ensure("principle-visual", "principle", {
    title: "Visual person first",
    body: "I come from a visual arts background; code exists to realize the creative vision.",
    order: 1,
  });
  await ensure("principle-everyone", "principle", {
    title: "Everyone can use it",
    body: "Championing users, including people with disabilities, whenever possible.",
    order: 2,
  });
  await ensure("principle-pragmatic", "principle", {
    title: 'Pragmatic, not "pixel-perfect"',
    body: "Responsive design means intent over exact pixels. Code quality still matters.",
    order: 3,
  });

  // ---- About page ----
  await ensure("aboutPage", "aboutPage", {
    internalName: "About page",
    tagline: "I try to take my work seriously without taking myself too seriously.",
    sliderCaptions: ["Serious Jim.", "Mostly serious. Ish.", "Not-serious Jim."],
    outsideCaption: "Brazilian jiu jitsu, and the occasional piece of decidedly non-martial art.",
    objectiveQuote:
      "I'm looking for an opportunity to join an engineering team with hard problems to solve, plenty of things to learn, and goals to regularly work to make sites, apps, and software better and incrementally improve everything.",
  });

  console.log("\nDone.");
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
