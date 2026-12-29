import type { MetadataRoute } from "next";
import type { ContentType, Locale } from "@/lib/contracts";
import { absoluteUrl, allPages, hubLocales, hubPath, isIndexable, languageAlternates, LOCALES, localePath, PAGE_TYPES, SITE_PAGES, type SitePage, sitePageReady, translations } from "@/lib/seo";

/**
 * Lists reviewed pages only. Google ignores priority and changefreq, so they are left out.
 * lastModified comes from each page's own `updated` date, because Google trusts it only if it is accurate.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const ready = allPages().filter(isIndexable);
  const newest = (dates: string[]) => dates.sort().at(-1);
  const entry = (path: string, paths: Partial<Record<Locale, string>>, updated?: string) => {
    const languages = languageAlternates(paths);
    return { url: absoluteUrl(path), ...(updated && { lastModified: updated }), ...(languages && { alternates: { languages } }) };
  };

  const homes = Object.fromEntries(LOCALES.map((l) => [l, localePath(l)]));
  const hubs = PAGE_TYPES.filter((t): t is ContentType => t !== "pages" && t !== "safety").flatMap((type) => {
    const locales = hubLocales(type);
    const paths = Object.fromEntries(locales.map((l) => [l, hubPath(l, type)]));
    return locales.map((l) =>
      entry(hubPath(l, type), paths, newest(ready.filter(({ frontmatter: f }) => f.locale === l && f.type === type).map((p) => p.frontmatter.updated))));
  });
  return [
    ...LOCALES.map((l) => entry(homes[l], homes)),
    ...(Object.keys(SITE_PAGES) as SitePage[]).filter(sitePageReady).flatMap((name) => LOCALES.map((l) => entry(localePath(l, name), Object.fromEntries(LOCALES.map((x) => [x, localePath(x, name)]))))),
    ...hubs,
    ...ready.map((page) =>
      entry(page.path, Object.fromEntries(translations(page).filter(isIndexable).map((p) => [p.frontmatter.locale, p.path])), page.frontmatter.updated)),
  ];
}
