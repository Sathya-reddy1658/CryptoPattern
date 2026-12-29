import type { Metadata } from "next";
import { SiteDocument } from "@/components/shell/document";
import { SiteShell } from "@/components/shell/site-shell";
import { NotFoundView } from "@/components/views/not-found";
import { brand } from "@/config/brand";

export const metadata: Metadata = { title: `This page is not here | ${brand.name}`, robots: { index: false } };

/** For addresses that match no route at all. */
export default function NotFound() {
  return (
    <SiteDocument lang="en-IN">
      <SiteShell locale="en">
        <NotFoundView locale="en" />
      </SiteShell>
    </SiteDocument>
  );
}
