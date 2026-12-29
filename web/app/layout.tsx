import type { Metadata, Viewport } from "next";
import { Archivo, Chivo_Mono } from "next/font/google";
import { brand } from "@/config/brand";
import "@/styles/globals.css";

// Archivo's width axis gives both the tight headline face and the reading face from one file.
const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], display: "swap", variable: "--font-archivo" });
const chivo = Chivo_Mono({ subsets: ["latin"], display: "swap", variable: "--font-chivo", preload: false });

export const metadata: Metadata = {
  title: { default: brand.name, template: `%s | ${brand.name}` },
  description: brand.tagline.en,
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#05060a" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The shell updates lang and data-motion in the browser.
    <html lang="en-IN" className={`${archivo.variable} ${chivo.variable}`} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
