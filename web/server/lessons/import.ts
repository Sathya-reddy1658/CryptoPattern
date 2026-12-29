import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { proLessons } from "@/db/schema";
import type { Locale } from "@/lib/contracts";
import { frontmatterValue } from "../admin/content-status";
import { audit } from "../audit";
import { indexProLessons } from "../search/build";

const LOCALES: Locale[] = ["en", "hinglish"];

function titleOf(source: string) {
  const raw = /^title:\s*(".*")\s*$/m.exec(source)?.[1];
  // Double quotes in YAML use the same escapes as JSON.
  return raw ? (JSON.parse(raw) as string) : frontmatterValue(source, "title");
}

async function readFolder(root: string) {
  const lessons: (typeof proLessons.$inferInsert)[] = [];
  const problems: string[] = [];
  const now = new Date();
  for (const locale of LOCALES) {
    const files = (await readdir(path.join(root, locale))).filter((f) => f.endsWith(".mdx")).sort();
    for (const file of files) {
      const source = await readFile(path.join(root, locale, file), "utf8");
      const slug = file.slice(0, -4);
      const body = source.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "").trim();
      const wrong = (what: string) => problems.push(`${locale}/${file}: ${what}`);
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) wrong("the file name is not a page name");
      if (frontmatterValue(source, "slug") !== slug) wrong("slug does not match the file name");
      if (frontmatterValue(source, "locale") !== locale) wrong("locale does not match the folder");
      if (frontmatterValue(source, "access") !== "pro") wrong('access is not "pro"');
      const title = titleOf(source);
      if (!title) wrong("no title");
      if (!body || body === source.trim()) wrong("no lesson text after the frontmatter");
      lessons.push({ slug, locale, title, body, updatedAt: now });
    }
  }
  for (const { slug, locale } of lessons)
    if (!lessons.some((l) => l.slug === slug && l.locale !== locale)) problems.push(`${locale}/${slug}.mdx: the other language is missing`);
  if (lessons.length === 0) problems.push("no .mdx files found");
  return { lessons, problems };
}

/** Adds or replaces every lesson in <folder>/<locale>/<slug>.mdx. All or nothing. Never removes a lesson. */
export async function importProLessons(folder: string) {
  const { lessons, problems } = await readFolder(folder);
  if (problems.length > 0) throw new Error(`Nothing was changed.\n${problems.join("\n")}`);
  return getDb().transaction(async (tx) => {
    await tx
      .insert(proLessons)
      .values(lessons)
      .onConflictDoUpdate({
        target: [proLessons.slug, proLessons.locale],
        set: { title: sql`excluded.title`, body: sql`excluded.body`, updatedAt: sql`excluded.updated_at` },
        setWhere: sql`(${proLessons.title}, ${proLessons.body}) is distinct from (excluded.title, excluded.body)`,
      });
    await indexProLessons(tx);
    await audit(tx, "cli", "lessons.import", { files: lessons.length });
    const stored = await tx.select({ slug: proLessons.slug, locale: proLessons.locale }).from(proLessons);
    const notInFolder = stored.filter((s) => !lessons.some((l) => l.slug === s.slug && l.locale === s.locale));
    return { imported: lessons.length, notInFolder: notInFolder.map((s) => `${s.locale}/${s.slug}`) };
  });
}
