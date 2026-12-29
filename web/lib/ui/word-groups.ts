import type { Locale } from "@/lib/contracts";
import { listDocs } from "./content";
import { academyCopy } from "./copy";
import { href } from "./i18n";
import { wordName } from "./sections";

/** The words in the order of the page: group by group, then by name. */
export function wordGroups(locale: Locale) {
  const words = listDocs("glossary", locale);
  return Object.entries(academyCopy[locale].glossary.groups).map(([id, name]) => ({
    id,
    name,
    words: words
      .filter((w) => w.meta.group === id)
      .map((w) => ({ slug: w.meta.slug, word: wordName(w.meta.title), meaning: w.meta.description, href: href(locale, `/academy/glossary/${w.meta.slug}`) }))
      .sort((a, b) => a.word.localeCompare(b.word)),
  }));
}
