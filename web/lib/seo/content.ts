import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { ArticleFrontmatter, Locale, PatternFrontmatter } from "@/lib/contracts";
import { contentPath, draftsAsReviewed, LOCALES, type PageType } from "./site";

type AnyFrontmatter = PatternFrontmatter | (Omit<ArticleFrontmatter, "type"> & { type: Exclude<PageType, "patterns"> });

/** Written by the owner when a page is approved, next to `status: "reviewed"`. content/check.mjs refuses one without the other. */
interface Review {
  reviewedBy?: string;
  /** YYYY-MM-DD */
  reviewedOn?: string;
}

export interface ContentPage {
  frontmatter: AnyFrontmatter & Review;
  /** Address on the site, for example /hinglish/patterns/hammer */
  path: string;
}

export const PAGE_TYPES: PageType[] = ["lessons", "patterns", "guides", "glossary", "safety", "pages"];

/** Our frontmatter is one `key: JSON value` per line, which is also valid YAML. content/check.mjs enforces it. */
export function parseFrontmatter(source: string, file: string): AnyFrontmatter & Review {
  const block = source.match(/^---\n([\s\S]*?)\n---\n/);
  if (!block) throw new Error(`No frontmatter in ${file}`);
  const entries = block[1].split("\n").map((line) => {
    const at = line.indexOf(": ");
    try {
      return [line.slice(0, at), JSON.parse(line.slice(at + 2))];
    } catch {
      throw new Error(`Cannot read "${line}" in ${file}`);
    }
  });
  return Object.fromEntries(entries) as AnyFrontmatter & Review;
}

let cache: ContentPage[] | undefined;

/** Every page in both languages, sorted by type and order. */
export function allPages(): ContentPage[] {
  if (cache && process.env.NODE_ENV === "production") return cache;
  const root = join(process.cwd(), "content");
  cache = LOCALES.flatMap((locale) =>
    PAGE_TYPES.flatMap((type) => {
      const dir = join(root, locale, type);
      return readdirSync(dir)
        .filter((file) => file.endsWith(".mdx"))
        .map((file) => {
          const frontmatter = parseFrontmatter(readFileSync(join(dir, file), "utf8"), join(dir, file));
          return { frontmatter, path: contentPath(locale, type, frontmatter.slug) };
        })
        .sort((a, b) => a.frontmatter.order - b.frontmatter.order);
    }),
  );
  return cache;
}

export function getPage(locale: Locale, type: PageType, slug: string): ContentPage | undefined {
  return allPages().find(({ frontmatter: f }) => f.locale === locale && f.type === type && f.slug === slug);
}

/** Drafts are never offered to search engines. Only the owner changes a page to "reviewed". */
export function isIndexable(page: ContentPage): boolean {
  return page.frontmatter.status === "reviewed" || draftsAsReviewed();
}

/** The same page in the other languages, itself included. */
export function translations(page: ContentPage): ContentPage[] {
  const { type, slug } = page.frontmatter;
  return allPages().filter(({ frontmatter: f }) => f.type === type && f.slug === slug);
}
