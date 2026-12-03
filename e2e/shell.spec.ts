import { expect, test } from "@playwright/test";

test.describe("Shell — desktop sidebar", () => {
  test("marks the current page in the nav", async ({ page }) => {
    await page.goto("/about");
    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav.getByRole("link", { name: "My story" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(nav.getByRole("link", { name: "Projects" })).not.toHaveAttribute("aria-current");
    // An anchor link is never "the current page".
    await page.goto("/");
    await expect(nav.getByRole("link", { name: "Skills" })).not.toHaveAttribute("aria-current");
  });

  test("pins Resume and Email in the sidebar; mobile chrome is hidden", async ({ page }) => {
    await page.goto("/");
    const sidebar = page.locator("#site-sidebar");
    // Bundled resume downloads; a CMS asset is cross-origin and opens in a new tab.
    const resume = sidebar.getByRole("link", { name: /Resume/ });
    if ((await resume.getAttribute("href"))?.startsWith("/")) {
      await expect(resume).toHaveAttribute("download", "");
    } else {
      await expect(resume).toHaveAttribute("target", "_blank");
    }
    await expect(sidebar.getByRole("link", { name: "Email me" })).toHaveAttribute(
      "href",
      /^mailto:/,
    );
    await expect(page.getByRole("button", { name: "Open menu" })).toBeHidden();
    await expect(page.getByRole("group", { name: "Quick actions" })).toBeHidden();
  });

  test("Skills link lands on the home skills section", async ({ page }) => {
    await page.goto("/about");
    await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Skills" })
      .click();
    await expect(page).toHaveURL(/\/#skills$/);
    await expect(page.locator("#skills")).toBeInViewport();
  });
});

test.describe("Shell — mobile header + drawer", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("header is sticky and the drawer is closed by default", async ({ page }) => {
    await page.goto("/");
    const header = page.getByRole("banner");
    await expect(header.getByRole("link", { name: /Jim Tierney/ })).toBeVisible();
    await page.mouse.wheel(0, 1200);
    await expect(header).toBeInViewport();
    await expect(page.getByRole("dialog", { name: "Site navigation" })).toHaveCount(0);
  });

  test("hamburger opens a modal drawer; Escape closes and restores focus", async ({ page }) => {
    await page.goto("/");
    const hamburger = page.getByRole("button", { name: "Open menu" });
    await expect(hamburger).toHaveAttribute("aria-expanded", "false");

    await hamburger.click();
    const drawer = page.getByRole("dialog", { name: "Site navigation" });
    await expect(drawer).toBeVisible();
    await expect(drawer).toHaveAttribute("aria-modal", "true");
    await expect(hamburger).toHaveAttribute("aria-expanded", "true");
    await expect(drawer.getByRole("navigation", { name: "Main" })).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(drawer).toHaveCount(0);
    await expect(hamburger).toBeFocused();
  });

  test("navigating from the drawer closes it", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click();
    await page
      .getByRole("dialog", { name: "Site navigation" })
      .getByRole("link", { name: "My story" })
      .click();
    await expect(page).toHaveURL(/\/about$/);
    await expect(page.getByRole("dialog", { name: "Site navigation" })).toHaveCount(0);
  });

  test("a same-page link in the drawer closes it", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click();
    const drawer = page.getByRole("dialog", { name: "Site navigation" });
    await drawer.getByRole("link", { name: "Skills" }).click();
    await expect(page).toHaveURL(/\/#skills$/);
    await expect(drawer).toHaveCount(0);
    await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
  });

  test("growing past the lg breakpoint drops the drawer state", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.getByRole("dialog", { name: "Site navigation" })).toBeVisible();

    await page.setViewportSize({ width: 1180, height: 820 });
    await expect(page.getByRole("dialog", { name: "Site navigation" })).toHaveCount(0);
    await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
    await expect(page.locator("#site-sidebar")).toBeVisible();
  });

  test("page content clears the fixed action bar", async ({ page }) => {
    await page.goto("/about");
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const bar = await page.getByRole("group", { name: "Quick actions" }).boundingBox();
    await expect
      .poll(async () => {
        const main = await page.locator("main").boundingBox();
        return main!.y + main!.height;
      })
      .toBeLessThanOrEqual(bar!.y + 1);
  });
});
