import { expect, test, type Page } from "@playwright/test";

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

test.describe("Jimbo-t — desktop sidebar box + flyout", () => {
  test("sidebar box shows the input and suggestion chips; no floating button", async ({ page }) => {
    await page.goto("/");
    await expect(inlineInput(page)).toBeVisible();
    await expect(page.getByRole("button", { name: "Strongest skills?" })).toBeVisible();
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

    await page.getByRole("button", { name: "Proudest project?" }).click();

    await expect(dialog(page).getByText("Proudest project?")).toBeVisible();
    await expect(dialog(page).getByText("Yeah, React is kind of my thing, man.")).toBeVisible();
  });

  test("flyout sits beside the sidebar", async ({ page }) => {
    await mockChat(page, MOCK_JIMBOT_ONLY);
    await page.goto("/");
    await page.getByRole("button", { name: "Strongest skills?" }).click();

    const box = await dialog(page).boundingBox();
    expect(box?.x).toBe(304);
    expect(box?.width).toBe(380);
  });

  test("closes via the close button and returns focus to the sidebar input", async ({ page }) => {
    await mockChat(page, MOCK_JIMBOT_ONLY);
    await page.goto("/");
    await page.getByRole("button", { name: "Strongest skills?" }).click();
    await expect(dialog(page)).toBeVisible();

    await page.getByRole("button", { name: "Close chat" }).click();
    await expect(dialog(page)).toHaveCount(0);
    await expect(inlineInput(page)).toBeFocused();
  });

  test("closes via Escape and via a click outside", async ({ page }) => {
    await mockChat(page, MOCK_JIMBOT_ONLY);
    await page.goto("/");

    await page.getByRole("button", { name: "Strongest skills?" }).click();
    await expect(dialog(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog(page)).toHaveCount(0);

    await page.getByRole("button", { name: "Strongest skills?" }).click();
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
    await expect(bar.getByRole("link", { name: /Resume/ })).toHaveAttribute("download", "");
    await expect(bar.getByRole("link", { name: "Email" })).toHaveAttribute("href", /^mailto:/);
    await expect(askButton(page)).toBeVisible();
  });

  test("Ask Jimbo-t opens a modal sheet with greeting and chips", async ({ page }) => {
    await page.goto("/");
    await askButton(page).click();

    await expect(dialog(page)).toBeVisible();
    await expect(dialog(page)).toHaveAttribute("aria-modal", "true");
    await expect(dialog(page)).toContainText("Jim Tierney's digital twin");
    await expect(dialog(page).getByRole("button", { name: "Strongest skills?" })).toBeVisible();
    await expect(dialog(page).getByRole("button", { name: "Send" })).toBeDisabled();
  });

  test("sends a message from the sheet; chips disappear", async ({ page }) => {
    await mockChat(page, MOCK_JIMBOT_ONLY);
    await page.goto("/");
    await askButton(page).click();

    await dialog(page).getByPlaceholder("Ask about Jim's career...").fill("Tell me about React");
    await dialog(page).getByRole("button", { name: "Send" }).click();

    await expect(dialog(page).getByText("Yeah, React is kind of my thing, man.")).toBeVisible();
    await expect(dialog(page).getByRole("button", { name: "Strongest skills?" })).toHaveCount(0);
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

    await drawer.getByRole("button", { name: "Proudest project?" }).click();

    await expect(dialog(page).getByText("Proudest project?")).toBeVisible();
    await expect(drawer).toHaveCount(0);
  });
});
