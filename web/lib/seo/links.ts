import { type ContentPage, allPages, getPage } from "./content";
import { LABELS } from "./hubs";
import type { ContentType, Locale } from "@/lib/contracts";
import { hubPath, localePath } from "./site";

export interface PageLink {
  href: string;
  title: string;
  type: ContentPage["frontmatter"]["type"];
}

const toLink = (page: ContentPage): PageLink => ({ href: page.path, title: page.frontmatter.title, type: page.frontmatter.type });

/** Pages listed in this page's `related`, in the owner's order, then pages that list this one. */
export function relatedLinks(page: ContentPage, limit = 6): PageLink[] {
  const { locale, type, slug, related } = page.frontmatter;
  const chosen = related.flatMap((ref) => {
    const [t, s] = ref.split("/") as [ContentType, string];
    return getPage(locale, t, s) ?? [];
  });
  const back = allPages().filter(({ frontmatter: f }) => f.locale === locale && (f.related as string[]).includes(`${type}/${slug}`));
  const unique = new Map([...chosen, ...back].filter((p) => p.path !== page.path).map((p) => [p.path, p]));
  return [...unique.values()].slice(0, limit).map(toLink);
}

/** Previous and next page of the same type. Mainly for lessons. */
export function neighbours(page: ContentPage): { previous?: PageLink; next?: PageLink } {
  const { locale, type } = page.frontmatter;
  const list = allPages().filter(({ frontmatter: f }) => f.locale === locale && f.type === type);
  const at = list.findIndex((p) => p.path === page.path);
  return { previous: list[at - 1] && toLink(list[at - 1]), next: list[at + 1] && toLink(list[at + 1]) };
}

export function breadcrumbs(page: ContentPage): { name: string; href: string }[] {
  const { locale, type, title } = page.frontmatter;
  const labels = LABELS[locale];
  const academy = { name: labels.lessons, href: hubPath(locale, "lessons") };
  return [
    { name: labels.home, href: localePath(locale) },
    ...(type === "pages" ? [] : type === "lessons" ? [academy] : [academy, { name: labels[type], href: hubPath(locale, type) }]),
    { name: title, href: page.path },
  ];
}

/** Links for a signal page: the pattern behind it, the lessons and terms that explain it, and how to use a signal. */
export function signalLinks(locale: Locale, patternSlug: string | null): PageLink[] {
  const pattern = patternSlug ? getPage(locale, "patterns", patternSlug) : undefined;
  const learn = pattern
    ? [pattern, getPage(locale, "lessons", pattern.frontmatter.type === "patterns" && pattern.frontmatter.kind === "chart" ? "chart-patterns" : "candlestick-patterns")]
    : [getPage(locale, "lessons", "breakouts-and-retests")];
  return [...learn, getPage(locale, "lessons", "entries-stops-targets"), getPage(locale, "guides", "managing-an-open-trade"), getPage(locale, "glossary", "position-size"), getPage(locale, "pages", "how-to-use")]
    .flatMap((p) => p ?? []).map(toLink);
}
