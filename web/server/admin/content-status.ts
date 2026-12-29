import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { ContentStatus, ContentType, Locale } from "@/lib/contracts";

const LOCALES: Locale[] = ["en", "hinglish"];
const TYPES: ContentType[] = ["lessons", "patterns", "guides", "glossary", "safety"];

export interface ContentPage {
  locale: Locale;
  type: ContentType;
  slug: string;
  title: string;
  updated: string;
  status: ContentStatus | "unknown";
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
        pages.push({
          locale,
          type,
          slug: file.slice(0, -4),
          title: frontmatterValue(source, "title"),
          updated: frontmatterValue(source, "updated"),
          status: status === "draft" || status === "reviewed" ? status : "unknown",
        });
      }
    }
  return pages;
}
