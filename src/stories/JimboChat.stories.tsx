import type { Meta, StoryObj } from "@storybook/react";
import { expect, userEvent, within } from "storybook/test";
import { http, HttpResponse } from "msw";
import { ChatProvider } from "@/components/chat-provider";
import { JimboInline } from "@/components/jimbo-inline";
import { MobileActionBar } from "@/components/mobile-action-bar";

const SUGGESTIONS = ["Strongest skills?", "Proudest project?", "Full-time or freelance?"];

/** The sidebar box inside a sidebar-width column, plus the mobile action bar. */
function ChatHarness() {
  return (
    <ChatProvider suggestions={SUGGESTIONS} email="jim@example.com">
      <div className="min-h-dvh w-72 bg-white p-6 dark:bg-black">
        <JimboInline />
      </div>
      <MobileActionBar resumeUrl="/resume.pdf" email="jim@example.com" />
    </ChatProvider>
  );
}

const meta = {
  title: "Components/JimboChat",
  component: ChatHarness,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof ChatHarness>;

export default meta;
type Story = StoryObj<typeof meta>;

type Play = { canvasElement: HTMLElement };

async function ask(canvasElement: HTMLElement, question: string) {
  const canvas = within(canvasElement);
  await userEvent.type(canvas.getByRole("textbox", { name: /ask jimbo-t about jim/i }), question);
  await userEvent.keyboard("{Enter}");
  return canvas;
}

// The inline box at rest — no panel.
export const Inline: Story = {};

// Tapping a chip opens the panel with that question already sent.
export const OpenedFromChip: Story = {
  parameters: {
    msw: {
      handlers: [
        http.post("/api/chat", () =>
          HttpResponse.json({
            jimbot: {
              text: "Probably Visit Utah: a design system that let editors build visually rich story pages without a developer for every new layout.",
              triggered_stranger: false,
              trigger_type: null,
            },
          }),
        ),
      ],
    },
  },
  play: async ({ canvasElement }: Play) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Proudest project?" }));
    await expect(canvas.getByRole("dialog", { name: /chat with jimbo-t/i })).toBeVisible();
    await canvas.findByText(/Probably Visit Utah/i);
  },
};

// MSW never resolves, so the typing bubble stays visible.
export const Loading: Story = {
  parameters: {
    msw: { handlers: [http.post("/api/chat", () => new Promise(() => {}))] },
  },
  play: async ({ canvasElement }: Play) => {
    await ask(canvasElement, "What are your strongest skills?");
  },
};

// Jimbo-t + The Stranger both appear.
export const WithStrangerResponse: Story = {
  parameters: {
    msw: {
      handlers: [
        http.post("/api/chat", () =>
          HttpResponse.json({
            jimbot: {
              text: "Look, I don't give a shit what stack you're used to — I pick the right tool for the job. That rug really tied the room together.",
              triggered_stranger: true,
              trigger_type: "profanity",
            },
            stranger: {
              text: "Sir, I have to ask you to watch the language. Though I'll say, he does know his tooling.",
            },
          }),
        ),
      ],
    },
  },
  play: async ({ canvasElement }: Play) => {
    const canvas = await ask(canvasElement, "What stack do you use?");
    await canvas.findByText(/right tool for the job/i);
  },
};

// API failure: inline error with retry and the email fallback.
export const ErrorState: Story = {
  parameters: {
    msw: {
      handlers: [
        http.post("/api/chat", () =>
          HttpResponse.json({ error: "nope", code: "llm_error" }, { status: 500 }),
        ),
      ],
    },
  },
  play: async ({ canvasElement }: Play) => {
    const canvas = await ask(canvasElement, "Tell me something.");
    await canvas.findByText(/tripped over the mat/i);
    await expect(canvas.getByRole("button", { name: /try again/i })).toBeVisible();
  },
};
