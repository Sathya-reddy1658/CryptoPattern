// Checks every page against the content rules. Usage: node content/check.mjs
// Exits with an error if anything breaks a rule.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL(".", import.meta.url)), app = join(root, "..");
const LOCALES = ["en", "hinglish"], TYPES = ["lessons", "patterns", "guides", "glossary", "safety", "pages"];
const EXPECTED = { lessons: 10, patterns: 15, guides: 6, glossary: 16, safety: 3, pages: 3 };
const errors = [], warnings = [];
const err = (f, m) => errors.push(`${f}: ${m}`);
const json = (p) => JSON.parse(readFileSync(join(app, p), "utf8"));
const pc = (v) => `${(v * 100).toFixed(1)}%`;

const pages = new Map();
for (const loc of LOCALES) for (const type of TYPES) {
  const dir = join(root, loc, type), files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".mdx")) : [];
  if (files.length !== EXPECTED[type]) err(`${loc}/${type}`, `expected ${EXPECTED[type]} pages, found ${files.length}`);
  for (const f of files) {
    const id = `${loc}/${type}/${f}`, raw = readFileSync(join(dir, f), "utf8"), m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    if (!m) { err(id, "no frontmatter"); continue; }
    const fm = {};
    for (const line of m[1].split("\n")) { const i = line.indexOf(": "); try { fm[line.slice(0, i)] = JSON.parse(line.slice(i + 2)); } catch { err(id, `cannot read: ${line}`); } }
    pages.set(`${loc}/${type}/${fm.slug}`, { id, loc, type, fm, body: m[2] });
    if (`${fm.slug}.mdx` !== f || fm.locale !== loc || fm.type !== type) err(id, "slug, locale or type does not match the file path");
  }
}

// Words and claims the hard rules forbid, in both languages.
const BANNED = [
  [/currenc(y|ies)/i, "restricted word"], [/securities/i, "restricted word"], [/custodian/i, "restricted word"], [/depositor(y|ies)\b/i, "restricted word"],
  [/\b(nifty|sensex|f&o|share market|stock market|intraday)\b/i, "Indian shares or F&O"], [/87\.7/, "SEBI F&O loss figure"],
  [/\b(sure[- ]?shot|risk[- ]free|double your money|financial freedom|get rich|win more|100% (accurate|profit))\b/i, "profit promise"],
  [/[\u0900-\u097F]/, "Devanagari script"], [/—/, "em dash"], [/(ref|referral|affiliate)=/i, "referral link"],
  [/\b(sebi|rbi)[- ](registered|approved|compliant)\b/i, "false approval claim"],
];
const words = (t) => t.split(/\s+/).filter(Boolean).length;
const seen = { title: new Map(), description: new Map() };
const inbound = new Map();

for (const [key, p] of pages) {
  const { id, loc, type, fm, body } = p, all = `${fm.title}\n${fm.description}\n${body}`;
  for (const k of ["title", "description", "slug", "locale", "type", "level", "order", "updated", "status", "related"]) if (fm[k] === undefined) err(id, `missing ${k}`);
  if (fm.title.length > 60) err(id, `title is ${fm.title.length} characters, limit 60`);
  if (fm.description.length < 110 || fm.description.length > 165) err(id, `description is ${fm.description.length} characters, want 110 to 165`);
  for (const k of ["title", "description"]) { if (seen[k].has(fm[k])) err(id, `same ${k} as ${seen[k].get(fm[k])}`); seen[k].set(fm[k], id); }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fm.updated)) err(id, "bad date");
  if (!["draft", "reviewed"].includes(fm.status)) err(id, "bad status");
  if (fm.status === "reviewed" && /\[OWNER/.test(body)) err(id, "marked reviewed but still has an [OWNER ...] placeholder");
  for (const [re, why] of BANNED) { const hit = all.match(re); if (hit) err(id, `${why}: "${hit[0]}"`); }
  if (/guarantee/i.test(all.replace(/"[^"]*guaranteed[^"]*"/gi, "")) && !/not a guarantee|guarantee nahi|cannot|nahi|no guarantee|not a promise/i.test(all)) err(id, "guarantee wording");
  if (/^# /m.test(body)) err(id, "has an H1 in the body; the page title is the H1");
  if (!pages.has(`${loc === "en" ? "hinglish" : "en"}/${type}/${fm.slug}`)) err(id, "no page in the other language");
  const min = type === "glossary" ? 170 : 300;
  if (words(body) < min) (type === "pages" ? warnings : errors).push(`${id}: only ${words(body)} words`);
  const prefix = loc === "en" ? "" : "/hinglish";
  const links = [...body.matchAll(/\]\((\/[^)#\s]*)\)/g)].map((m) => m[1]);
  for (const l of links) {
    if (loc === "en" ? l.startsWith("/hinglish") : !l.startsWith("/hinglish/")) { err(id, `link leaves its language: ${l}`); continue; }
    const rel = l.slice(prefix.length + 1), target = pages.has(`${loc}/${rel}`) ? `${loc}/${rel}` : `${loc}/pages/${rel}`;
    if (!pages.has(target)) err(id, `broken link ${l}`); else if (target !== key) inbound.set(target, (inbound.get(target) ?? 0) + 1);
  }
  for (const r of fm.related) { if (!pages.has(`${loc}/${r}`)) err(id, `broken related ${r}`); if (r === `${type}/${fm.slug}`) err(id, "related to itself"); if (r.startsWith("pages/")) err(id, "related may not use pages/"); }
  if (type !== "pages" && new Set([...links.map((l) => l.slice(prefix.length + 1)), ...fm.related]).size < 3) err(id, "fewer than 3 internal links");
  if (loc === "hinglish" && (body.match(/\b(hai|nahi|ka|ki|ke|mein|se|kya)\b/gi) ?? []).length / words(body) < (fm.slug === "a-z" ? 0.05 : 0.08)) err(id, "does not read as Hinglish");

  if (type === "patterns") {
    const s = json(`study/results/${fm.studyId}.json`), ex = json(`study/examples/${fm.slug}.json`).failed;
    for (const [name, v] of [["failure rate", pc(s.failureRate)], ["success rate", pc(s.successRate)], ["chance score", pc(s.chanceRate)], ["sample size", s.sampleSize.toLocaleString("en-US")], ["average after costs", (Math.abs(s.averageMoveAfterCosts) * 100).toFixed(2) + "%"],
      ["failed example entry", "$" + Math.round(ex.entry).toLocaleString("en-US")], ["failed example stop", "$" + Math.round(ex.stop).toLocaleString("en-US")]]) {
      const ok = body.includes(v) || (name.startsWith("failed example") && body.includes("$" + ex.entry.toLocaleString("en-US", { minimumFractionDigits: 2 })));
      if (!ok) err(id, `${name} ${v} from the study is not on the page`);
    }
    if (!/₹\d/.test(body)) err(id, "no rupee example");
    if (s.direction !== fm.direction) err(id, "direction does not match the study");
    const loss = ex.moveAfterCosts, trades = [...body.matchAll(/₹([\d,]+)/g)].map((m) => +m[1].replace(/,/g, ""));
    if (!trades.some((a) => trades.some((b) => a >= 5000 && Math.abs(a * -loss - b) <= Math.max(2, b * 0.01)))) err(id, "rupee loss does not match the failed example");
  }
  if (type === "lessons") {
    if (!/\[OWNER VIDEO/.test(body) && !fm.videoUrl) err(id, "no video or video placeholder");
    const q = json(`content/${loc}/quizzes/${fm.slug}.json`);
    if (q.questions.length !== 3) err(id, "quiz does not have 3 questions");
    for (const x of q.questions) if (x.options.length !== 3 || !x.options.some((o) => o.id === x.answer) || !x.explain) err(id, `quiz question ${x.id} is incomplete`);
  }
  if (fm.slug === "we-tested-15-patterns") for (const s of json("study/summary.json").results.filter((r) => r.timeframe === "4h")) {
    const sign = s.averageMoveAfterCosts > 0 ? "+" : "-", row = `| ${s.sampleSize.toLocaleString("en-US")} | ${pc(s.successRate)} | ${pc(s.failureRate)} | ${pc(s.unclearRate)} | ${pc(s.chanceRate)} | ${sign}${(Math.abs(s.averageMoveAfterCosts) * 100).toFixed(2)}% |`;
    if (!body.split("\n").some((l) => l.includes(`/patterns/${s.studyId.slice(0, -3)})`) && l.endsWith(row))) err(id, `table row for ${s.studyId} should end ${row}`);
  }
  // A shared layout is fine. Shared sentences are not: compare pages of the same type and language.
  p.sentences = new Set(body.split(/[\n.]+/).map((s) => s.trim().toLowerCase()).filter((s) => words(s) >= 8));
}

const list = [...pages.entries()];
for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
  const [a, b] = [list[i][1], list[j][1]];
  if (a.loc !== b.loc) continue;
  const same = [...a.sentences].filter((s) => b.sentences.has(s));
  if (same.length > 2) err(a.id, `shares ${same.length} sentences with ${b.id}`);
}
for (const [key, p] of pages) if (!inbound.get(key) && ![...pages.values()].some((q) => q.loc === p.loc && q.fm.related.includes(`${p.type}/${p.fm.slug}`)) && p.type !== "pages") err(p.id, "nothing links here");
for (const loc of LOCALES) {
  const text = readdirSync(join(root, loc, "quizzes")).map((f) => [f, readFileSync(join(root, loc, "quizzes", f), "utf8")]);
  if (text.length !== 11) err(`${loc}/quizzes`, `expected 11 files, found ${text.length}`);
  for (const [f, t] of text) for (const [re, why] of BANNED) if (re.test(t)) err(`${loc}/quizzes/${f}`, why);
  const q = json(`content/${loc}/quizzes/kaunsa-trader-hai-tu.json`);
  for (const r of q.results) if (!pages.has(`${loc}/${r.startHref.replace(/^\/(hinglish\/)?/, "")}`)) err(`${loc}/quiz`, `broken ${r.startHref}`);
  const keys = q.results.map((r) => r.key); for (const x of q.questions) if (x.options.map((o) => o.result).sort().join() !== [...keys].sort().join()) err(`${loc}/quiz`, `${x.id} does not offer every result`);
}

const placeholders = [...pages.values()].reduce((n, p) => n + (p.body.match(/\[OWNER/g) ?? []).length, 0);
for (const w of warnings) console.log("note   ", w);
for (const e of errors) console.log("ERROR  ", e);
console.log(`${pages.size} pages, ${[...pages.values()].reduce((n, p) => n + words(p.body), 0)} words, ${placeholders} owner placeholders, ${errors.length} errors`);
process.exit(errors.length ? 1 : 0);
