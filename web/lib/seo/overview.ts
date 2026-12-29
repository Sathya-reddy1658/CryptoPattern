import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ContentStatus, Locale } from "@/lib/contracts";
import { allPages, type ContentPage } from "./content";
import { DRAFT_SITE_PAGES, SITE_PAGES } from "./hubs";
import lastCheck from "./last-check.json";
import { localePath, LOCALES, type PageType } from "./site";

/** After this long, a reviewed page should be read again. */
const REVIEW_AGAIN_DAYS = 183;
const DAY = 86_400_000;

export interface SeoPageRow {
  path: string;
  locale: Locale;
  /** "site" pages have no content file: signals, results, tools and so on. */
  type: PageType | "site";
  title: string;
  /** "open": a page without a content file, so it has no review step. Search engines may have it from launch day. */
  status: ContentStatus | "open";
  updated: string | null;
  reviewedBy: string | null;
  reviewedOn: string | null;
  /** Reviewed, but more than six months ago. */
  reviewAgain: boolean;
  /** What is missing or wrong, in plain words. Includes the page's problems from the last check. */
  missing: string[];
}

export interface SeoOverview {
  pages: SeoPageRow[];
  counts: Record<Locale, { draft: number; reviewed: number; open: number; reviewAgain: number; withSomethingMissing: number }>;
  /** Null until `npm run seo:check -- --save-result` has been run and its file committed. */
  lastCheck: { at: string; pages: number; draftsAsReviewed: boolean; problems: Record<string, number>; warnings: Record<string, number> } | null;
  /** Room for Search Console numbers. Nothing is connected. */
  searchConsole: null;
}

/**
 * Everything for the SEO page in the admin panel. Read only: a page is approved by the owner, one file at a time,
 * by writing `status`, `reviewedBy` and `reviewedOn` in it. There is no function that approves anything.
 */
export function seoOverview(now = Date.now()): SeoOverview {
  const check = lastCheck as unknown as NonNullable<SeoOverview["lastCheck"]> & { byPage: Record<string, string[]> };
  const found = (path: string) => check.byPage?.[path] ?? [];
  const written = allPages();
  const key = ({ frontmatter: f }: ContentPage, locale: Locale) => `${locale}/${f.type}/${f.slug}`;
  const known = new Set(written.map((p) => key(p, p.frontmatter.locale)));
  const content = written.map((page): SeoPageRow => {
    const { frontmatter: f, path } = page;
    const body = readFileSync(join(process.cwd(), "content", f.locale, f.type, `${f.slug}.mdx`), "utf8");
    const notes = body.match(/\[OWNER/g)?.length ?? 0;
    const missing = [
      ...(notes ? [`${notes} ${notes === 1 ? "note" : "notes"} for the owner to fill in`] : []),
      ...(LOCALES.some((l) => !known.has(key(page, l))) ? ["No page in the other language"] : []),
      ...(f.status === "reviewed" && !(f.reviewedBy && f.reviewedOn) ? ["Reviewed, but nobody's name and date are on it"] : []),
      ...found(path),
    ];
    return {
      path, locale: f.locale, type: f.type, title: f.title, status: f.status, updated: f.updated, missing,
      reviewedBy: f.reviewedBy ?? null, reviewedOn: f.reviewedOn ?? null,
      reviewAgain: f.status === "reviewed" && f.reviewedOn !== undefined && now - Date.parse(f.reviewedOn) > REVIEW_AGAIN_DAYS * DAY,
    };
  });
  const site = LOCALES.flatMap((locale) => (Object.keys(SITE_PAGES) as (keyof typeof SITE_PAGES)[]).map((name): SeoPageRow => {
    const path = localePath(locale, name);
    return { path, locale, type: "site", title: SITE_PAGES[name][locale].title, status: DRAFT_SITE_PAGES.has(name) ? "draft" : "open", updated: null, reviewedBy: null, reviewedOn: null, reviewAgain: false, missing: found(path) };
  }));
  const pages = [...content, ...site];
  const count = (locale: Locale) => {
    const own = pages.filter((p) => p.locale === locale);
    return { draft: own.filter((p) => p.status === "draft").length, reviewed: own.filter((p) => p.status === "reviewed").length, open: own.filter((p) => p.status === "open").length, reviewAgain: own.filter((p) => p.reviewAgain).length, withSomethingMissing: own.filter((p) => p.missing.length).length };
  };
  const { at, pages: read, draftsAsReviewed, problems, warnings } = check;
  return { pages, counts: { en: count("en"), hinglish: count("hinglish") }, lastCheck: at ? { at, pages: read, draftsAsReviewed, problems, warnings } : null, searchConsole: null };
}
