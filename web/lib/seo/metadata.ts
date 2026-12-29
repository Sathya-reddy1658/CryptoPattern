import type { Metadata } from "next";
import { brand } from "@/config/brand";
import type { ContentType, Locale } from "@/lib/contracts";
import { type ContentPage, allPages, isIndexable, translations } from "./content";
import { HOME, HUBS, SITE_PAGES, type SitePage } from "./hubs";
import { absoluteUrl, hubPath, isPublicSite, LANGUAGE_TAG, LOCALES, localePath } from "./site";

const OG_LOCALE: Record<Locale, string> = { en: "en_IN", hinglish: "hi_IN" };

interface MetaInput {
  locale: Locale;
  title: string;
  description: string;
  /** Path on the site, for example /hinglish/lessons */
  path: string;
  /** Path of each language version that search engines may index. Include this page. */
  alternates: Partial<Record<Locale, string>>;
  index: boolean;
  /** Article pages only: YYYY-MM-DD */
  updated?: string;
  /** A picture for link previews. It must carry the risk line and no win rate or profit claim. */
  image?: { url: string; alt: string; width: number; height: number };
}

/** hreflang needs at least two versions that point to each other. English is the fallback. */
export function languageAlternates(paths: Partial<Record<Locale, string>>): Record<string, string> | undefined {
  const found = LOCALES.filter((l) => paths[l]);
  if (found.length < 2) return undefined;
  const map = Object.fromEntries(found.map((l) => [LANGUAGE_TAG[l], absoluteUrl(paths[l]!)]));
  return paths.en ? { ...map, "x-default": absoluteUrl(paths.en) } : map;
}

/** For any page. Use contentMetadata or hubMetadata where they fit. */
export function buildMetadata(input: MetaInput): Metadata {
  const { locale, title, description, updated, image } = input;
  const url = absoluteUrl(input.path);
  const index = input.index && isPublicSite();
  const languages = index ? languageAlternates(input.alternates) : undefined;
  const social = { title, description, ...(image && { images: [image] }) };
  return {
    title: { absolute: `${title} | ${brand.name}` },
    description,
    alternates: { canonical: url, ...(languages && { languages }) },
    robots: index ? { index: true, follow: true, "max-image-preview": "large" } : { index: false, follow: true },
    openGraph: {
      ...social,
      url,
      siteName: brand.name,
      locale: OG_LOCALE[locale],
      ...(updated ? { type: "article" as const, modifiedTime: updated } : { type: "website" as const }),
    },
    twitter: { ...social, card: image ? "summary_large_image" : "summary" },
  };
}

/** For a page from content/. */
export function contentMetadata(page: ContentPage, image?: MetaInput["image"]): Metadata {
  const { locale, title, description, updated } = page.frontmatter;
  return buildMetadata({
    locale, title, description, updated, image, path: page.path, index: isIndexable(page),
    alternates: Object.fromEntries(translations(page).filter(isIndexable).map((p) => [p.frontmatter.locale, p.path])),
  });
}

/** Languages in which a list page has at least one reviewed page to show. */
export function hubLocales(type: ContentType): Locale[] {
  return LOCALES.filter((l) => allPages().some((p) => p.frontmatter.locale === l && p.frontmatter.type === type && isIndexable(p)));
}

/** For the list pages: /academy, /academy/patterns, /academy/glossary and /academy/guides. */
export function hubMetadata(locale: Locale, type: ContentType, image?: MetaInput["image"]): Metadata {
  const ready = hubLocales(type);
  return buildMetadata({
    locale, ...HUBS[type][locale], image, path: hubPath(locale, type), index: ready.includes(locale),
    alternates: Object.fromEntries(ready.map((l) => [l, hubPath(l, type)])),
  });
}

export function homeMetadata(locale: Locale, image?: MetaInput["image"]): Metadata {
  return buildMetadata({
    locale, ...HOME[locale], image, path: localePath(locale), index: true,
    alternates: Object.fromEntries(LOCALES.map((l) => [l, localePath(l)])),
  });
}

/** For /signals, /results, /pro and /tools. */
export function sitePageMetadata(locale: Locale, name: SitePage, image?: MetaInput["image"]): Metadata {
  return buildMetadata({
    locale, ...SITE_PAGES[name][locale], image, path: localePath(locale, name), index: true,
    alternates: Object.fromEntries(LOCALES.map((l) => [l, localePath(l, name)])),
  });
}
