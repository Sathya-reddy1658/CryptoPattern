import course from "@/content/course.json";
import type { Locale } from "@/lib/contracts";
import { allPages } from "./content";
import { HOME, HUBS, LABELS, SITE_PAGES } from "./hubs";
import { absoluteUrl, contentPath, hubPath, LOCALES, localePath } from "./site";

export interface SharePage {
  path: string;
  locale: Locale;
  title: string;
  /** Small words above the title, for example "Lesson 7". */
  kicker: string;
  /** A pattern shows its own shape. Everything else shows real candles, picked by this number. */
  pattern?: string;
  seed: number;
}

let known: Map<string, SharePage> | undefined;

/** Every page with a share image of its own. Titles come from here, never from the address, so nobody can write their own text on our image. */
export function sharePages(): Map<string, SharePage> {
  if (known && process.env.NODE_ENV === "production") return known;
  const list: SharePage[] = [];
  const add = (p: Omit<SharePage, "seed">) => list.push({ ...p, seed: list.length });
  for (const locale of LOCALES) {
    const en = locale === "en";
    add({ locale, path: localePath(locale), title: HOME[locale].title, kicker: en ? "For India" : "India ke liye" });
    for (const [name, text] of Object.entries(SITE_PAGES)) add({ locale, path: localePath(locale, name), title: text[locale].title, kicker: "" });
    for (const type of ["lessons", "patterns", "guides", "glossary"] as const) add({ locale, path: hubPath(locale, type), title: HUBS[type][locale].title, kicker: LABELS[locale][type] });
    for (const lesson of course.levels.flatMap((l) => l.lessons)) {
      const page = allPages().find(({ frontmatter: f }) => f.locale === locale && f.type === "lessons" && f.slug === lesson.slug);
      add({ locale, path: contentPath(locale, "lessons", lesson.slug), title: page?.frontmatter.title ?? lesson.title[locale], kicker: `${lesson.access === "pro" ? "PRO lesson" : "Lesson"} ${lesson.order}` });
    }
    for (const { frontmatter: f, path } of allPages()) {
      if (f.locale !== locale || f.type === "lessons") continue;
      const kicker = f.type === "pages" ? "" : { patterns: en ? "Chart pattern" : "Chart pattern", glossary: en ? "Trading words" : "Trading ke shabd", guides: "Guide", safety: en ? "Stay safe" : "Scam se bacho" }[f.type];
      add({ locale, path, title: f.title, kicker, ...(f.type === "patterns" && { pattern: f.slug }) });
    }
  }
  return (known = new Map(list.map((p) => [p.path, p])));
}

/** /hinglish/academy/patterns/hammer becomes /share/hinglish/academy/patterns/hammer.png */
export function shareImagePath(page: Pick<SharePage, "path" | "locale">): string {
  const rest = page.locale === "en" ? page.path : page.path.slice("/hinglish".length);
  return `/share/${page.locale}${rest === "/" ? "" : rest}.png`;
}

/** The share image of a page. A page without one gets the image of the homepage in its language. */
export function shareImage(path: string, locale: Locale): { url: string; alt: string; width: number; height: number; type: string } {
  const page = sharePages().get(path) ?? sharePages().get(localePath(locale))!;
  return { url: absoluteUrl(shareImagePath(page)), alt: page.title, width: 1200, height: 630, type: "image/png" };
}
