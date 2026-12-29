import type { ContentType } from "@/lib/contracts";
import { type ContentPage, allPages, getPage } from "./content";
import { LABELS } from "./hubs";
import { localePath } from "./site";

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
  return [
    { name: labels.home, href: localePath(locale) },
    ...(type === "pages" ? [] : [{ name: labels[type], href: localePath(locale, type) }]),
    { name: title, href: page.path },
  ];
}
