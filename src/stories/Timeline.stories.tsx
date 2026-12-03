import type { Meta, StoryObj } from "@storybook/react";
import { Timeline, type TimelineStopData } from "@/components/timeline";

const story = (
  <div className="font-mono text-sm leading-6 text-ink">
    <p>
      When I got out of college and wanted to promote my work, I made myself a website. Everyone
      asked more about the website than about the art.
    </p>
  </div>
);

const stops: TimelineStopData[] = [
  {
    anchorId: "first-website",
    title: "Fine arts degree → first website",
    yearLabel: "Early 2000s",
    roles: "Built a site to show off my art. People asked about the site instead.",
    story,
    projects: [{ id: "p1", title: "My First Website", href: "/projects/my-first-website" }],
    posts: [],
  },
  {
    anchorId: "smart-marketing",
    title: "Smart Marketing for Small Businesses",
    yearLabel: "2006 – 2010",
    roles: "Graphic designer → creative director → frontend web developer · 4.5 yrs",
    projects: [
      { id: "s1", title: "Client A", href: null },
      { id: "s2", title: "Client B", href: null },
    ],
    posts: [],
  },
  {
    anchorId: "hanson-dodge",
    title: "Hanson Dodge",
    yearLabel: "2016 – 2025",
    roles: "Frontend Team Lead · ~9 yrs",
    story,
    projects: [
      {
        id: "h1",
        title: "Visit Utah",
        href: "/projects/visit-utah",
        roleLine: "Lead FE · design system",
      },
      {
        id: "h2",
        title: "Sun Valley + Snow Basin",
        href: "/projects/sv-sb",
        roleLine: "Lead FE · Kentico",
      },
      { id: "h3", title: "MGIC", href: null },
    ],
    posts: [],
  },
  {
    anchorId: "now",
    title: "Now",
    yearLabel: "Aug 2025 →",
    roles: "Re-evaluating, building, writing, and looking for the next team.",
    projects: [],
    posts: [{ id: "b1", title: "My Digital Twin", href: "/blog/my-digitial-twin" }],
  },
  {
    anchorId: "no-panel",
    title: "A stop with nothing to expand",
    yearLabel: "Later",
    projects: [],
    posts: [],
  },
];

const meta = {
  title: "Components/Timeline",
  component: Timeline,
  parameters: { layout: "padded" },
  args: { stops },
} satisfies Meta<typeof Timeline>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
