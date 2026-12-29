import { brand } from "@/config/brand";
import type { Locale } from "@/lib/contracts";
import summary from "@/study/summary.json";
import type { ContentPage } from "./content";
import { breadcrumbs } from "./links";
import { absoluteUrl, LANGUAGE_TAG, localePath } from "./site";

/*
 * Only types in Google's structured data gallery on 29 December 2026.
 * Left out on purpose: FAQ (stopped 7 May 2026), HowTo, Course info and Practice problems (no longer in the gallery),
 * Course list (needs instructors leading a class) and Education Q&A (flashcards only).
 */

type Json = Record<string, unknown>;

/** The real person who writes the site. Leave undefined until the owner supplies a name. Never invent one. */
export interface Author {
  name: string;
  /** Usually the About page. */
  url: string;
  sameAs?: string[];
  image?: string;
}

const isReal = (value: string) => !value.startsWith("PLACEHOLDER");

function organization(): Json {
  const sameAs = Object.values(brand.social).filter((v) => /^https:\/\//.test(v));
  return { "@type": "Organization", "@id": `${absoluteUrl("/")}#organization`, name: brand.name, url: absoluteUrl("/"), ...(sameAs.length && { sameAs }) };
}

const person = (a: Author): Json => ({ "@type": "Person", name: a.name, url: a.url, ...(a.image && { image: a.image }), ...(a.sameAs?.length && { sameAs: a.sameAs }) });

/** Homepage. */
export function organizationData(logoUrl?: string): Json {
  return {
    "@context": "https://schema.org",
    ...organization(),
    ...(isReal(brand.tagline) && { description: brand.tagline }),
    ...(logoUrl && { logo: logoUrl }),
  };
}

/** Lessons, patterns, guides, glossary and safety pages. */
export function articleData(page: ContentPage, author?: Author, imageUrl?: string): Json {
  const f = page.frontmatter;
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: f.title,
    description: f.description,
    dateModified: f.updated,
    inLanguage: LANGUAGE_TAG[f.locale],
    mainEntityOfPage: absoluteUrl(page.path),
    publisher: organization(),
    isAccessibleForFree: !("access" in f && f.access === "pro"),
    ...(author && { author: person(author) }),
    ...(imageUrl && { image: imageUrl }),
  };
}

export function breadcrumbData(page: ContentPage): Json {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: breadcrumbs(page).map((b, i) => ({ "@type": "ListItem", position: i + 1, name: b.name, item: absoluteUrl(b.href) })),
  };
}

/** About page, once the owner's real name is known. */
export function profileData(author: Author, locale: Locale, updated: string): Json {
  return { "@context": "https://schema.org", "@type": "ProfilePage", dateModified: updated, url: absoluteUrl(localePath(locale, "about")), mainEntity: person(author) };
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
