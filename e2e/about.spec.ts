import { expect, test } from "@playwright/test";

test.describe("About", () => {
  test("renders the intro with resume and email actions", async ({ page }) => {
    await page.goto("/about");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const main = page.locator("main");
    await expect(main.getByRole("link", { name: /Download resume/ }).first()).toBeVisible();
    await expect(main.getByRole("link", { name: "Email me" }).first()).toHaveAttribute(
      "href",
      /^mailto:/,
    );
    await expect(page.getByRole("heading", { name: "What I'm looking for" })).toBeVisible();
  });

  // The timeline comes from Contentful; CI without CMS secrets has no stops.
  test.describe("timeline", () => {
    test.beforeEach(async ({ page }) => {
      await page.goto("/about");
      const toggles = page.locator("main ol > li button[aria-expanded]");
      test.skip((await toggles.count()) === 0, "no timeline stops with a story in this CMS");
    });

    test("stops start collapsed", async ({ page }) => {
      const toggles = page.locator("main ol > li button[aria-expanded]");
      for (const toggle of await toggles.all()) {
        await expect(toggle).toHaveAttribute("aria-expanded", "false");
      }
    });

    test("toggle opens the story, sets the hash and closes again", async ({ page }) => {
      const stop = page
        .locator("main ol > li", { has: page.locator("button[aria-expanded]") })
        .first();
      const id = await stop.getAttribute("id");
      const toggle = stop.locator("button[aria-expanded]");
      const panel = stop.getByRole("region");

      await expect(panel).toBeHidden();
      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
      await expect(toggle).toContainText("Hide the story");
      await expect(panel).toBeVisible();
      await expect(page).toHaveURL(new RegExp(`#${id}$`));

      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await expect(panel).toBeHidden();
    });

    test("several stops can be open at once", async ({ page }) => {
      const toggles = page.locator("main ol > li button[aria-expanded]");
      test.skip((await toggles.count()) < 2, "needs two stops with a story");
      await toggles.nth(0).click();
      await toggles.nth(1).click();
      await expect(toggles.nth(0)).toHaveAttribute("aria-expanded", "true");
      await expect(toggles.nth(1)).toHaveAttribute("aria-expanded", "true");
    });

    test("loading with a stop's hash opens that stop only", async ({ page }) => {
      const stops = page.locator("main ol > li", { has: page.locator("button[aria-expanded]") });
      const id = await stops.last().getAttribute("id");
      // A real fresh load: going straight from /about to /about#id would be a
      // same-document hash change racing hydration.
      await page.goto("about:blank");
      await page.goto(`/about#${id}`);

      const target = page.locator(`[id="${id}"]`);
      await expect(target.locator("button[aria-expanded]")).toHaveAttribute(
        "aria-expanded",
        "true",
      );
      await expect(target).toBeInViewport();
      await expect(page.locator('main ol > li button[aria-expanded="true"]')).toHaveCount(1);
    });
  });
});

test.describe("About — mobile", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("page does not scroll sideways", async ({ page }) => {
    await page.goto("/about");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });
});
