import type { Metadata, Viewport } from "next";
import "./globals.css";
import { fontVariables } from "@/lib/fonts";
import { Sidebar } from "@/components/sidebar";
import { SidebarShell } from "@/components/sidebar-shell";
import { ChatProvider } from "@/components/chat-provider";
import { MobileActionBar } from "@/components/mobile-action-bar";
import { SITE_URL } from "@/lib/constants";
import { getSiteSettings, resolveAssetUrl } from "@/lib/contentful";
import { getProfile } from "@/lib/site-profile";
import { Analytics } from "@vercel/analytics/next";

export const viewport: Viewport = {
  // Lets the bottom action bar pad itself with env(safe-area-inset-bottom).
  // `cover` also drops the browser's own side insets in landscape, so the
  // header, action bar, drawer, chat sheet and page wrapper add them back.
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F5EFE0" },
    { media: "(prefers-color-scheme: dark)", color: "#15110D" },
  ],
};

export async function generateMetadata(): Promise<Metadata> {
  // Default share image: the CMS-managed ogImage if set, else the generated /og card.
  let ogImage = "/og";
  try {
    const settings = await getSiteSettings();
    const asset = settings?.fields.ogImage;
    if (asset && "fields" in asset) {
      ogImage = resolveAssetUrl(asset.fields.file?.url) ?? ogImage;
    }
  } catch {
    // Contentful unavailable — fall back to the generated card.
  }

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: "Jim Tierney — Frontend Engineer",
      template: "%s · Jim Tierney",
    },
    description:
      "Portfolio and blog of Jim Tierney, frontend engineer focused on fast, accessible, component-driven UIs.",
    openGraph: {
      siteName: "Jim Tierney",
      locale: "en_US",
      type: "website",
      images: [{ url: ogImage, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      images: [ogImage],
    },
    alternates: {
      types: {
        "application/rss+xml": `${SITE_URL}/rss.xml`,
      },
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const profile = await getProfile();

  return (
    <html lang="en" className={fontVariables}>
      {/* suppressHydrationWarning tolerates attributes that browser extensions
          (Grammarly, password managers, etc.) inject into <body> before React
          hydrates — without it, that mismatch aborts root hydration and leaves
          the page non-interactive. */}
      <body className="min-h-dvh bg-base font-mono text-ink antialiased" suppressHydrationWarning>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:border-2 focus:border-ink focus:bg-base focus:px-4 focus:py-2 focus:font-eyebrow focus:text-sm focus:text-ink"
        >
          Skip to content
        </a>
        <ChatProvider suggestions={profile.suggestions} email={profile.email}>
          <SidebarShell statusShortText={profile.statusShortText}>
            <Sidebar />
          </SidebarShell>
          {/* Below lg the fixed action bar covers the bottom of the page, so
              content gets matching clearance. */}
          <div
            id="main-content"
            tabIndex={-1}
            className="pb-[calc(74px+env(safe-area-inset-bottom))] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] outline-none lg:pb-0 lg:pl-72"
          >
            {children}
          </div>
          <MobileActionBar resumeUrl={profile.resumeUrl} email={profile.email} />
        </ChatProvider>
        <Analytics />
      </body>
    </html>
  );
}
