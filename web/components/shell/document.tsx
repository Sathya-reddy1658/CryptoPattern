import type { Metadata, Viewport } from "next";
import { Archivo, Figtree, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { brand } from "@/config/brand";
import { siteUrl } from "@/lib/seo/site";
import "@/styles/globals.css";

// Headlines: Archivo, which runs from very narrow to very wide in one file. Reading and prices: Figtree, which has equal-width figures. Both draw ₹.
const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], display: "swap", variable: "--font-archivo" });
const figtree = Figtree({ subsets: ["latin"], display: "swap", variable: "--font-figtree" });
// One word in every main headline, and the small labels of the home page. Both under the SIL Open Font License.
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: "italic", display: "swap", variable: "--font-serif" });
const mono = JetBrains_Mono({ subsets: ["latin"], display: "swap", variable: "--font-mono", preload: false });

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
    <html lang={lang} className={`${archivo.variable} ${figtree.variable} ${serif.variable} ${mono.variable}`} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
