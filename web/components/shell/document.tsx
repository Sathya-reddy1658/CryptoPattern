import type { Metadata, Viewport } from "next";
import { Anek_Latin, Figtree } from "next/font/google";
import type { ReactNode } from "react";
import { brand } from "@/config/brand";
import { siteUrl } from "@/lib/seo/site";
import "@/styles/globals.css";

// Headlines: Anek Latin, from a type foundry in Mumbai. Reading and prices: Figtree, which has equal-width figures. Both draw ₹.
const anek = Anek_Latin({ subsets: ["latin"], axes: ["wdth"], display: "swap", variable: "--font-anek" });
const figtree = Figtree({ subsets: ["latin"], display: "swap", variable: "--font-figtree" });

export const siteMetadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: brand.name, template: `%s | ${brand.name}` },
  description: brand.tagline,
};
export const siteViewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#05060a" };

/**
 * The outer page. English, Hinglish and admin each have their own root layout around this, so the language is right
 * in the page the server sends. Moving between them loads a whole new page.
 */
export function SiteDocument({ lang, children }: { lang: string; children: ReactNode }) {
  return (
    // The browser adds data-motion when somebody has turned animation off.
    <html lang={lang} className={`${anek.variable} ${figtree.variable}`} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
