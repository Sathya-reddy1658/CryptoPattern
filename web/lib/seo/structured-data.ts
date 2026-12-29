import { brand, isSet } from "@/config/brand";
import { owner } from "@/config/owner";
import type { ContentType, Locale } from "@/lib/contracts";
import summary from "@/study/summary.json";
import type { ContentPage } from "./content";
import { HOME, LABELS } from "./hubs";
import { breadcrumbs } from "./links";
import { shareImage } from "./share";
import { absoluteUrl, hubPath, LANGUAGE_TAG, LOCALES, localePath, withTimeZone } from "./site";

/*
 * Only types in Google's structured data gallery on 29 December 2026.
 * Left out on purpose: FAQ (stopped 7 May 2026), HowTo, Course info and Practice problems (no longer in the gallery),
 * Course list (needs instructors leading a class) and Education Q&A (flashcards only).
 */

type Json = Record<string, unknown>;

export interface Author {
  name: string;
  /** Usually the About page. */
  url: string;
  sameAs?: string[];
  image?: string;
}

/** The real person who writes the site, or undefined until the owner fills in config/owner.ts. Never invent one. */
export function siteAuthor(locale: Locale): Author | undefined {
  if (!isSet(owner.authorName)) return undefined;
  return { name: owner.authorName, url: absoluteUrl(localePath(locale, "about")), ...(owner.authorLinks.length && { sameAs: owner.authorLinks }) };
}

function organization(): Json {
  const sameAs = Object.values(brand.social).filter((v) => /^https:\/\//.test(v));
  return { "@type": "Organization", "@id": `${absoluteUrl("/")}#organization`, name: brand.name, url: absoluteUrl("/"), ...(sameAs.length && { sameAs }) };
}

const person = (a: Author): Json => ({ "@type": "Person", name: a.name, url: a.url, ...(a.image && { image: a.image }), ...(a.sameAs?.length && { sameAs: a.sameAs }) });

/** Homepage: who we are, and the name of the site. */
export function homeData(locale: Locale): Json[] {
  return [
    organizationData(absoluteUrl("/icon-512.png")),
    { "@context": "https://schema.org", "@type": "WebSite", "@id": `${absoluteUrl("/")}#website`, name: brand.name, url: absoluteUrl("/"), description: HOME[locale].description, inLanguage: LOCALES.map((l) => LANGUAGE_TAG[l]), publisher: { "@id": `${absoluteUrl("/")}#organization` } },
  ];
}

export function organizationData(logoUrl?: string): Json {
  return {
    "@context": "https://schema.org",
    ...organization(),
    ...(isSet(brand.tagline) && { description: brand.tagline }),
    ...(logoUrl && { logo: logoUrl }),
  };
}

/** Lessons, patterns, guides, glossary and safety pages. */
export function articleData(page: ContentPage, author = siteAuthor(page.frontmatter.locale)): Json {
  const f = page.frontmatter;
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: f.title,
    description: f.description,
    dateModified: withTimeZone(f.updated),
    image: shareImage(page.path, f.locale).url,
    inLanguage: LANGUAGE_TAG[f.locale],
    mainEntityOfPage: absoluteUrl(page.path),
    publisher: organization(),
    isAccessibleForFree: !("access" in f && f.access === "pro"),
    ...(author && { author: person(author) }),
  };
}

const trail = (steps: { name: string; href: string }[]): Json => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: steps.map((b, i) => ({ "@type": "ListItem", position: i + 1, name: b.name, item: absoluteUrl(b.href) })),
});

export const breadcrumbData = (page: ContentPage): Json => trail(breadcrumbs(page));

/** For the list pages: /academy, /academy/patterns, /academy/guides and /academy/glossary. */
export function hubBreadcrumbData(locale: Locale, type: ContentType): Json {
  const steps = [{ name: LABELS[locale].home, href: localePath(locale) }, { name: LABELS[locale].lessons, href: hubPath(locale, "lessons") }];
  return trail(type === "lessons" ? steps : [...steps, { name: LABELS[locale][type], href: hubPath(locale, type) }]);
}

/** About page, once the owner's real name is known. */
export function profileData(author: Author, locale: Locale, updated: string): Json {
  return { "@context": "https://schema.org", "@type": "ProfilePage", dateModified: withTimeZone(updated), url: absoluteUrl(localePath(locale, "about")), mainEntity: person(author) };
}

/**
 * The study article. This helps Google Dataset Search only, not normal results.
 * Pass the public address of the data files. Without it there is nothing to download, so return nothing.
 */
export function datasetData(page: ContentPage, download?: { url: string; format: string; license: string }): Json | undefined {
  if (!download) return undefined;
  const data = summary.data["BTCUSDT-4h"];
  const cases = summary.results.filter((r) => r.timeframe === "4h" && r.kind !== "setup").reduce((n, r) => n + r.sampleSize, 0);
  return {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: "45 chart and candlestick patterns tested on Bitcoin and Ethereum",
    description: `Results of ${cases.toLocaleString("en-US")} test trades for 45 patterns on 4-hour Bitcoin and Ethereum candles, with sample size, success rate, failure rate, a chance score and average move after costs. A record of the past, not a forecast.`,
    url: absoluteUrl(page.path),
    temporalCoverage: `${data.from}/${data.to}`,
    variableMeasured: ["sample size", "success rate", "failure rate", "average move", "average move after costs"],
    isAccessibleForFree: true,
    license: download.license,
    creator: organization(),
    distribution: [{ "@type": "DataDownload", contentUrl: download.url, encodingFormat: download.format }],
  };
}

/** Google shows video results only for pages where the video is the main content. */
export function videoData(video: { name: string; description: string; thumbnailUrl: string; uploadDate: string; embedUrl: string; duration?: string }): Json {
  return { "@context": "https://schema.org", "@type": "VideoObject", ...video };
}

/** Safe text for <script type="application/ld+json">. */
export function toJsonLd(data: Json | (Json | undefined)[]): string {
  return JSON.stringify(Array.isArray(data) ? data.filter(Boolean) : data).replace(/</g, "\\u003c");
}
