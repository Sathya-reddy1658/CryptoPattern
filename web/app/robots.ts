import type { MetadataRoute } from "next";
import { absoluteUrl, isPublicSite } from "@/lib/seo";

/** Previews and builds without a public address are closed to crawlers. */
export default function robots(): MetadataRoute.Robots {
  if (!isPublicSite()) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/account", "/sign-in", "/hinglish/account", "/hinglish/sign-in"] },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
