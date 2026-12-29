import "server-only";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { parse } from "yaml";
import type { PageType } from "@/lib/seo/site";
import type { ContentFrontmatter, Locale, PatternFrontmatter } from "@/lib/contracts";

export interface Doc {
  meta: ContentFrontmatter & { animations?: { after: string; show: string }[]; group?: string; chart?: string; summary?: string[] };
  body: string;
  /** Set when the page is shown in another language because this one is missing. */
  fallback?: boolean;
}
export type PatternDoc = Doc & { meta: PatternFrontmatter };

const root = path.join(process.cwd(), "content");
const memo = new Map<string, Doc[]>();

function readFolder(locale: Locale, type: PageType): Doc[] {
  const dir = path.join(root, locale, type);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".mdx"))
    .map((file) => {
      const raw = readFileSync(path.join(dir, file), "utf8");
      const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(raw);
      if (!match) throw new Error(`content/${locale}/${type}/${file} has no frontmatter`);
      const meta = parse(match[1]) as ContentFrontmatter;
      const slug = file.slice(0, -4);
      if (meta.slug !== slug) throw new Error(`content/${locale}/${type}/${file}: slug "${meta.slug}" should be "${slug}"`);
      return { meta: { ...meta, type, locale, related: meta.related ?? [] } as ContentFrontmatter, body: match[2] };
    });
}

/**
 * Every page of one type, in order. Pages missing in Hinglish are shown in English
 * with a note.
 */
export function listDocs(type: PageType, locale: Locale): Doc[] {
  const key = `${type}:${locale}`;
  const cached = process.env.NODE_ENV === "production" ? memo.get(key) : undefined;
  if (cached) return cached;
  const other: Locale = locale === "en" ? "hinglish" : "en";
  const own = readFolder(locale, type);
  const borrowed = readFolder(other, type);
  const have = new Set(own.map((d) => d.meta.slug));
  const all: Doc[] = [...own, ...borrowed.filter((d) => !have.has(d.meta.slug)).map((d) => ({ ...d, fallback: true }))];
  all.sort((a, b) => a.meta.order - b.meta.order || a.meta.title.localeCompare(b.meta.title));
  memo.set(key, all);
  return all;
}

export const listPatterns = (locale: Locale) => listDocs("patterns", locale) as PatternDoc[];

export function getDoc(type: PageType, locale: Locale, slug: string): Doc | null {
  return listDocs(type, locale).find((d) => d.meta.slug === slug) ?? null;
}
