import type { Meta, StoryObj } from "@storybook/react";
import { JumpBar } from "@/components/jump-bar";

const ITEMS = [
  { id: "tldr", label: "TL;DR" },
  { id: "projects", label: "Projects" },
  { id: "skills", label: "Skills" },
  { id: "story", label: "My story" },
  { id: "writing", label: "Writing" },
  { id: "contact", label: "Contact" },
];

const meta = {
  title: "Components/JumpBar",
  component: JumpBar,
  parameters: { layout: "fullscreen" },
  args: { items: ITEMS },
  // Sections to spy on: scroll the story to see the current item move.
  decorators: [
    (Story) => (
      <div>
        <Story />
        {ITEMS.map((item) => (
          <section
            key={item.id}
            id={item.id}
            tabIndex={-1}
            className="flex h-[80vh] scroll-mt-[68px] items-center justify-center border-b border-ink/10 font-display text-4xl text-ink"
          >
            {item.label}
          </section>
        ))}
      </div>
    ),
  ],
} satisfies Meta<typeof JumpBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
