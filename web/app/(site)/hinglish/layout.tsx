import type { ReactNode } from "react";
import { SiteDocument, siteMetadata, siteViewport } from "@/components/shell/document";
import { SiteShell } from "@/components/shell/site-shell";
import { langTag } from "@/lib/ui/i18n";

export const metadata = siteMetadata;
export const viewport = siteViewport;

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <SiteDocument lang={langTag.hinglish}>
      <SiteShell locale="hinglish">{children}</SiteShell>
    </SiteDocument>
  );
}
