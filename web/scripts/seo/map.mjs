/**
 * npm run seo:map            checks lib/seo/search-map.json: every page has one search phrase, and no two pages want the same one
 * npm run seo:map -- --save  also writes the readable list to docs/search-map.md
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SMALL = new Set("a an and the in on of for to my your is are do does what how vs or with aur ya mein me ka ki ke ko se par kya hai hain kaise hota hote kaun kaunsa kare karein pattern crypto trading trade".split(" "));
const words = (s) => s.toLowerCase().replace(/['’]/g, "").split(/[^a-z0-9%₹/]+/).filter(Boolean);
/** The words that carry the meaning, without a plural s. When only small words are left, all of them count. */
const core = (s) => {
  const all = words(s).map((w) => (w.length > 4 ? w.replace(/s$/, "") : w));
  const big = all.filter((w) => !SMALL.has(w));
  return new Set(big.length ? big : all);
};

/** The same big words, or all of the shorter one's when it has at least two. */
const overlap = (a, b) => {
  const [small, large] = a.size <= b.size ? [a, b] : [b, a];
  return (small.size >= 2 || small.size === large.size) && [...small].every((w) => large.has(w));
};

/** `titles` maps "en/academy/doji" to the title a search engine gets. */
export function checkMap(map, titles) {
  const wrong = [];
  const near = [];
  for (const language of ["en", "hinglish"]) {
    const list = Object.entries(map).map(([page, m]) => ({ page, phrase: m[language].phrase, words: [...new Set(words(m[language].phrase))].sort().join(" "), core: core(m[language].phrase) }));
    for (const [i, a] of list.entries()) {
      const title = titles[`${language}/${a.page}`];
      if (title === undefined) wrong.push(`${language} /${a.page}: is in the map, but there is no such page`);
      else {
        const has = core(title);
        const absent = [...a.core].filter((w) => !has.has(w) && !words(title).includes(w));
        if (absent.length) wrong.push(`${language} /${a.page}: the title "${title}" does not say "${absent.join(" ")}" of "${a.phrase}"`);
      }
      for (const b of list.slice(i + 1)) {
        if (a.words === b.words) wrong.push(`${language}: "${a.phrase}" is wanted by /${a.page} and /${b.page}`);
        else if (overlap(a.core, b.core)) near.push({ language, a, b });
      }
    }
  }
  for (const key of Object.keys(titles)) if (!map[key.slice(key.indexOf("/") + 1)]) wrong.push(`${key}: has no search phrase`);
  return { wrong, near };
}

/** Titles of the pages in content/, with the search title of the map where there is one. */
export function contentTitles(map, web = WEB) {
  const at = { lessons: "academy/", patterns: "academy/patterns/", glossary: "academy/glossary/", guides: "academy/guides/", safety: "academy/guides/", pages: "" };
  const titles = {};
  for (const language of ["en", "hinglish"]) for (const [type, folder] of Object.entries(at)) for (const f of readdirSync(path.join(web, "content", language, type))) {
    if (!f.endsWith(".mdx")) continue;
    const page = folder + f.slice(0, -4);
    titles[`${language}/${page}`] = map[page]?.[language].title ?? JSON.parse(readFileSync(path.join(web, "content", language, type, f), "utf8").match(/^title: (.*)$/m)[1]);
  }
  return titles;
}

const EVIDENCE = { reported: "reported", others: "others write for it", judgement: "judgement" };
function readable(map, titles, near) {
  const groups = [["Main pages", (p) => !p.startsWith("academy/")], ["Lessons and lists", (p) => /^academy\/[^/]+$/.test(p)], ["Guides and safety", (p) => p.startsWith("academy/guides/")], ["Patterns", (p) => p.startsWith("academy/patterns/")], ["Glossary", (p) => p.startsWith("academy/glossary/")]];
  const count = (e) => Object.values(map).filter((m) => m.evidence === e).length;
  const row = ([page, m]) => `| /${page} | ${m.en.phrase} | ${m.hinglish.phrase} | ${EVIDENCE[m.evidence]} | ${m.note ?? ""} |`;
  return `# Search map: one main phrase per page

Made by \`npm run seo:map -- --save\` from \`lib/seo/search-map.json\`. Change that file, not this one.

**We have no search numbers.** "Others write for it" means that several other sites have a page about this phrase, seen in a few searches with a US-based tool in December 2026. That hints at demand and proves competition. "Judgement" means nobody checked it. The owner's Keyword Planner file will replace both (list in \`seo-plan.md\`).

${Object.keys(map).length} pages: ${count("others")} with others writing for it, ${count("judgement")} by judgement.

**How pages that look alike are kept apart:** a glossary page answers "what is it", a lesson "how do I use it", a guide solves one situation, a pattern page is about one shape and its test.
${groups.map(([name, test]) => `\n## ${name}\n\n| Page | English | Hinglish | Evidence | Note |\n|---|---|---|---|---|\n${Object.entries(map).filter(([p]) => test(p)).map(row).join("\n")}`).join("\n")}

## Gaps

| Search | Evidence | Now | Proposal |
|---|---|---|---|
| is crypto trading legal in india | Reported: a news site says Google Trends shows growing searches for it in India ([Coinedition, 20 August 2026](https://coinedition.com/crypto-trading-is-trending-in-india-whats-driving-traders-toward-binance-and-delta-exchange/)). Exchanges and law sites have pages about it | Two sentences in the FAQ | A guide of its own, only if a lawyer checks it. The owner decides |
| bull flag success rate, and the same for other patterns | Other sites quote 60 to 72%, mostly without a method | Our pattern pages show the count and the chance score | Nothing new. Let the pattern pages link to the study |

## Close pairs to watch

These share their main words but ask different things. If Search Console shows both for one search, make one of them clearer or merge them.

${near.map(({ language, a, b }) => `- ${language}: "${a.phrase}" (/${a.page}) and "${b.phrase}" (/${b.page})`).join("\n")}
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const map = JSON.parse(readFileSync(path.join(WEB, "lib/seo/search-map.json"), "utf8"));
  const titles = contentTitles(map);
  const content = Object.fromEntries(Object.entries(map).filter(([p]) => `en/${p}` in titles));
  const { wrong } = checkMap(content, titles);
  const { near } = checkMap(map, {});
  const same = checkMap(map, {}).wrong.filter((w) => w.includes("is wanted by"));
  const all = [...new Set([...wrong, ...same])];
  for (const w of all) console.log(w);
  console.log(`${Object.keys(map).length} pages in the map, ${all.length} problems, ${near.length} close pairs`);
  if (process.argv.includes("--save")) writeFileSync(path.join(WEB, "docs/search-map.md"), readable(map, titles, near));
  process.exitCode = all.length ? 1 : 0;
}
