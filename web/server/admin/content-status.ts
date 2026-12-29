import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import type { ContentStatus, ContentType, Locale } from "@/lib/contracts";

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const LOCALES: Locale[] = ["en", "hinglish"];
const TYPES: ContentPage["type"][] = ["lessons", "patterns", "guides", "glossary", "safety", "pages"];

export interface ContentPage {
  locale: Locale;
  /** "pages" are About, FAQ, Risk, Privacy and How to use. */
  type: ContentType | "pages";
  slug: string;
  title: string;
  updated: string;
  status: ContentStatus | "unknown";
  /** Who checked it and on which day. Empty until the owner writes it into the file. */
  reviewedBy: string;
  reviewed: string;
  /** What is not there yet, in plain words. */
  missing: string[];
}

/** Reads one simple `name: value` line from the block between the first two `---` lines. */
export function frontmatterValue(source: string, name: string): string {
  const block = /^---\r?\n([\s\S]*?)\r?\n---/.exec(source)?.[1] ?? "";
  const line = block.split(/\r?\n/).find((l) => l.startsWith(`${name}:`));
  return (line?.slice(name.length + 1).trim() ?? "").replace(/^(["'])(.*)\1$/, "$2");
}

export async function listContent(root = path.join(/* turbopackIgnore: true */ process.cwd(), "content")): Promise<ContentPage[]> {
  const pages: ContentPage[] = [];
  for (const locale of LOCALES)
    for (const type of TYPES) {
      const folder = path.join(/* turbopackIgnore: true */ root, locale, type);
      const files = await readdir(folder).catch((error: NodeJS.ErrnoException) => {
        if (error.code === "ENOENT") return [];
        throw error;
      });
      for (const file of files.filter((f) => f.endsWith(".mdx"))) {
        const source = await readFile(path.join(/* turbopackIgnore: true */ folder, file), "utf8");
        const status = frontmatterValue(source, "status");
        const [title, description, updated, reviewedBy, reviewed] = ["title", "description", "updated", "reviewedBy", "reviewed"].map((name) => frontmatterValue(source, name));
        const gaps = (source.match(/\[OWNER/g) ?? []).length;
        pages.push({
          locale,
          type,
          slug: file.slice(0, -4),
          title,
          updated,
          status: status === "draft" || status === "reviewed" ? status : "unknown",
          reviewedBy,
          reviewed,
          missing: [
            !title && "title",
            !description && "description",
            !DAY.test(updated) && "date of the last fact check",
            gaps > 0 && `${gaps} ${gaps === 1 ? "place" : "places"} only the owner can fill in`,
            status === "reviewed" && !reviewedBy && "who reviewed it",
            status === "reviewed" && !DAY.test(reviewed) && "when it was reviewed",
          ].filter((m) => typeof m === "string"),
        });
      }
    }
  for (const page of pages)
    if (!pages.some((other) => other.locale !== page.locale && other.type === page.type && other.slug === page.slug)) page.missing.push("the other language");
  return pages;
}

/** The day six months before this one. A page last checked before it is due again. */
export function sixMonthsBefore(now: Date): string {
  const day = new Date(now);
  day.setUTCDate(1);
  day.setUTCMonth(day.getUTCMonth() - 6);
  const lastDay = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + 1, 0)).getUTCDate();
  day.setUTCDate(Math.min(now.getUTCDate(), lastDay));
  return day.toISOString().slice(0, 10);
}

/** Reviewed pages whose last review is too long ago, or has no date. Drafts are waiting anyway. */
export const dueAgain = (pages: ContentPage[], now = new Date()) =>
  pages.filter((p) => p.status === "reviewed" && (DAY.test(p.reviewed) ? p.reviewed : p.updated) < sixMonthsBefore(now));

const checkResult = z.object({
  at: z.iso.datetime(),
  pages: z.number(),
  draftsAsReviewed: z.boolean(),
  problems: z.record(z.string(), z.number()),
  warnings: z.record(z.string(), z.number()),
  byPage: z.record(z.string(), z.array(z.string())),
});
export type CheckResult = z.infer<typeof checkResult>;

/** What `npm run seo:check -- --save-result` found last. Null when it was never saved, or cannot be read. */
export async function lastSeoCheck(file = path.join(/* turbopackIgnore: true */ process.cwd(), "lib/seo/last-check.json")): Promise<CheckResult | null> {
  try {
    return checkResult.parse(JSON.parse(await readFile(/* turbopackIgnore: true */ file, "utf8")));
  } catch {
    return null;
  }
}
