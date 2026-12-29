import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/*
 * An address such as /academy/no-such-lesson would answer 200 with a "not found" text, because the page starts sending
 * before it knows. Search engines call that a soft 404. These rules send every unknown address in the academy to a
 * path that has no page, which answers a real 404. next.config.ts reads this file, so it uses no "@/" imports.
 */
const content = join(process.cwd(), "content");
const slugs = (type: string) => ["en", "hinglish"].flatMap((l) => readdirSync(join(content, l, type)).filter((f) => f.endsWith(".mdx")).map((f) => f.slice(0, -4)));

const lessons = () => {
  const course: { levels: { lessons: { slug: string }[] }[] } = JSON.parse(readFileSync(join(content, "course.json"), "utf8"));
  return course.levels.flatMap((l) => l.lessons.map((x) => x.slug));
};

/** Use in next.config.ts: `rewrites: async () => ({ beforeFiles: missingPages(), afterFiles: [], fallback: [] })`. */
export function missingPages(): { source: string; destination: string }[] {
  const known: [section: string, slugs: string[]][] = [
    ["/academy", [...lessons(), "patterns", "guides", "glossary"]],
    ["/academy/patterns", slugs("patterns")],
    ["/academy/guides", [...slugs("guides"), ...slugs("safety")]],
    ["/academy/glossary", slugs("glossary")],
  ];
  return ["", "/hinglish"].flatMap((prefix) =>
    known.map(([section, list]) => ({ source: `${prefix}${section}/:slug((?!(?:${[...new Set(list)].join("|")})$)[^/]+)`, destination: "/page-not-found" })));
}
