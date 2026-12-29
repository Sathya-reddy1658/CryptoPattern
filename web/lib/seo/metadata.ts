import type { Metadata } from "next";
import { brand } from "@/config/brand";
import type { ContentType, Locale } from "@/lib/contracts";
import course from "@/content/course.json";
import { type ContentPage, allPages, getPage, isIndexable, translations } from "./content";
import { contactReady } from "./contact";
import { DRAFT_SITE_PAGES, HOME, HUBS, PRIVATE_PAGES, type PrivatePage, SITE_PAGES, type SitePage } from "./hubs";
import { shareImage } from "./share";
import searchMap from "./search-map.json";
import { absoluteUrl, contentPath, draftsAsReviewed, hubPath, isPublicSite, LANGUAGE_TAG, LOCALES, localePath, withTimeZone } from "./site";

const OG_LOCALE: Record<Locale, string> = { en: "en_IN", hinglish: "hi_IN" };

interface MetaInput {
  locale: Locale;
  title: string;
  /** For search results and the browser tab, when the page's own headline is a hook that nobody would search for. */
  searchTitle?: string;
  description: string;
  /** Path on the site, for example /hinglish/lessons */
  path: string;
  /** Path of each language version that search engines may index. Include this page. */
  alternates: Partial<Record<Locale, string>>;
  index: boolean;
  /** Article pages only: YYYY-MM-DD */
  updated?: string;
  /** The page whose share image to use, when this one has no image of its own. */
  imageOf?: string;
}

/** hreflang needs at least two versions that point to each other. English is the fallback. */
export function languageAlternates(paths: Partial<Record<Locale, string>>): Record<string, string> | undefined {
  const found = LOCALES.filter((l) => paths[l]);
  if (found.length < 2) return undefined;
  const map = Object.fromEntries(found.map((l) => [LANGUAGE_TAG[l], absoluteUrl(paths[l]!)]));
  return paths.en ? { ...map, "x-default": absoluteUrl(paths.en) } : map;
}

/** Search results cut a title at about 65 letters, so a long one goes without the brand, which Google shows anyway. */
const TITLE_ROOM = 65;

/**
 * Every tag of a page: title, description, canonical, languages, robots, Open Graph and Twitter, with its share image.
 * A page's `openGraph` replaces its parent's completely, so nobody writes these by hand. Use the functions below.
 */
export function buildMetadata(input: MetaInput): Metadata {
  const { locale, title, description, updated } = input;
  const image = shareImage(input.imageOf ?? input.path, locale);
  const url = absoluteUrl(input.path);
  const index = input.index && isPublicSite();
  const languages = index ? languageAlternates(input.alternates) : undefined;
  const social = { title, description, images: [image] };
  const found = input.searchTitle ?? title;
  const full = `${found} | ${brand.name}`;
  return {
    title: { absolute: full.length > TITLE_ROOM ? found : full },
    description,
    alternates: { canonical: url, ...(languages && { languages }) },
    robots: index ? { index: true, follow: true, "max-image-preview": "large" } : { index: false, follow: true },
    openGraph: {
      ...social,
      url,
      siteName: brand.name,
      locale: OG_LOCALE[locale],
      ...(updated ? { type: "article" as const, modifiedTime: withTimeZone(updated) } : { type: "website" as const }),
    },
    twitter: { ...social, card: "summary_large_image" },
  };
}

/** From search-map.json, which gives every page one main search phrase. The headline on the page and in link previews stays as it is. */
function searchTitle(path: string, locale: Locale): string | undefined {
  const entry = (searchMap as Record<string, Record<Locale, { title?: string }>>)[path.replace(/^\/(hinglish\/)?/, "")];
  return entry?.[locale].title;
}

/** For a page from content/. */
export function contentMetadata(page: ContentPage): Metadata {
  const { locale, title, description, updated } = page.frontmatter;
  return buildMetadata({
    locale, title, searchTitle: searchTitle(page.path, locale), description, updated, path: page.path, index: isIndexable(page),
    alternates: Object.fromEntries(translations(page).filter(isIndexable).map((p) => [p.frontmatter.locale, p.path])),
  });
}

/** Languages in which a list page has at least one reviewed page to show. */
export function hubLocales(type: ContentType): Locale[] {
  return LOCALES.filter((l) => allPages().some((p) => p.frontmatter.locale === l && p.frontmatter.type === type && isIndexable(p)));
}

/** For the list pages: /academy, /academy/patterns, /academy/glossary and /academy/guides. */
export function hubMetadata(locale: Locale, type: ContentType): Metadata {
  const ready = hubLocales(type);
  return buildMetadata({
    locale, ...HUBS[type][locale], path: hubPath(locale, type), index: ready.includes(locale),
    alternates: Object.fromEntries(ready.map((l) => [l, hubPath(l, type)])),
  });
}

export function homeMetadata(locale: Locale): Metadata {
  return buildMetadata({
    locale, ...HOME[locale], path: localePath(locale), index: true,
    alternates: Object.fromEntries(LOCALES.map((l) => [l, localePath(l)])),
  });
}

/** May search engines have this page? Not while its text is a draft, and not the contact page while a detail is missing. */
export const sitePageReady = (name: SitePage): boolean => (name !== "contact" || contactReady()) && (!DRAFT_SITE_PAGES.has(name) || draftsAsReviewed());

/** For /signals, /results, /pro, /tools, /paper-trading and /terms. */
export function sitePageMetadata(locale: Locale, name: SitePage): Metadata {
  return buildMetadata({
    locale, ...SITE_PAGES[name][locale], path: localePath(locale, name), index: sitePageReady(name),
    alternates: Object.fromEntries(LOCALES.map((l) => [l, localePath(l, name)])),
  });
}

/**
 * For account, journal, sign-in, replay and single signals. A single signal gets no canonical link: its address is only
 * known when somebody opens it, and a page that is never in a search result does not need one.
 */
export function privateMetadata(locale: Locale, name: PrivatePage): Metadata {
  const signal = name === "signal";
  const meta = buildMetadata({ locale, ...PRIVATE_PAGES[name][locale], path: localePath(locale, name), index: false, alternates: {}, imageOf: localePath(locale, signal ? "signals" : "/") });
  return signal ? { ...meta, alternates: undefined, openGraph: { ...meta.openGraph, url: undefined } } : meta;
}

/** For /academy/<slug>: the full lesson if it is free. A PRO lesson has only a preview, which is too short for a search result. */
export function lessonMetadata(locale: Locale, slug: string): Metadata {
  const lesson = course.levels.flatMap((l) => l.lessons).find((l) => l.slug === slug);
  if (!lesson) return {};
  const page = getPage(locale, "lessons", slug);
  if (page && lesson.access === "free") return contentMetadata(page);
  return buildMetadata({ locale, title: lesson.title[locale], description: lesson.promise[locale], path: contentPath(locale, "lessons", slug), index: false, alternates: {} });
}
