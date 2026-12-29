import { isSet } from "@/config/brand";
import { owner } from "@/config/owner";
import type { Locale } from "@/lib/contracts";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { type ContentPage, getPage } from "./content";
import { siteAuthor } from "./structured-data";
import { contentPath } from "./site";

export interface Trust {
  /** Missing until the owner's real name is in config/owner.ts. */
  author?: { label: string; name: string; href: string };
  /** The day this page's facts were last checked, for <time dateTime>. */
  checked: { label: string; date: string };
  /** What the page itself relies on. Empty when it cites nothing: then show no "Sources" heading. */
  sources: { label: string; items: { name: string; href: string }[] };
  method: { label: string; href: string };
  /** Missing until there is an address that somebody reads. */
  mistake?: { label: string; href: string };
}

const WORDS: Record<Locale, { author: string; checked: string; sources: string; study: string; method: string; mistake: string; subject: string }> = {
  en: { author: "Written by", checked: "Checked on", sources: "Sources", study: "Our own test of 45 patterns on nine years of Bitcoin and Ethereum candles", method: "How we test", mistake: "Report a mistake", subject: "A mistake on" },
  hinglish: { author: "Likhne wale", checked: "Check kiya", sources: "Sources", study: "Hamara apna test: 45 pattern, Bitcoin aur Ethereum ke nau saal ke candle", method: "Hum test kaise karte hain", mistake: "Galti dikhi? Batao", subject: "Is page par galti:" },
};

/** Everything for the trust box under a lesson, pattern, guide, word or safety page. It only holds what is true today. */
export function trustFor(page: ContentPage): Trust {
  const { locale, type, slug, title, updated } = page.frontmatter;
  const w = WORDS[locale];
  const author = siteAuthor(locale);
  const body = readFileSync(join(process.cwd(), "content", locale, type, `${slug}.mdx`), "utf8").replace(/\{\/\*[\s\S]*?\*\/\}/g, "");
  const links = new Map([...body.matchAll(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g)].map(([, name, href]) => [href, { name, href }]));
  const study = contentPath(locale, "guides", "we-tested-45-patterns");
  const usesStudy = slug !== "we-tested-45-patterns" && (type === "patterns" || body.includes(`(${study}`));
  return {
    ...(author && { author: { label: w.author, name: author.name, href: contentPath(locale, "pages", "about") } }),
    checked: { label: w.checked, date: updated },
    sources: { label: w.sources, items: [...(usesStudy && getPage(locale, "guides", "we-tested-45-patterns") ? [{ name: w.study, href: study }] : []), ...links.values()] },
    method: { label: w.method, href: contentPath(locale, "guides", "how-we-test-patterns") },
    ...(isSet(owner.contactEmail) && { mistake: { label: w.mistake, href: `mailto:${owner.contactEmail}?subject=${encodeURIComponent(`${w.subject} ${title}`)}` } }),
  };
}
