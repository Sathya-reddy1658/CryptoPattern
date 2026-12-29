/** What a page lost between two versions of the site. Pure functions: the guard collects, this compares. */
import { gzipSync } from "node:zlib";
import { readOutline } from "./html.mjs";
import * as S from "./site.mjs";

const LIMITS = { sentenceWords: 5, wordsLost: 0.25, linksLost: 0.2, heavierKb: 8, heavier: 0.2, scriptKb: 60, lateWords: 15, hiddenWords: 12, textLower: 500 };
/** Letters and digits only, no spaces: "your<br>progress" and "your progress" are the same words. */
const bare = (s) => s.toLowerCase().replace(/[^a-z0-9₹%]+/g, "");
const wordsIn = (s) => s.split(/\s+/).filter(Boolean).length;
const targetOf = (href, path) => {
  if (!URL.canParse(href, S.SITE + path)) return null;
  const url = new URL(href, S.SITE + path);
  return url.origin === S.SITE && url.pathname !== path ? url.pathname : null;
};

/** Everything worth remembering about one version of the site, small enough for a file. */
export function snapshot(site, result, seen, about) {
  const pages = {};
  for (const [path, page] of site.pages) {
    if (page.status !== 200 || path.includes("seo-check")) continue;
    const o = readOutline(page.html);
    pages[path] = {
      title: page.titles[0] ?? "", description: page.descriptions[0] ?? "", indexable: result.indexable.includes(path),
      headings: o.headings, lines: o.lines, words: o.words, lateWords: o.lateWords, h1After: o.h1After,
      links: [...new Set(o.links.map((l) => targetOf(l.href, path)).filter(Boolean))],
      allLinks: [...new Set(o.allLinks.map((l) => targetOf(l.href, path)).filter(Boolean))],
      pictures: o.pictures, files: o.files, unnamed: o.unnamed, types: o.types,
      kb: Math.round(page.html.length / 1024), sentKb: Math.round(gzipSync(page.html).length / 1024),
      ...(seen?.[path] && { seen: seen[path] }),
    };
  }
  return { ...about, pages, redirects: Object.fromEntries([...site.redirects].map(([p, r]) => [p, r.to])), problems: result.problems, typicalKb: result.typicalKb };
}

/**
 * 3 = search or readers lose something, 2 = check it, 1 = good to know
 * `written` maps a path to the text of its lesson file, to tell a lost lesson sentence from a lost label of the design.
 */
export function compare(before, after, written = {}) {
  const found = [];
  const add = (weight, kind, path, detail) => found.push({ weight, kind, path, detail });

  const known = new Set(before.problems.map((p) => `${p.rule} ${p.path} ${p.detail}`));
  for (const p of after.problems) if (!known.has(`${p.rule} ${p.path} ${p.detail}`)) add(3, `check: ${p.rule}`, p.path, p.detail);

  const into = (site) => {
    const count = new Map();
    for (const p of Object.values(site.pages)) for (const l of p.links) count.set(l, (count.get(l) ?? 0) + 1);
    return count;
  };
  const [linksBefore, linksAfter] = [into(before), into(after)];

  // The frame around every page sends some words late, on some pages and not on others. That is not a loss.
  const late = Object.values(before.pages).map((p) => p.lateWords).sort((x, y) => x - y);
  const usual = late[late.length >> 1] ?? 0;

  for (const [path, a] of Object.entries(before.pages)) {
    const b = after.pages[path];
    if (!b) {
      const to = after.redirects[path];
      add(to ? 1 : 3, "address changed", path, to ? `now redirects to ${to}` : "is gone, and nothing redirects from it");
      continue;
    }
    const content = S.isContentPage(path);
    const open = a.indexable;

    // Words
    const all = bare(b.lines.join(" "));
    const sentences = a.lines.flatMap((l) => l.split(/(?<=[.!?])\s+/)).filter((s) => wordsIn(s) >= LIMITS.sentenceWords);
    const lost = sentences.filter((s) => !all.includes(bare(s)));
    const file = written[path] === undefined ? null : bare(written[path]);
    const fromFile = (s) => file === null || file.includes(bare(s));
    const lesson = lost.filter(fromFile);
    if (content && lesson.length) add(3, "lesson text missing", path, `${lesson.length} of ${sentences.length} sentences are no longer in the page, first: "${short(lesson[0])}"`);
    if (content && lost.length > lesson.length) add(1, "other words gone", path, `"${short(lost.find((s) => !fromFile(s)))}"`);
    if (!content && b.words < a.words * (1 - LIMITS.wordsLost)) add(open ? 2 : 1, "less text", path, `${a.words} words before, ${b.words} now`);
    if (b.lateWords > Math.max(a.lateWords, usual) + LIMITS.lateWords) add(open ? 3 : 1, "text needs JavaScript", path, `${b.lateWords - Math.max(a.lateWords, usual)} more words are only put in place by a script`);

    // Headings
    const h1 = b.headings.filter((h) => h.level === 1);
    if (h1.length !== 1 || !h1[0].text) add(3, "main heading", path, `has ${h1.length} main headings${h1.length === 1 ? ", and it is empty" : ""}`);
    else if (a.headings.find((h) => h.level === 1)?.text !== h1[0].text) add(1, "main heading reworded", path, `"${a.headings.find((h) => h.level === 1)?.text}" is now "${h1[0].text}"`);
    const now = b.headings.map((h) => bare(h.text));
    const gone = a.headings.filter((h) => h.level > 1 && !now.some((n) => n.includes(bare(h.text))));
    if (gone.length) add(content && gone.some((h) => fromFile(h.text)) ? 3 : 1, "headings gone", path, `${gone.length}: ${gone.slice(0, 3).map((h) => `"${h.text}"`).join(", ")}`);
    const ids = new Set(b.headings.map((h) => h.id));
    const anchors = a.headings.filter((h) => h.id && !ids.has(h.id) && !gone.includes(h));
    if (anchors.length) add(2, "heading ids changed", path, anchors.slice(0, 3).map((h) => `#${h.id}`).join(", "));
    const jump = b.headings.findIndex((h, i) => i && h.level > b.headings[i - 1].level + 1);
    if (jump > 0 && !a.headings.some((h, i) => i && h.level > a.headings[i - 1].level + 1)) add(1, "heading level skipped", path, `h${b.headings[jump - 1].level} is followed by h${b.headings[jump].level} "${b.headings[jump].text}"`);

    // Links
    const cut = a.links.filter((l) => !b.links.includes(l));
    if (cut.length && open) {
      const orphan = cut.filter((l) => !linksAfter.get(l) && linksBefore.get(l));
      if (orphan.length) add(3, "no page links here any more", path, `${orphan.slice(0, 4).join(", ")}`);
      if (cut.length > Math.max(1, a.links.length * LIMITS.linksLost) || content) add(content ? 3 : 2, "fewer internal links", path, `${a.links.length} before, ${b.links.length} now, missing: ${cut.slice(0, 5).join(", ")}${cut.length > 5 ? ` and ${cut.length - 5} more` : ""}`);
    }
    const menu = a.allLinks.filter((l) => !a.links.includes(l) && !b.allLinks.includes(l));
    if (menu.length) add(2, "gone from menu or footer", path, menu.slice(0, 6).join(", "));

    // Pictures
    const nameless = b.unnamed.length - a.unnamed.length;
    if (nameless > 0) add(open ? 2 : 1, "picture without words", path, `${nameless} more: ${[...new Set(b.unnamed)].slice(0, 3).join(", ")}`);
    if (content && b.pictures < a.pictures) add(2, "fewer described pictures", path, `${a.pictures} before, ${b.pictures} now`);

    // Tags and data
    const types = a.types.filter((t) => !b.types.includes(t));
    if (types.length || b.types.includes("unreadable")) add(3, "structured data", path, types.length ? `lost ${types.join(", ")}` : "cannot be read");
    if (a.indexable !== b.indexable) add(3, "may be indexed", path, a.indexable ? "was open to search engines, now closed" : "was closed to search engines, now open");
    if (a.title !== b.title) add(1, "title changed", path, `"${a.title}" is now "${b.title}"`);
    if (a.description !== b.description) add(1, "description changed", path, `now "${b.description}"`);

    // Weight
    if (b.sentKb - a.sentKb >= LIMITS.heavierKb && b.sentKb > a.sentKb * (1 + LIMITS.heavier)) add(open ? 2 : 1, "heavier page", path, `${a.sentKb} KB before, ${b.sentKb} KB now, compressed (${a.kb} and ${b.kb} KB unpacked)`);

    looks(path, a.seen, b.seen, open);
  }
  for (const path of Object.keys(after.pages)) if (!before.pages[path]) add(1, "new page", path, after.pages[path].title);

  function looks(path, a, b, open) {
    if (!b) return;
    if (b.failed) return add(2, "browser could not read it", path, b.failed);
    const count = (list) => list.reduce((n, t) => n + wordsIn(t), 0);
    const old = a && !a.failed ? a : null;
    // Hidden with scripts on as well: a choice of the design, for example a line only for wide screens.
    const always = new Set(b.loaded.hidden ?? []);
    const [waits, never] = [b.plain.hidden.filter((t) => !always.has(t)), b.plain.hidden.filter((t) => always.has(t))];
    const strong = open ? 3 : 1;
    const longest = (list) => short(list.toSorted((x, y) => y.length - x.length)[0]);
    const earlier = old ? count(old.plain.hidden) : 0;
    if (!b.plain.h1Seen) add(strong, "main heading invisible without JavaScript", path, "the h1 is hidden until a script runs");
    if (count(b.plain.hidden) > earlier + LIMITS.hiddenWords) {
      if (count(waits) > LIMITS.hiddenWords) add(strong, "text invisible without JavaScript", path, `${count(waits)} words, first: "${longest(waits)}"`);
      // Without an earlier look nobody knows whether this branch hid it.
      if (old && count(never) > LIMITS.hiddenWords) add(open ? 2 : 1, "text not shown on a phone", path, `${count(never)} words, first: "${longest(never)}"`);
    }
    if (old && b.plain.textTop !== null && old.plain.textTop !== null && b.plain.textTop > old.plain.textTop + LIMITS.textLower) add(open ? 2 : 1, "first sentence is further down", path, `${old.plain.textTop} px before, ${b.plain.textTop} px now (a phone screen is 844)`);
    if (b.plain.h1Top > 844) add(strong, "main heading below the first screen", path, `${b.plain.h1Top} px down`);
    if (old && b.loaded.scriptKb > old.loaded.scriptKb + LIMITS.scriptKb) add(open ? 2 : 1, "more JavaScript", path, `${old.loaded.scriptKb} KB before, ${b.loaded.scriptKb} KB now`);
    if (b.loaded.overflow && !old?.loaded.overflow) add(2, "wider than a phone", path, "the page can be pushed sideways at 390 px");
    const errors = b.loaded.errors.filter((e) => !old?.loaded.errors.includes(e));
    if (errors.length) add(3, "script error", path, errors[0]);
  }
  return found.sort((x, y) => y.weight - x.weight);
}

const short = (s = "") => (s.length > 90 ? `${s.slice(0, 90)}...` : s);

/** One entry per kind, worst first, with the number of pages and a few examples. */
export function summary(found, all = false) {
  const names = ["", "Good to know", "Check these", "Must be fixed"];
  const lines = [];
  for (const weight of [3, 2, 1]) {
    const kinds = Map.groupBy(found.filter((f) => f.weight === weight), (f) => f.kind);
    if (!kinds.size) continue;
    lines.push("", `## ${names[weight]}`, "");
    for (const [kind, list] of [...kinds].sort((a, b) => b[1].length - a[1].length)) {
      lines.push(`- **${kind}**: ${list.length} ${list.length === 1 ? "page" : "pages"}`);
      for (const f of all ? list : list.slice(0, 4)) lines.push(`  - ${f.path}: ${f.detail}`);
      if (!all && list.length > 4) lines.push(`  - and ${list.length - 4} more`);
    }
  }
  return lines.length ? lines.join("\n").trim() : "Nothing was lost.";
}
