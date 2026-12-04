# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
pnpm dev                  # start Next.js dev server
pnpm storybook            # start Storybook dev server (port 6006)
pnpm build-storybook      # build static Storybook site
pnpm build                # production build
pnpm typecheck            # tsc --noEmit
pnpm lint                 # ESLint
pnpm format               # Prettier (write)
pnpm format:check         # Prettier (check only)
pnpm test                 # Vitest unit tests (run once)
pnpm test:watch           # Vitest watch mode
pnpm test:e2e             # Playwright e2e tests (starts dev server automatically)
pnpm test:e2e:ui          # Playwright UI mode

# Contentful migrations
pnpm contentful:migrate:initial                        # run 0001-initial-content-types.cjs
node scripts/run-migration.cjs migrations/<file>.cjs   # run any migration directly
pnpm contentful:seed:redesign                          # seed redesign entries (idempotent; skips existing)
```

**Testing layout:**

- Unit tests live in `src/__tests__/` and match `**/*.test.ts`. Run with `pnpm test`.
- E2e tests live in `e2e/` and match `**/*.spec.ts`. Run with `pnpm test:e2e`.
- Playwright starts `pnpm dev` automatically; it reuses an already-running server in local dev.

**Storybook layout:**

- Stories live in `src/stories/` and match `**/*.stories.tsx`. Run with `pnpm storybook`.
- Contentful mock factories are in `src/stories/mocks/contentful.ts`.
- Story types (`Meta`, `StoryObj`, `Decorator`) come from `@storybook/react`, not `@storybook/nextjs`.
- Dark mode: no toolbar toggle — `withThemeByMediaQuery` was removed in `@storybook/addon-themes@10`. Stories respect the actual OS `prefers-color-scheme`, which matches how the site works.
- `@storybook/addon-essentials` is **incompatible** with `storybook@10` — do not add it. Use `@storybook/addon-docs@^10` instead.
- Test utilities (`userEvent`, `expect`) import from `"storybook/test"`, not `"@storybook/test"`.

## Architecture

### Routing & layout

All pages live in `src/app/` using the Next.js App Router. There are two shells, split at `lg` (1024px): a fixed sidebar rail at `lg` and up, and a sticky header + drawer + bottom action bar below it. The pieces:

- **`Sidebar`** (`src/components/sidebar.tsx`) — server component; sidebar v2 content (identity, status pill, Jimbo-t box, nav tracks, Resume + Email, social links). Reads `getProfile()` and `SiteSettings`.
- **`SidebarShell`** (`src/components/sidebar-shell.tsx`) — client component; renders the mobile header and owns the drawer (open/close state, scrim, focus trap, route-change auto-close, body scroll lock). The same `<aside>` is the desktop rail and the mobile drawer; it is only a modal `dialog` while open as a drawer.
- **`SidebarNav`** (`src/components/sidebar-nav.tsx`) — client; the fixed "short version / long version" links with `aria-current`. Nav is code-defined; `siteSettings.navLinks` is no longer read.
- **`MobileActionBar`** (`src/components/mobile-action-bar.tsx`) — fixed bottom bar below `lg` (Resume · Email · Ask Jimbo-t).
- **`getProfile()`** (`src/lib/site-profile.ts`) — the `siteProfile` singleton resolved to plain values with fallbacks, wrapped in React `cache`. Use it instead of `getSiteProfile()` in components.
- **`ResumeLink`** — every resume button; fires a `resume_download` analytics event with its placement.

**Home** (`src/app/page.tsx`) is the hero plus six full-bleed sections whose ids (`tldr`, `projects`, `skills`, `story`, `writing`, `contact`) are the targets of `JumpBar` (`src/components/jump-bar.tsx`) — a sticky scroll-spy nav that is an ink bar at `lg` and a chip row under the mobile header below it. Adding or renaming a section means updating the `jumpItems` list. `text-base` is ambiguous here (font size _and_ the `base` colour): use `text-[rgb(var(--color-base))]` for the colour.

**About** (`src/app/about/page.tsx`) is one 768px column: portrait + intro, the career `Timeline` (`src/components/timeline.tsx`, client — stops collapse by default, the one named in the URL hash opens; each stop's id is `timelineStop.anchorId`, which Home's story chapters deep-link to), principles, photos and the objective quote. `PortraitSlider` only renders when both `aboutPage` portraits exist; otherwise a single still (serious portrait, else the author avatar) is shown. Both components ship a `<noscript>` rule so content is visible without JS.

`RootLayout` wraps children in `lg:pl-72` so page content clears the fixed sidebar on desktop, and adds bottom padding below `lg` to clear the action bar.

### Contentful integration

All CMS logic lives in `src/lib/contentful.ts`. Key patterns:

- **TypeScript skeletons** (`ProjectSkeleton`, `BlogPostSkeleton`, etc.) mirror the content types defined in `migrations/0001-initial-content-types.cjs`. If you add a field in a migration, add it to the skeleton.
- **Coming-soon projects** (`project.comingSoon`) are stubs with no cover, summary or detail page. `getAllProjects`, `getFeaturedProjects` and `getProjectBySlug` exclude them (`isListedProject`); they only surface as "soon" chips through `timelineStop.projects`.
- **Two clients** — delivery (published) and preview (drafts), both lazily created. Always go through `getClient(draft?)` rather than importing clients directly, so pages can opt into preview mode.
- **Lazy init / graceful degradation** — importing the module never throws. `getClient()` returns `null` when the required env vars are absent, and the fetch helpers degrade to empty results (`{ items: [] }` / `null`). This lets `next build` and CI on Dependabot/fork PRs (which don't get repo secrets) succeed against a content-less CMS. Copy `.env.local.example` to `.env.local` for real content locally.
- Environment vars use `CONTENTFUL_ENVIRONMENT` (defaults to `master`). The active environment for this project is `jimjitsu-dev`.

**Draft Mode preview:** `/api/draft?secret=<CONTENTFUL_PREVIEW_SECRET>&slug=/blog/<slug>` enables Next.js Draft Mode (guarded by the secret) so the preview client serves drafts; `/api/draft/disable` exits. Content pages read `draftMode()` and pass `{ draft }` to the fetchers. Set Contentful's entry preview URL to the `/api/draft` endpoint.

### Static generation

Every dynamic route (`/blog/[slug]`, `/projects/[slug]`) exports `generateStaticParams()` to pre-render at build time. New dynamic route segments need this or they'll 404 in production.

### Markdown rendering

`src/components/MarkdownContent` is an **async server component** that runs the full unified pipeline: `remark-parse → remark-gfm → remark-rehype → rehype-pretty-code → rehype-stringify`. It outputs HTML via `dangerouslySetInnerHTML`.

`rehype-pretty-code` is async (Shiki loads grammars lazily), which is why `react-markdown`'s synchronous `runSync` could not be used (`react-markdown` has since been removed from the dependencies).

### Design system

**Color** — The "Strike Lane" palette lives entirely in CSS custom properties in `globals.css` as unprefixed RGB triples (`--color-ink: 26 26 26`). Tailwind tokens (`bg-ink`, `text-amber`, etc.) are wired to these properties with `<alpha-value>` so arbitrary opacities work. Dark mode flips the custom properties inside a `prefers-color-scheme: dark` media query — **not** via Tailwind's `dark:` variant prefix.

**Typography** — Three fonts loaded via `next/font` in `src/lib/fonts.ts`, injected into `<html>` as CSS variables (`--font-display`, `--font-body`, `--font-eyebrow`). Tailwind `font-display`, `font-mono`, and `font-eyebrow` utilities map to these. The heading pattern is always an `.eyebrow` span (Orbitron) above a `.display-heading` (Sancreek); `<h1>–<h2>` at large sizes only.

**Component classes** — `.eyebrow`, `.eyebrow-sm`, `.display-heading`, `.btn-primary`, `.btn-secondary` are defined in `globals.css` under `@layer components`.

### Contentful migrations

Migration files live in `migrations/` and are plain CommonJS (`*.cjs`). The runner (`scripts/run-migration.cjs`) reads `.env.local` directly via Node.js to avoid shell variable expansion issues on Windows. Each migration should be idempotent within an environment — don't re-run an already-applied migration.

### Digital Twin Chatbot ("Jimbo-t & The Stranger")

The chat has no floating button. `ChatProvider` wraps the app in `layout.tsx`, owns the conversation, and renders one panel: a non-modal flyout beside the sidebar at `lg` and up, a modal bottom sheet below it. Entry points call `useChat().openChat({ message?, opener?, anchor? })`. Full spec: `docs/spec-digital-twin-chatbot.md`.

**Persona:** Jimbo-t is Jim's **digital twin / hype-man**, not Jim himself — it speaks _about_ Jim in the third person ("Jim built that") while keeping the Dude/Walter voice. The quote pool in `chat-prompts.ts` is data-driven over three groups read from the JSON: voice characters (Dude + Walter), a curated supporting cast (occasional riffs; `EXCLUDED_QUOTES` denylist drops off-brand lines), and The Stranger (trigger detection only).

**New env vars** (add to `.env.local` and Vercel dashboard):

- `OPENROUTER_API_KEY` — server-side only, never expose to the browser
- `OPENROUTER_MODEL` — optional; defaults to `google/gemini-3.8-flash`, with `google/gemini-3.5-flash-lite` as an automatic fallback (OpenRouter retires models — a 502 from `/api/chat` in ~300ms usually means the model is gone)

**Key files:**

- `src/app/api/chat/route.ts` — `POST /api/chat`; validates request, calls OpenRouter, returns `{ jimbot, stranger? }` JSON
- `src/lib/chat-context.ts` — assembles career context string from Contentful; wrapped in `unstable_cache` at 60s revalidation. Called at request time only — never at module init.
- `src/lib/chat-prompts.ts` — `buildSystemPrompt(careerContext)` assembles the 6-section system prompt; imports quote library from `src/data/big_lebowski_quotes.json`
- `src/components/chat-provider.tsx` — `"use client"`; context + panel UI (flyout / sheet), Escape-to-close, sheet focus trap and swipe-to-dismiss, error state with retry, 800ms Stranger reveal delay
- `src/components/jimbo-inline.tsx` — the sidebar's input + suggestion chips (chips come from `siteProfile.jimboSuggestions`)

**`unstable_cache` pattern:** `getCareerContext()` in `chat-context.ts` wraps the Contentful fetch with `unstable_cache(fn, [key], { revalidate: 60 })`. The function is only invoked inside the route handler (request time), never at module initialization.
