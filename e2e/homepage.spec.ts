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
