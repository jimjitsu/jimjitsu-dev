import type { Meta, StoryObj } from "@storybook/react";
import { TldrCard } from "@/components/tldr-card";
import type { Profile } from "@/lib/site-profile";

const profile: Profile = {
  roleLine: "Frontend lead · design systems · accessibility",
  statusText: "Open to full-time & freelance",
  statusShortText: "Open to work",
  suggestions: [],
  resumeUrl: "/resume.pdf",
  email: "hello@example.com",
  linkedinUrl: "https://www.linkedin.com/",
  tldr: {
    lookingFor: "Senior / lead frontend role on a product team, or freelance FE projects",
    strengths: "Design systems · web performance · accessibility (WCAG 2.1 AA) · leading FE teams",
    experience: "Hanson Dodge (9 yrs, Frontend Team Lead) · ascedia · Smart Marketing",
    based: "Milwaukee, WI (CST) · remote-friendly",
    available: "Now · full-time or freelance",
    updated: "2026-12-01",
  },
  coreSkills: [],
  alsoSkills: [],
};

const meta = {
  title: "Components/TldrCard",
  component: TldrCard,
  parameters: { layout: "padded" },
  args: { profile },
} satisfies Meta<typeof TldrCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Rows with no CMS value drop out; LinkedIn hides without a URL. */
export const Sparse: Story = {
  args: {
    profile: {
      ...profile,
      linkedinUrl: null,
      tldr: { lookingFor: profile.tldr.lookingFor, based: profile.tldr.based },
    },
  },
};
