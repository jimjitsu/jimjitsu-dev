import { expect, test } from "@playwright/test";

test.describe("Homepage", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("renders the h1 hero heading", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("has main navigation with the short/long tracks", async ({ page }) => {
    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav).toBeVisible();
    await expect(nav.getByRole("list", { name: "The short version" })).toBeVisible();
    await expect(nav.getByRole("list", { name: "The long version" })).toBeVisible();
    await expect(nav.locator('a[href="/#skills"]')).toBeVisible();
    await expect(nav.locator('a[href="/projects"]')).toBeVisible();
    await expect(nav.locator('a[href="/about"]')).toBeVisible();
    await expect(nav.locator('a[href="/blog"]')).toBeVisible();
  });

  test('has "See projects" CTA link', async ({ page }) => {
    await expect(page.getByRole("link", { name: /See projects/i })).toBeVisible();
  });

  test("has the Jimbo-t box in the sidebar", async ({ page }) => {
    await expect(page.getByRole("textbox", { name: "Ask Jimbo-t about Jim" })).toBeVisible();
  });

  test("has no broken page error", async ({ page }) => {
    await expect(page.getByText(/something went wrong/i)).not.toBeVisible();
    await expect(page.getByText(/page not found/i)).not.toBeVisible();
  });
});

test.describe("Homepage sections and jump bar", () => {
  const SECTION_IDS = ["tldr", "projects", "skills", "story", "writing", "contact"];

  test("renders every section the jump bar links to", async ({ page }) => {
    await page.goto("/");
    const jump = page.getByRole("navigation", { name: "On this page" });
    await expect(jump).toBeVisible();
    for (const id of SECTION_IDS) {
      await expect(page.locator(`section#${id}`)).toBeAttached();
      await expect(jump.locator(`a[href="#${id}"]`)).toBeVisible();
    }
  });

  test("jump link scrolls to its section, updates the hash and marks itself current", async ({
    page,
  }) => {
    await page.goto("/");
    const jump = page.getByRole("navigation", { name: "On this page" });
    const link = jump.locator('a[href="#writing"]');
    await link.click();

    await expect(page).toHaveURL(/#writing$/);
    await expect(page.locator("section#writing")).toBeInViewport();
    await expect(link).toHaveAttribute("aria-current", "true");
    // Only one item is current at a time.
    await expect(jump.locator('[aria-current="true"]')).toHaveCount(1);
  });

  test("jump bar stays pinned while scrolling", async ({ page }) => {
    await page.goto("/");
    await page.locator("section#contact").scrollIntoViewIfNeeded();
    const jump = page.getByRole("navigation", { name: "On this page" });
    await expect(jump).toBeInViewport();
    await expect.poll(async () => (await jump.boundingBox())?.y).toBe(0);
  });

  test("hero links to the story and TL;DR offers the resume", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: "Read my story" })).toHaveAttribute(
      "href",
      "/about",
    );
    const tldr = page.locator("section#tldr");
    await expect(tldr.getByRole("heading", { name: "TL;DR" })).toBeVisible();
    await expect(tldr.getByRole("link", { name: /Download resume/ })).toBeVisible();
    await expect(tldr.getByRole("link", { name: "Email me" })).toHaveAttribute("href", /^mailto:/);
  });

  test("contact offers a prefilled project email", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.locator("section#contact").getByRole("link", { name: "Email me about a project" }),
    ).toHaveAttribute("href", /^mailto:.+\?subject=Freelance%20project$/);
  });
});

test.describe("Homepage — mobile", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("jump chips sit under the header and stay pinned", async ({ page }) => {
    await page.goto("/");
    const jump = page.getByRole("navigation", { name: "On this page" });
    await expect.poll(async () => (await jump.boundingBox())?.y).toBe(56);

    await jump.locator('a[href="#contact"]').click();
    await expect(page.locator("section#contact")).toBeInViewport();
    await expect.poll(async () => (await jump.boundingBox())?.y).toBe(56);
    await expect(jump.locator('a[href="#contact"]')).toHaveAttribute("aria-current", "true");
    // The active chip is scrolled into view within the row.
    await expect(jump.locator('a[href="#contact"]')).toBeInViewport();
  });

  test("page does not scroll sideways", async ({ page }) => {
    await page.goto("/");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });
});

test.describe("Homepage jump bar — tall viewport", () => {
  // Tall enough that the last sections can't scroll up to the top of the page.
  test.use({ viewport: { width: 1280, height: 1300 } });

  test("the clicked item is current even when its section can't reach the top", async ({
    page,
  }) => {
    await page.goto("/");
    const jump = page.getByRole("navigation", { name: "On this page" });
    const contact = jump.locator('a[href="#contact"]');

    await contact.click();
    await expect(page.locator("section#contact")).toBeInViewport();
    await expect(contact).toHaveAttribute("aria-current", "true");
    // Still Contact once the scroll has settled and the spy runs again.
    await page.mouse.wheel(0, 200);
    await page.waitForTimeout(300);
    await expect(contact).toHaveAttribute("aria-current", "true");
    await expect(jump.locator('[aria-current="true"]')).toHaveCount(1);
  });

  test("nothing is current back at the top of the page", async ({ page }) => {
    await page.goto("/");
    const jump = page.getByRole("navigation", { name: "On this page" });
    await jump.locator('a[href="#projects"]').click();
    await expect(jump.locator('a[href="#projects"]')).toHaveAttribute("aria-current", "true");

    await page.mouse.wheel(0, -20000);
    await expect(jump.locator('[aria-current="true"]')).toHaveCount(0);
  });
});
