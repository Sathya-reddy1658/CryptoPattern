import type { ContentType, Locale } from "@/lib/contracts";

/** Content folders. "pages" holds How to use, About, FAQ, Risk and Privacy, which live at the top level of the site. */
export type PageType = ContentType | "pages";

export const LOCALES: Locale[] = ["en", "hinglish"];

/**
 * Language codes for `lang` and hreflang.
 * hi-Latn (Hindi in Latin letters) is a valid tag, but Google never mentions it by name, so its effect is unproven.
 */
export const LANGUAGE_TAG: Record<Locale, string> = { en: "en", hinglish: "hi-Latn" };

const LOCAL = "http://localhost:3000";

/** The public address, without a trailing slash. Set NEXT_PUBLIC_SITE_URL once the domain is final. */
export function siteUrl(): string {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const url = process.env.NEXT_PUBLIC_SITE_URL || (vercel ? `https://${vercel}` : LOCAL);
  return url.replace(/\/+$/, "");
}

/** The made-up address of a check build. ".invalid" is reserved, so it can never be a real site. */
const CHECK_SITE = "https://seo-check.invalid";

/**
 * True only in a build made by `npm run seo:check`, which has to see drafts as they will look once reviewed.
 * It changes no page: `status` stays "draft" in every file. Any other place stops the build.
 */
export function draftsAsReviewed(): boolean {
  if (process.env.SEO_CHECK_DRAFTS !== "1") return false;
  if (process.env.VERCEL || process.env.VERCEL_ENV || siteUrl() !== CHECK_SITE)
    throw new Error("SEO_CHECK_DRAFTS shows drafts as reviewed. It only works in a local seo:check build, never on Vercel or with a real address.");
  return true;
}

/** Search engines may only index the real site: not previews, not a build without an address. */
export function isPublicSite(): boolean {
  const env = process.env.VERCEL_ENV;
  return siteUrl() !== LOCAL && (env === undefined || env === "production");
}

export function localePath(locale: Locale, path = "/"): string {
  const clean = path === "/" ? "" : `/${path.replace(/^\/+|\/+$/g, "")}`;
  return (locale === "en" ? clean : `/hinglish${clean}`) || "/";
}

/** Where each content type lives. Safety pages sit with the guides, and slugs are unique across both. */
const SECTION: Record<PageType, string> = {
  lessons: "academy", patterns: "academy/patterns", glossary: "academy/glossary", guides: "academy/guides", safety: "academy/guides", pages: "",
};

export function contentPath(locale: Locale, type: PageType, slug: string): string {
  return localePath(locale, `${SECTION[type]}/${slug}`);
}

/** The list page a content type belongs to. */
export function hubPath(locale: Locale, type: ContentType): string {
  return localePath(locale, SECTION[type]);
}

export function absoluteUrl(path: string): string {
  return siteUrl() + (path === "/" ? "" : path);
}

/** Our dates are days in India. Google asks for a time zone. */
export const withTimeZone = (day: string) => (day.length === 10 ? `${day}T00:00:00+05:30` : day);
