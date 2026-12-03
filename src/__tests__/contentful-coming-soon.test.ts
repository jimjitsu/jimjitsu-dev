import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Coming-soon projects are stubs with no cover, summary or detail page. They
// must never reach a project list, the sitemap, static params or the chat
// context — all of which go through these three helpers.
const getEntries = vi.fn();

vi.mock("contentful", () => ({
  createClient: () => ({ getEntries }),
}));

const project = (slug: string, comingSoon?: boolean) => ({
  sys: { id: slug },
  fields: { title: slug, slug, ...(comingSoon === undefined ? {} : { comingSoon }) },
});

describe("coming-soon projects are excluded from project fetchers", () => {
  beforeEach(() => {
    vi.stubEnv("CONTENTFUL_SPACE_ID", "space");
    vi.stubEnv("CONTENTFUL_DELIVERY_TOKEN", "token");
    vi.resetModules();
    getEntries.mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("getAllProjects drops comingSoon entries and keeps the rest in order", async () => {
    getEntries.mockResolvedValue({
      items: [project("a"), project("soon", true), project("b", false)],
    });
    const { getAllProjects } = await import("@/lib/contentful");
    const { items } = await getAllProjects();
    expect(items.map((p) => p.fields.slug)).toEqual(["a", "b"]);
  });

  it("getFeaturedProjects drops comingSoon entries", async () => {
    getEntries.mockResolvedValue({ items: [project("soon", true), project("a")] });
    const { getFeaturedProjects } = await import("@/lib/contentful");
    const { items } = await getFeaturedProjects();
    expect(items.map((p) => p.fields.slug)).toEqual(["a"]);
  });

  it("getFeaturedProjects applies its limit after dropping comingSoon entries", async () => {
    getEntries.mockResolvedValue({
      items: [project("soon", true), project("a"), project("b"), project("c")],
    });
    const { getFeaturedProjects } = await import("@/lib/contentful");
    const { items } = await getFeaturedProjects({ limit: 2 });
    expect(items.map((p) => p.fields.slug)).toEqual(["a", "b"]);
  });

  it("getProjectBySlug returns null for a comingSoon entry", async () => {
    getEntries.mockResolvedValue({ items: [project("soon", true)] });
    const { getProjectBySlug } = await import("@/lib/contentful");
    expect(await getProjectBySlug("soon")).toBeNull();
  });

  it("getProjectBySlug still returns a normal project", async () => {
    getEntries.mockResolvedValue({ items: [project("a")] });
    const { getProjectBySlug } = await import("@/lib/contentful");
    expect((await getProjectBySlug("a"))?.fields.slug).toBe("a");
  });
});
