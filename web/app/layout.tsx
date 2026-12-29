import type { Metadata, Viewport } from "next";
import { Anek_Latin } from "next/font/google";
import { brand } from "@/config/brand";
import "@/styles/globals.css";

// Anek has matching Devanagari, Telugu, Tamil and other Indian scripts for later languages.
const anek = Anek_Latin({ subsets: ["latin"], axes: ["wdth"], display: "swap", variable: "--font-anek" });

export const metadata: Metadata = {
  title: { default: brand.name, template: `%s | ${brand.name}` },
  description: brand.tagline.en,
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The shell updates lang, data-motion and data-intro in the browser.
    <html lang="en-IN" data-theme={brand.theme} className={anek.variable} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
