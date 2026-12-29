import type { Metadata, Viewport } from "next";
import { Anek_Latin, Figtree } from "next/font/google";
import { brand } from "@/config/brand";
import { siteUrl } from "@/lib/seo/site";
import "@/styles/globals.css";

// Headlines: Anek Latin, from a type foundry in Mumbai. Reading and prices: Figtree, which has equal-width figures. Both draw ₹.
const anek = Anek_Latin({ subsets: ["latin"], axes: ["wdth"], display: "swap", variable: "--font-anek" });
const figtree = Figtree({ subsets: ["latin"], display: "swap", variable: "--font-figtree" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: brand.name, template: `%s | ${brand.name}` },
  description: brand.tagline,
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#05060a" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The shell updates lang and data-motion in the browser.
    <html lang="en-IN" className={`${anek.variable} ${figtree.variable}`} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
