/**
 * Migration 0003 — Redesign content model.
 *
 * Extends:
 *   - project        (+ outcome, platform, comingSoon; coverImage/summary no
 *                     longer required so "coming soon" stubs can be published)
 *
 * Creates:
 *   - siteProfile    (singleton — status, role line, TL;DR, skills tiers, Jimbo-t chips)
 *   - timelineStop   (one era on the About career timeline)
 *   - storyChapter   (Home "How I got here" teaser card)
 *   - principle      (About "How I see things" card)
 *   - aboutPage      (singleton — portrait pair, captions, photos, objective quote)
 *
 * Deviations from the handoff spec, on purpose:
 *   - No project.timelineStop back-reference: timelineStop.projects is the single
 *     ordered source of truth (a two-way link would drift).
 *   - Skill tiers live on siteProfile as coreSkills / alsoSkills lists, because
 *     the Home lists ("CSS / Sass", "Design systems") aren't a subset of the
 *     siteSettings.skills groups, which stay as the "Full toolkit".
 *   - timelineStop.story is markdown Long text (like every other body field),
 *     not rich text, so it renders through MarkdownContent.
 *
 * Run via:
 *   node scripts/run-migration.cjs migrations/0003-redesign-content-model.cjs
 * Then seed: node scripts/seed-redesign.cjs
 *
 * @param {import('contentful-migration').default} migration
 */
module.exports = function (migration) {
  const SLUG = "^[a-z0-9]+(?:-[a-z0-9]+)*$";

  // ---------- Project (extend) ----------
  const project = migration.editContentType("project");

  project
    .createField("outcome")
    .name("Outcome (card line)")
    .type("Symbol")
    .required(false)
    .validations([{ size: { max: 120 } }]);

  project
    .createField("platform")
    .name("Platform (shown after role)")
    .type("Symbol")
    .required(false);

  project
    .createField("comingSoon")
    .name("Coming soon (no detail page)")
    .type("Boolean")
    .required(false);

  // Coming-soon stubs have no cover or summary yet.
  project.editField("coverImage").required(false);
  project.editField("summary").required(false);

  // ---------- SiteProfile (singleton) ----------
  const siteProfile = migration
    .createContentType("siteProfile")
    .name("Site profile")
    .description("Status, role line, TL;DR and Jimbo-t chips (singleton — only create one entry).")
    .displayField("internalName");

  siteProfile.createField("internalName").name("Internal name").type("Symbol").required(true);
  siteProfile.createField("roleLine").name("Role line").type("Symbol").required(false);
  siteProfile
    .createField("statusText")
    .name("Status text (sidebar pill)")
    .type("Symbol")
    .required(false);
  siteProfile
    .createField("statusShortText")
    .name("Status text, short (mobile header)")
    .type("Symbol")
    .required(false);
  siteProfile.createField("showStatus").name("Show status").type("Boolean").required(false);

  siteProfile
    .createField("tldrLookingFor")
    .name("TL;DR — Looking for")
    .type("Symbol")
    .required(false);
  siteProfile.createField("tldrStrengths").name("TL;DR — Strengths").type("Symbol").required(false);
  siteProfile
    .createField("tldrExperience")
    .name("TL;DR — Experience")
    .type("Symbol")
    .required(false);
  siteProfile.createField("tldrBased").name("TL;DR — Based").type("Symbol").required(false);
  siteProfile.createField("tldrAvailable").name("TL;DR — Available").type("Symbol").required(false);
  siteProfile.createField("tldrUpdated").name("TL;DR — Updated").type("Date").required(false);

  siteProfile
    .createField("resume")
    .name("Resume (PDF)")
    .type("Link")
    .linkType("Asset")
    .required(false);
  siteProfile.createField("linkedinUrl").name("LinkedIn URL").type("Symbol").required(false);
  siteProfile.createField("email").name("Email").type("Symbol").required(false);

  siteProfile
    .createField("jimboSuggestions")
    .name("Jimbo-t suggestion chips")
    .type("Array")
    .items({ type: "Symbol" })
    .required(false)
    .validations([{ size: { max: 3 } }]);

  siteProfile
    .createField("coreSkills")
    .name("Skills — core")
    .type("Array")
    .items({ type: "Symbol" })
    .required(false);

  siteProfile
    .createField("alsoSkills")
    .name("Skills — also comfortable with")
    .type("Array")
    .items({ type: "Symbol" })
    .required(false);

  // ---------- TimelineStop ----------
  const timelineStop = migration
    .createContentType("timelineStop")
    .name("Timeline stop")
    .description("One era on the About career timeline.")
    .displayField("title");

  timelineStop.createField("title").name("Title").type("Symbol").required(true);

  timelineStop
    .createField("anchorId")
    .name("Anchor id (deep link, e.g. hanson-dodge)")
    .type("Symbol")
    .required(true)
    .validations([{ unique: true }, { regexp: { pattern: SLUG } }]);

  timelineStop.createField("yearLabel").name("Year label").type("Symbol").required(true);
  timelineStop.createField("roles").name("Roles line").type("Symbol").required(false);
  timelineStop.createField("story").name("Story (markdown)").type("Text").required(false);

  timelineStop
    .createField("projects")
    .name("Projects from this era")
    .type("Array")
    .items({ type: "Link", linkType: "Entry", validations: [{ linkContentType: ["project"] }] })
    .required(false);

  timelineStop
    .createField("posts")
    .name("Posts from this era")
    .type("Array")
    .items({ type: "Link", linkType: "Entry", validations: [{ linkContentType: ["blogPost"] }] })
    .required(false);

  timelineStop
    .createField("order")
    .name("Sort order (oldest first)")
    .type("Integer")
    .required(false);

  timelineStop.changeFieldControl("story", "builtin", "markdown");

  // ---------- StoryChapter ----------
  const storyChapter = migration
    .createContentType("storyChapter")
    .name("Story chapter")
    .description("Home 'How I got here' teaser card. Home shows the first three.")
    .displayField("title");

  storyChapter.createField("title").name("Title").type("Symbol").required(true);
  storyChapter.createField("label").name("Label (e.g. Ch. 1)").type("Symbol").required(true);
  storyChapter.createField("line").name("One-line summary").type("Symbol").required(false);

  storyChapter
    .createField("link")
    .name("Timeline stop to link to")
    .type("Link")
    .linkType("Entry")
    .validations([{ linkContentType: ["timelineStop"] }])
    .required(false);

  storyChapter.createField("order").name("Sort order").type("Integer").required(false);

  // ---------- Principle ----------
  const principle = migration
    .createContentType("principle")
    .name("Principle")
    .description("About 'How I see things' card. About shows the first three.")
    .displayField("title");

  principle.createField("title").name("Title").type("Symbol").required(true);
  principle.createField("body").name("Body").type("Text").required(true);
  principle.createField("order").name("Sort order").type("Integer").required(false);

  // ---------- AboutPage (singleton) ----------
  const aboutPage = migration
    .createContentType("aboutPage")
    .name("About page")
    .description("About page content (singleton — only create one entry).")
    .displayField("internalName");

  aboutPage.createField("internalName").name("Internal name").type("Symbol").required(true);
  aboutPage.createField("tagline").name("Tagline").type("Symbol").required(false);

  aboutPage
    .createField("portraitSerious")
    .name("Portrait — serious")
    .type("Link")
    .linkType("Asset")
    .required(false);

  aboutPage
    .createField("portraitNotSerious")
    .name("Portrait — not serious (same size and framing)")
    .type("Link")
    .linkType("Asset")
    .required(false);

  aboutPage
    .createField("sliderCaptions")
    .name("Slider captions (serious, middle, not serious)")
    .type("Array")
    .items({ type: "Symbol" })
    .required(false)
    .validations([{ size: { min: 3, max: 3 } }]);

  aboutPage
    .createField("outsidePhotos")
    .name("Outside the keyboard photos")
    .type("Array")
    .items({ type: "Link", linkType: "Asset" })
    .required(false)
    .validations([{ size: { max: 2 } }]);

  aboutPage
    .createField("outsideCaption")
    .name("Outside the keyboard caption")
    .type("Symbol")
    .required(false);
  aboutPage.createField("objectiveQuote").name("Objective quote").type("Text").required(false);
};
