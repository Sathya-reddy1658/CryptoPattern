import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { eq, sql } from "drizzle-orm";
import { getDb, type Db } from "@/db/client";
import { proLessons, searchPassages } from "@/db/schema";
import { allPages } from "@/lib/seo/content";
import { contentPath } from "@/lib/seo/site";
import { toPassages } from "./passages";

/** Any fixed number: only one server builds at a time. */
const BUILD_LOCK = 7_301_002;
/** Change this when passages.ts cuts pages differently. */
const VERSION = 1;

type Row = typeof searchPassages.$inferInsert;

async function save(tx: Db, rows: Row[]) {
  for (let i = 0; i < rows.length; i += 500) await tx.insert(searchPassages).values(rows.slice(i, i + 500));
}

async function publicRows(): Promise<{ rows: Row[]; fingerprint: string }> {
  const root = path.join(/* turbopackIgnore: true */ process.cwd(), "content");
  const pages = await Promise.all(
    allPages().map(async (page) => {
      const { locale, type, slug } = page.frontmatter;
      return { ...page, source: await readFile(path.join(/* turbopackIgnore: true */ root, locale, type, `${slug}.mdx`), "utf8") };
    }),
  );
  const hash = createHash("sha256").update(`v${VERSION}`);
  for (const page of pages) hash.update(page.path).update(page.source);
  const fingerprint = hash.digest("hex");
  const rows = pages.flatMap(({ frontmatter: f, path: address, source }) => {
    const { promise = "", summary = [] } = f as { promise?: string; summary?: string[] };
    return toPassages(source.replace(/^---\n[\s\S]*?\n---\n/, ""), [f.description, promise, summary.join("\n")]).map(
      (p, position): Row => ({ locale: f.locale, access: "free", path: address, title: f.title, position, ...p, fingerprint }),
    );
  });
  return { rows, fingerprint };
}

async function build() {
  const { rows, fingerprint } = await publicRows();
  await getDb().transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(${BUILD_LOCK})`);
    const [current] = await tx
      .select({ fingerprint: searchPassages.fingerprint })
      .from(searchPassages)
      .where(eq(searchPassages.access, "free"))
      .limit(1);
    if (current?.fingerprint === fingerprint) return;
    await tx.delete(searchPassages).where(eq(searchPassages.access, "free"));
    await save(tx, rows);
  });
}

let ready: Promise<void> | undefined;

/** Makes sure the search table matches the content files of this version of the site. Does the work once per start. */
export function searchReady(): Promise<void> {
  ready ??= build().catch((error: unknown) => {
    ready = undefined;
    throw error;
  });
  return ready;
}

/** Called whenever PRO lessons are imported. */
export async function indexProLessons(tx: Db) {
  const lessons = await tx.select().from(proLessons);
  await tx.delete(searchPassages).where(eq(searchPassages.access, "pro"));
  await save(
    tx,
    lessons.flatMap(({ slug, locale, title, body }) =>
      toPassages(body, []).map(
        (p, position): Row => ({ locale, access: "pro", path: contentPath(locale, "lessons", slug), title, position, ...p, fingerprint: "pro" }),
      ),
    ),
  );
}
