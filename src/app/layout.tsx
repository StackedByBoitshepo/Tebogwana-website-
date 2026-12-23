import type { Metadata } from "next";
import type { CSSProperties } from "react";
import localFont from "next/font/local";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { latestNotice, settings } from "@/lib/content";
import { school } from "@/lib/catalog";
import { currentContact } from "@/lib/school-contact";
import { CookieNotice } from "@/components/cookie-notice";
import { defaultTheme } from "@/lib/theme";
import { siteOrigin } from "@/lib/site-origin";
import "./globals.css";
import "./brand.css";
import "./home.css";
import "./educators.css";
import "./community.css";
import "./purpose.css";
import "./streams.css";
import "./engine.css";
import "./auth.css";
import "./workspace.css";
import "./screens.css";
import "./public.css";
const inter = localFont({
  src: "../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  variable: "--font-inter",
  display: "swap",
  weight: "100 900",
});
const editorial = localFont({
  src: [
    {
      path: "../../node_modules/@fontsource-variable/source-serif-4/files/source-serif-4-latin-wght-normal.woff2",
      weight: "200 900",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource-variable/source-serif-4/files/source-serif-4-latin-wght-italic.woff2",
      weight: "200 900",
      style: "italic",
    },
  ],
  variable: "--font-editorial",
  display: "swap",
});
export const metadata: Metadata = {
  title: { default: school.name, template: "%s | Tebogwana" },
  description:
    "Tebogwana Engineering School of Specialisation. Embracing our tomorrow.",
  robots: { index: true, follow: true },
  icons: {
    icon: { url: "/school-mark.svg?v=4", type: "image/svg+xml" },
    // iPhone home screen. Android reads manifest.ts instead.
    apple: { url: "/icons/apple-icon.png", sizes: "180x180" },
  },
  // The picture itself is opengraph-image.png beside this file. Each page's own
  // title and description are filled in, so they are deliberately not set here.
  metadataBase: new URL(siteOrigin()),
  openGraph: { type: "website", siteName: school.name, locale: "en_ZA" },
  // The name under the icon on an iPhone. It still opens in the browser, where
  // there is a back button.
  appleWebApp: { capable: false, title: school.shortName },
};
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [theme, notice, contact] = await Promise.all([
    settings("theme"),
    latestNotice(),
    settings("contact"),
  ]);
  const custom: Record<string, string> = {
    "--navy": defaultTheme.navy,
    "--accent": defaultTheme.accent,
    "--background": defaultTheme.background,
  };
  for (const key of ["navy", "accent", "background"])
    if (typeof theme[key] === "string" && /^#[0-9a-fA-F]{6}$/.test(theme[key]))
      custom[`--${key}`] = theme[key];
  return (
    <html
      lang="en-ZA"
      className={`${inter.variable} ${editorial.variable}`}
      data-scroll-behavior="smooth"
    >
      <body style={custom as CSSProperties}>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <SiteHeader notice={notice} contact={currentContact(contact)} />
        {children}
        <SiteFooter />
        <CookieNotice />
      </body>
    </html>
  );
}
