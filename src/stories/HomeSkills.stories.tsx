import type { Meta, StoryObj } from "@storybook/react";
import { HomeSkills } from "@/components/home-skills";

const meta = {
  title: "Components/HomeSkills",
  component: HomeSkills,
  parameters: { layout: "padded" },
  args: {
    headingId: "skills-heading",
    core: ["HTML", "CSS / Sass", "JavaScript", "TypeScript", "React / Next.js", "Design systems"],
    also: ["Vue", "Svelte", "Tailwind CSS", "Contentful", "Sitecore", "Kentico"],
    groups: [
      { label: "Languages", items: ["HTML", "CSS", "JavaScript", "TypeScript"] },
      { label: "Frameworks", items: ["React", "Next.js", "Vue", "Svelte"] },
      { label: "CMS", items: ["Contentful", "Kentico", "Sitecore"] },
    ],
    attributes: ["Design systems governance", "Web performance optimization"],
  },
} satisfies Meta<typeof HomeSkills>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** No tiers in the CMS: the full toolkit is shown with no toggle. */
export const ToolkitOnly: Story = { args: { core: [], also: [] } };
