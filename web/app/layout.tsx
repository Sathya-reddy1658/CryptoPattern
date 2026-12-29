import type { Metadata } from "next";
import { brand } from "@/config/brand";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: brand.name,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
