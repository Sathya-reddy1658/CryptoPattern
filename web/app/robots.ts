import type { MetadataRoute } from "next";
import { absoluteUrl, isPublicSite } from "@/lib/seo";
import crawlers from "@/lib/seo/crawlers.json";

/**
 * Previews and builds without a public address are closed to crawlers.
 * Personal pages are not listed here on purpose: a crawler must be able to open them to read their noindex.
 */
export default function robots(): MetadataRoute.Robots {
  if (!isPublicSite()) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: [
      { userAgent: ["*", ...crawlers.searchBots], allow: "/", disallow: crawlers.closed },
      { userAgent: crawlers.trainingBots, disallow: "/" },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
