import type { Meta, StoryObj } from "@storybook/react";
import { PortraitSlider } from "@/components/portrait-slider";

// Flat-colour stand-ins so the clip is easy to see without real photos.
const swatch = (fill: string, label: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="544" height="660"><rect width="100%" height="100%" fill="${fill}"/><text x="50%" y="50%" text-anchor="middle" font-family="sans-serif" font-size="36">${label}</text></svg>`,
  )}`;

const meta = {
  title: "Components/PortraitSlider",
  component: PortraitSlider,
  parameters: { layout: "centered" },
  args: {
    serious: { src: swatch("#EAE2D0", "Serious"), alt: "Jim, looking serious" },
    notSerious: { src: swatch("#C8BCA0", "Not serious"), alt: "Jim, not looking serious" },
    captions: ["Serious Jim.", "Mostly serious. Ish.", "Not-serious Jim."],
  },
} satisfies Meta<typeof PortraitSlider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
