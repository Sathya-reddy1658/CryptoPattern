// Writes docs/internal-links.md from the pages themselves. Usage: node content/link-map.mjs
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL(".", import.meta.url)), pages = [];
const SECTION = { lessons: "/academy/", patterns: "/academy/patterns/", glossary: "/academy/glossary/", guides: "/academy/guides/", safety: "/academy/guides/", pages: "/" };
for (const type of Object.keys(SECTION)) for (const f of readdirSync(join(root, "en", type))) {
  const [, head, body] = readFileSync(join(root, "en", type, f), "utf8").match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  const fm = Object.fromEntries(head.split("\n").map((l) => { const i = l.indexOf(": "); return [l.slice(0, i), JSON.parse(l.slice(i + 2))]; }));
  pages.push({ key: `${type}/${fm.slug}`, url: SECTION[type] + fm.slug, fm, links: [...body.matchAll(/\]\((\/[^)#]*)/g)].map((m) => m[1]) });
}
pages.sort((a, b) => a.fm.type.localeCompare(b.fm.type) || a.fm.order - b.fm.order);
const byUrl = new Map(pages.map((p) => [p.url, p.key]));
for (const p of pages) p.out = new Set([...p.fm.related, ...p.links.map((l) => byUrl.get(l)).filter(Boolean)].filter((k) => k !== p.key));
for (const p of pages) p.in = pages.filter((q) => q.out.has(p.key)).map((q) => q.key);
const pick = (p, t) => [...new Set([...p.out, ...p.in])].filter((k) => k.startsWith(t + "/")).map((k) => k.split("/")[1]).sort().join(", ") || "none";

const lines = ["# Internal link map", "", "Made by `node content/link-map.mjs` from the English pages. Do not edit by hand.", "",
  "**Shape:** Home > Academy > Patterns, Glossary or Guides > page > related pages. Signals link into the academy with `signalLinks()`.", "",
  "- `relatedLinks()` in `lib/seo/links.ts` shows a page's own choices first, then pages that point back to it.",
  "- `node content/check.mjs` fails on a broken link, a link that leaves its language, or a page nothing points to.", "",
  "## The course and what it connects to", "", "| Episode | Patterns | Glossary |", "|---|---|---|",
  ...pages.filter((p) => p.fm.type === "lessons").map((p) => `| ${p.fm.order}. ${p.fm.slug} | ${pick(p, "patterns")} | ${pick(p, "glossary")} |`),
  "", "## Every page", "", "| Page | Links out | Links in |", "|---|---|---|", ...pages.map((p) => `| ${p.key} | ${p.out.size} | ${p.in.length} |`)];
writeFileSync(join(root, "../docs/internal-links.md"), lines.join("\n") + "\n");
console.log(pages.length, "pages mapped. Fewest links in:", pages.filter((p) => p.fm.type !== "pages").sort((a, b) => a.in.length - b.in.length).slice(0, 5).map((p) => `${p.key} ${p.in.length}`).join(", "));
