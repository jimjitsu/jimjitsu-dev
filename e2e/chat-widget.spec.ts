import { expect, test, type Locator, type Page } from "@playwright/test";

const MOCK_JIMBOT_ONLY = {
  jimbot: {
    text: "Yeah, React is kind of my thing, man.",
    triggered_stranger: false,
    trigger_type: null,
  },
};

const MOCK_WITH_STRANGER = {
  jimbot: {
    text: "Look, I don't give a shit what stack you're used to — I pick the right tool.",
    triggered_stranger: true,
    trigger_type: "profanity",
  },
  stranger: {
    text: "Sir, I have to ask you to watch the language. Though I'll say, he does seem to know his tooling.",
  },
};

const mockChat = (page: Page, body: unknown, status = 200) =>
  page.route("/api/chat", (route) =>
    route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) }),
  );

const dialog = (page: Page) => page.getByRole("dialog", { name: "Chat with Jimbo-t" });
const inlineInput = (page: Page) => page.getByRole("textbox", { name: "Ask Jimbo-t about Jim" });

// Chip labels come from Contentful (siteProfile.jimboSuggestions), so tests
// find chips by position and read the label off the element.
const sidebarChip = (page: Page, index = 0) =>
  page.locator("[data-jimbo-inline] ul button").nth(index);
const chipLabel = async (page: Page, index = 0) =>
  (await sidebarChip(page, index).textContent())!.trim();

/** Resume downloads when bundled; a CMS asset is cross-origin, so it opens in a new tab. */
async function expectResumeLink(link: Locator) {
  const href = await link.getAttribute("href");
  if (href?.startsWith("/")) await expect(link).toHaveAttribute("download", "");
  else await expect(link).toHaveAttribute("target", "_blank");
}

test.describe("Jimbo-t — desktop sidebar box + flyout", () => {
  test("sidebar box shows the input and suggestion chips; no floating button", async ({ page }) => {
    await page.goto("/");
    await expect(inlineInput(page)).toBeVisible();
    await expect(sidebarChip(page)).toBeVisible();
    await expect(page.getByRole("button", { name: "Ask Jimbo-t", exact: true })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Open chat with Jimbo-t" })).toHaveCount(0);
    await expect(dialog(page)).toHaveCount(0);
  });

  test("typing a question opens the flyout with it sent and shows the reply", async ({ page }) => {
    await mockChat(page, MOCK_JIMBOT_ONLY);
    await page.goto("/");

    await inlineInput(page).fill("Tell me about React");
    await inlineInput(page).press("Enter");

    await expect(dialog(page)).toBeVisible();
    // Non-modal on desktop: the rest of the page stays reachable.
    await expect(dialog(page)).not.toHaveAttribute("aria-modal", "true");
    await expect(dialog(page).getByText("Tell me about React")).toBeVisible();
    await expect(dialog(page).getByText("Yeah, React is kind of my thing, man.")).toBeVisible();
    await expect(inlineInput(page)).toHaveValue("");
  });

  test("a suggestion chip opens the flyout with that question sent", async ({ page }) => {
    await mockChat(page, MOCK_JIMBOT_ONLY);
    await page.goto("/");

    const label = await chipLabel(page, 1);
    await sidebarChip(page, 1).click();

    await expect(dialog(page).getByText(label)).toBeVisible();
    await expect(dialog(page).getByText("Yeah, React is kind of my thing, man.")).toBeVisible();
  });

  test("sidebar box won't take a question while a reply is pending", async ({ page }) => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    await page.route("/api/chat", async (route) => {
      await gate;
      await route.fulfill({
        contentType: "application/json",
        body: JSON.stringify(MOCK_JIMBOT_ONLY),
      });
    });
    await page.goto("/");

    await sidebarChip(page).click();
    await expect(dialog(page)).toBeVisible();
    await expect(sidebarChip(page, 1)).toBeDisabled();

    // A follow-up typed meanwhile is kept, not swallowed, and focus stays put.
    await inlineInput(page).fill("And another thing");
    await inlineInput(page).press("Enter");
    await expect(inlineInput(page)).toHaveValue("And another thing");

    release();
    await expect(dialog(page).getByText("Yeah, React is kind of my thing, man.")).toBeVisible();
    await expect(sidebarChip(page, 1)).toBeEnabled();
    await expect(inlineInput(page)).toBeFocused();
    await expect(inlineInput(page)).toHaveValue("And another thing");
  });

  test("flyout sits beside the sidebar", async ({ page }) => {
    await mockChat(page, MOCK_JIMBOT_ONLY);
    await page.goto("/");
    await sidebarChip(page).click();

    const box = await dialog(page).boundingBox();
    expect(box?.x).toBe(304);
    expect(box?.width).toBe(380);
  });

  test("closes via the close button and returns focus to the sidebar input", async ({ page }) => {
    await mockChat(page, MOCK_JIMBOT_ONLY);
    await page.goto("/");
    await sidebarChip(page).click();
    await expect(dialog(page)).toBeVisible();

    await page.getByRole("button", { name: "Close chat" }).click();
    await expect(dialog(page)).toHaveCount(0);
    await expect(inlineInput(page)).toBeFocused();
  });

  test("closes via Escape and via a click outside", async ({ page }) => {
    await mockChat(page, MOCK_JIMBOT_ONLY);
    await page.goto("/");

    await sidebarChip(page).click();
    await expect(dialog(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog(page)).toHaveCount(0);

    await sidebarChip(page).click();
    await expect(dialog(page)).toBeVisible();
    await page.mouse.click(1100, 600);
    await expect(dialog(page)).toHaveCount(0);
  });

  test("shows Stranger bubble after 800ms delay when triggered", async ({ page }) => {
    await mockChat(page, MOCK_WITH_STRANGER);
    await page.goto("/");

    await inlineInput(page).fill("Tell me about your stack");
    await inlineInput(page).press("Enter");

    await expect(dialog(page).getByText(MOCK_WITH_STRANGER.jimbot.text)).toBeVisible();
    // Wait up to 3s to account for the 800ms delay + transition.
    await expect(dialog(page).getByText(MOCK_WITH_STRANGER.stranger.text)).toBeVisible({
      timeout: 3000,
    });
    await expect(dialog(page).getByText("The Stranger")).toBeVisible();
  });

  test("API failure shows the error with retry and an email fallback", async ({ page }) => {
    await mockChat(page, { error: "boom", code: "llm_error" }, 500);
    await page.goto("/");

    await inlineInput(page).fill("Anything");
    await inlineInput(page).press("Enter");

    await expect(dialog(page).getByText("Jimbo-t tripped over the mat.")).toBeVisible();
    await expect(dialog(page).getByRole("link", { name: "email the real Jim" })).toHaveAttribute(
      "href",
      /^mailto:/,
    );

    // Retry re-asks the same question without echoing it a second time.
    await page.unroute("/api/chat");
    await mockChat(page, MOCK_JIMBOT_ONLY);
    await dialog(page).getByRole("button", { name: "Try again?" }).click();
    await expect(dialog(page).getByText("Yeah, React is kind of my thing, man.")).toBeVisible();
    await expect(dialog(page).getByText("Anything", { exact: true })).toHaveCount(1);
  });
});

test.describe("Jimbo-t — mobile action bar + sheet", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  const askButton = (page: Page) =>
    page.getByRole("group", { name: "Quick actions" }).getByRole("button", { name: "Ask Jimbo-t" });

  test("action bar offers Resume, Email and Ask Jimbo-t", async ({ page }) => {
    await page.goto("/");
    const bar = page.getByRole("group", { name: "Quick actions" });
    await expectResumeLink(bar.getByRole("link", { name: /Resume/ }));
    await expect(bar.getByRole("link", { name: "Email" })).toHaveAttribute("href", /^mailto:/);
    await expect(askButton(page)).toBeVisible();
  });

  test("Ask Jimbo-t opens a modal sheet with greeting and chips", async ({ page }) => {
    await page.goto("/");
    await askButton(page).click();

    await expect(dialog(page)).toBeVisible();
    await expect(dialog(page)).toHaveAttribute("aria-modal", "true");
    await expect(dialog(page)).toContainText("Jim Tierney's digital twin");
    await expect(dialog(page).getByRole("button", { name: await chipLabel(page) })).toBeVisible();
    await expect(dialog(page).getByRole("button", { name: "Send" })).toBeDisabled();
  });

  test("sends a message from the sheet; chips disappear", async ({ page }) => {
    await mockChat(page, MOCK_JIMBOT_ONLY);
    await page.goto("/");
    await askButton(page).click();

    await dialog(page).getByPlaceholder("Ask about Jim's career...").fill("Tell me about React");
    await dialog(page).getByRole("button", { name: "Send" }).click();

    await expect(dialog(page).getByText("Yeah, React is kind of my thing, man.")).toBeVisible();
    await expect(dialog(page).getByRole("button", { name: await chipLabel(page) })).toHaveCount(0);
  });

  test("Escape closes the sheet and returns focus to Ask Jimbo-t", async ({ page }) => {
    await page.goto("/");
    await askButton(page).click();
    await expect(dialog(page)).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(dialog(page)).toHaveCount(0);
    await expect(askButton(page)).toBeFocused();
  });

  test("asking from the drawer closes it and opens the sheet", async ({ page }) => {
    await mockChat(page, MOCK_JIMBOT_ONLY);
    await page.goto("/");

    await page.getByRole("button", { name: "Open menu" }).click();
    const drawer = page.getByRole("dialog", { name: "Site navigation" });
    await expect(drawer).toBeVisible();

    const label = await chipLabel(page, 1);
    await sidebarChip(page, 1).click();

    await expect(dialog(page).getByText(label)).toBeVisible();
    await expect(drawer).toHaveCount(0);
  });

  test("drawer → sheet → close leaves the page scrollable", async ({ page }) => {
    await mockChat(page, MOCK_JIMBOT_ONLY);
    await page.goto("/");

    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.getByRole("dialog", { name: "Site navigation" })).toBeVisible();
    await sidebarChip(page).click();
    await expect(dialog(page)).toBeVisible();
    // Still locked behind the modal sheet after the drawer lets go.
    await expect(page.locator("body")).toHaveCSS("overflow", "hidden");

    await page.keyboard.press("Escape");
    await expect(dialog(page)).toHaveCount(0);
    await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
  });

  test("a sheet opened with a question already sent holds focus while loading", async ({
    page,
  }) => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    await page.route("/api/chat", async (route) => {
      await gate;
      await route.fulfill({
        contentType: "application/json",
        body: JSON.stringify(MOCK_JIMBOT_ONLY),
      });
    });
    await page.goto("/");

    await page.getByRole("button", { name: "Open menu" }).click();
    await sidebarChip(page).click();
    await expect(dialog(page)).toBeVisible();

    const focusInSheet = () =>
      page.evaluate(() =>
        Boolean(document.activeElement?.closest('[role="dialog"][aria-label="Chat with Jimbo-t"]')),
      );
    await expect.poll(focusInSheet).toBe(true);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    expect(await focusInSheet()).toBe(true);

    release();
    await expect(dialog(page).getByRole("textbox", { name: "Message Jimbo-t" })).toBeFocused();
  });
});
