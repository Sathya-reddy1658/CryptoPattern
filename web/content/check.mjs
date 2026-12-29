// Checks every page, script and copy file against the content rules. Usage: node content/check.mjs [type or text in the path]
// Exits with an error if anything breaks a rule. With a filter, only matching problems are shown.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL(".", import.meta.url)), app = join(root, ".."), filter = process.argv[2] ?? "";
const LOCALES = ["en", "hinglish"], TYPES = ["lessons", "patterns", "guides", "glossary", "safety", "pages"];
/** Full PRO lessons. They live only on the local branch content-pro, so this folder is missing everywhere else. */
const PRO = join(app, "content-pro"), hasPro = existsSync(PRO);
const EXPECTED = { lessons: hasPro ? 40 : 32, patterns: 45, guides: 16, glossary: 65, safety: 3, pages: 5 };
const SECTION = { lessons: "academy", patterns: "academy/patterns", glossary: "academy/glossary", guides: "academy/guides", safety: "academy/guides", pages: "" };
const MIN_WORDS = { lessons: 350, patterns: 260, guides: 300, glossary: 110, safety: 300, pages: 200 };
/** Pages that exist on the site but have no file here. */
const OTHER = ["", "signals", "results", "academy", "academy/patterns", "academy/glossary", "academy/guides", "pro", "tools", "paper-trading", "sign-in", "account", "privacy", "terms"];
const SHARED = ["/api/account/delete"]; // one address for both languages, built by the backend
const COURSE = new Map(JSON.parse(readFileSync(new URL("./course.json", import.meta.url), "utf8")).levels.flatMap((l) => l.lessons.map((x) => [x.slug, { ...x, level: l.level }])));
const errors = [], notes = [];
const err = (f, m) => errors.push(`${f}: ${m}`);
const json = (p) => JSON.parse(readFileSync(join(app, p), "utf8"));
const pc = (v) => `${(v * 100).toFixed(1)}%`, words = (t) => t.split(/\s+/).filter(Boolean).length;

const pages = new Map(), byUrl = new Map();
for (const loc of LOCALES) for (const type of TYPES) {
  const mdx = (dir, pro) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".mdx")).map((f) => ({ f, dir, pro })) : []);
  const files = [...mdx(join(root, loc, type), false), ...(type === "lessons" && hasPro ? mdx(join(PRO, loc), true) : [])];
  if (files.length !== EXPECTED[type]) err(`${loc}/${type}`, `expected ${EXPECTED[type]} pages, found ${files.length}`);
  for (const { f, dir, pro } of files) {
    const id = `${pro ? "content-pro/" : ""}${loc}/${pro ? "" : `${type}/`}${f}`, m = readFileSync(join(dir, f), "utf8").match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    if (!m) { err(id, "no frontmatter"); continue; }
    const fm = {};
    for (const line of m[1].split("\n")) { const i = line.indexOf(": "); try { fm[line.slice(0, i)] = JSON.parse(line.slice(i + 2)); } catch { err(id, `cannot read: ${line}`); } }
    const key = `${loc}/${type}/${fm.slug}`, url = `/${[loc === "en" ? "" : loc, SECTION[type], fm.slug].filter(Boolean).join("/")}`;
    pages.set(key, { id, key, loc, type, fm, body: m[2], url });
    if (type === "lessons" && (fm.access === "pro") !== pro) err(id, pro ? "only PRO lessons belong in content-pro" : "PRO lesson text must never be in content/: it belongs on the local branch content-pro");
    if (byUrl.has(url)) err(id, `same address as ${byUrl.get(url)}`);
    byUrl.set(url, key);
    if (`${fm.slug}.mdx` !== f || fm.locale !== loc || fm.type !== type) err(id, "slug, locale or type does not match the file path");
  }
}

// Words and claims the hard rules forbid, in both languages.
const BANNED = [
  [/currenc(y|ies)/i, "restricted word"], [/securities/i, "restricted word"], [/custodian/i, "restricted word"], [/depositor(y|ies)\b/i, "restricted word"],
  [/\b(nifty|sensex|f&o|share market|stock market|intraday)\b/i, "Indian shares or F&O"], [/87\.7/, "SEBI F&O loss figure"],
  [/\b(sure[- ]?shot|risk[- ]free|double your money|financial freedom|get rich|win more|100% (accurate|profit)|easy money|never lose)\b/i, "profit promise"],
  [/[\u0900-\u097F]/, "Devanagari script"], [/—/, "em dash"], [/(ref|referral|affiliate)=/i, "referral link"], [/tradinggain/i, "names the reference site"],
  [/\b(sebi|rbi)[- ](registered|approved|compliant)\b/i, "false approval claim"], [/\bquiz/i, "quizzes were removed"],
];
const banned = (id, text) => { for (const [re, why] of BANNED) { const hit = text.match(re); if (hit) err(id, `${why}: "${hit[0]}"`); } };
const seen = { title: new Map(), description: new Map() }, inbound = new Map();

for (const [key, p] of pages) {
  const { id, loc, type, fm, body } = p;
  for (const k of ["title", "description", "slug", "locale", "type", "level", "order", "updated", "status", "related"]) if (fm[k] === undefined) err(id, `missing ${k}`);
  if (fm.title.length > 60) err(id, `title is ${fm.title.length} characters, limit 60`);
  if (fm.description.length < 100 || fm.description.length > 165) err(id, `description is ${fm.description.length} characters, want 100 to 165`);
  for (const k of ["title", "description"]) { if (seen[k].has(fm[k])) err(id, `same ${k} as ${seen[k].get(fm[k])}`); seen[k].set(fm[k], id); }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fm.updated)) err(id, "bad date");
  if (!["draft", "reviewed"].includes(fm.status)) err(id, "bad status");
  if (fm.status === "reviewed" && /\[OWNER/.test(body)) err(id, "marked reviewed but still has an [OWNER ...] placeholder");
  if (fm.status === "reviewed" && !(fm.reviewedBy?.trim() && /^\d{4}-\d{2}-\d{2}$/.test(fm.reviewedOn ?? ""))) err(id, 'marked reviewed without reviewedBy: "name" and reviewedOn: "YYYY-MM-DD"');
  banned(id, `${fm.title}\n${fm.description}\n${body}\n${fm.chart ?? ""}\n${JSON.stringify(fm.animations ?? "")}`);
  if (/guarantee/i.test(body.replace(/"[^"]*guaranteed[^"]*"/gi, "")) && !/not a guarantee|guarantee nahi|cannot|nahi|no guarantee|not a promise|does not guarantee/i.test(body)) err(id, "guarantee wording");
  if (/^# /m.test(body)) err(id, "has an H1 in the body; the page title is the H1");
  if (!pages.has(`${loc === "en" ? "hinglish" : "en"}/${type}/${fm.slug}`)) err(id, "no page in the other language");
  if (words(body) < MIN_WORDS[type]) err(id, `only ${words(body)} words, want ${MIN_WORDS[type]}`);
  const prefix = loc === "en" ? "" : "/hinglish", targets = new Set();
  for (const [, l] of body.matchAll(/\]\((\/[^)#\s]*)(?:#[^)\s]*)?\)/g)) {
    if (SHARED.includes(l)) continue;
    if (loc === "en" ? /^\/hinglish(\/|$)/.test(l) : !/^\/hinglish(\/|$)/.test(l)) { err(id, `link leaves its language: ${l}`); continue; }
    targets.add(l);
    if (byUrl.has(l)) { if (byUrl.get(l) !== key) inbound.set(byUrl.get(l), (inbound.get(byUrl.get(l)) ?? 0) + 1); }
    else if (COURSE.get(l.slice(prefix.length + 9))?.access === "pro" && !hasPro) continue;
    else if (!OTHER.includes(l.slice(prefix.length + 1))) err(id, `broken link ${l}`);
  }
  for (const r of fm.related) { const t = pages.get(`${loc}/${r}`); if (!t) err(id, `broken related ${r}`); else targets.add(t.url); if (r === `${type}/${fm.slug}`) err(id, "related to itself"); if (r.startsWith("pages/")) err(id, "related may not use pages/"); }
  if (type !== "pages" && targets.size < 3) err(id, "fewer than 3 internal links");
  const prose = body.split("\n").filter((l) => !l.startsWith("|")).join("\n");
  if (loc === "hinglish" && (prose.match(/\b(hai|hain|nahi|ka|ki|ke|ko|mein|se|kya|par|aur|to)\b/gi) ?? []).length / words(prose) < 0.1) err(id, "does not read as Hinglish");

  if (type === "patterns") {
    if (!existsSync(join(root, "shapes", `${fm.slug}.json`))) err(id, "no 3D shape");
    const s = json(`study/results/${fm.studyId}.json`), ex = json(`study/examples/${fm.slug}.json`).failed;
    const price = (v) => ["$" + Math.round(v).toLocaleString("en-US"), "$" + v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })];
    for (const [name, any] of [...(s.sampleSize > 10 ? [["success rate", [pc(s.successRate)]]] : []), ["failure rate", [pc(s.failureRate)]], ["chance score", [pc(s.chanceRate)]], ["sample size", [s.sampleSize.toLocaleString("en-US")]],
      ["average after costs", [(Math.abs(s.averageMoveAfterCosts) * 100).toFixed(2) + "%"]], ["failed example entry", price(ex.entry)], ["failed example stop", price(ex.stop)]])
      if (!any.some((v) => body.includes(v))) err(id, `${name} ${any[0]} from the study is not on the page`);
    if (s.verdict === "too-few" && !/too few|bahut kam|kam case|itne kam/i.test(body)) err(id, "must say there are too few cases");
    if (s.direction !== fm.direction) err(id, "direction does not match the study");
    const loss = -ex.moveAfterCosts, rs = [...body.matchAll(/₹([\d,]+)/g)].map((m) => +m[1].replace(/,/g, ""));
    if (!rs.some((a) => rs.some((b) => a >= 5000 && Math.abs(a * loss - b) <= Math.max(2, b * 0.01)))) err(id, "rupee loss does not match the failed example");
    if ((body.match(/^### .*\?$/gm) ?? []).length < 2) err(id, "needs at least 2 questions as ### headings ending in ?");
    if (!/stop/i.test(body) || !/target/i.test(body) || !/entry/i.test(body)) err(id, "needs an entry, stop and target idea");
  }
  if (type === "lessons") {
    if (/\[OWNER VIDEO/.test(body)) err(id, "put the video note in videoBrief, not in the text");
    if (!fm.videoBrief && !fm.videoUrl) err(id, "no videoBrief");
    if (fm.summary?.length !== 3) err(id, "summary needs exactly 3 lines");
    const c = COURSE.get(fm.slug);
    if (!c) err(id, "not in content/course.json");
    else for (const [k, v] of [["title", c.title[loc]], ["promise", c.promise[loc]], ["order", c.order], ["module", c.level], ["access", c.access]]) if (fm[k] !== v) err(id, `${k} differs from content/course.json`);
    if (!new RegExp(`^## ${loc === "en" ? "Do this now" : "Abhi karo"}$`, "m").test(body)) err(id, "no task at the end");
    if (c?.order < 40) { const next = [...COURSE.values()].find((x) => x.order === c.order + 1); if (!body.trim().split("\n").at(-1).includes(`/academy/${next.slug})`)) err(id, `last line should lead to ${next.slug}`); }
    if (/\bepisode/i.test(body)) err(id, "say lesson, not episode");
    if (c?.opening && !body.trim().startsWith(c.opening[loc])) err(id, "should start with the opening in content/course.json");
    const heads = [...body.matchAll(/^#{2,3} (.+)$/gm)].map((m) => m[1]);
    if (!(fm.animations?.length >= 3)) err(id, "needs at least 3 animations");
    for (const a of fm.animations ?? []) if (!heads.includes(a.after)) err(id, `animation points to a missing heading: ${a.after}`);
    if (!existsSync(join(...(c?.access === "pro" ? [PRO, "scripts", loc] : [root, loc, "scripts"]), `${fm.slug}.md`))) err(id, "no video script");
  }
  if (type === "glossary" && !(fm.chart && fm.group)) err(id, "needs a chart idea and a group");
  if (fm.slug === "we-tested-45-patterns") for (const s of json("study/summary.json").results.filter((r) => r.timeframe === "4h" && r.kind !== "setup")) {
    const sign = s.averageMoveAfterCosts > 0 ? "+" : "-", row = `| ${s.sampleSize.toLocaleString("en-US")} | ${pc(s.successRate)} | ${pc(s.failureRate)} | ${pc(s.chanceRate)} | ${sign}${(Math.abs(s.averageMoveAfterCosts) * 100).toFixed(2)}% |`;
    if (!body.split("\n").some((l) => l.includes(`/patterns/${s.studyId.slice(0, -3)})`) && l.endsWith(row))) err(id, `table row for ${s.studyId} should end ${row}`);
  }
  // A shared layout is fine. Shared sentences or near copies are not.
  p.sentences = new Set(body.split(/[\n.]+/).map((s) => s.trim().toLowerCase()).filter((s) => words(s) >= 8));
  const w = body.toLowerCase().replace(/\]\([^)]*\)/g, "").replace(/[^a-z\s]/g, " ").split(/\s+/).filter(Boolean);
  p.runs = new Set(w.slice(3).map((_, i) => w.slice(i, i + 4).join(" ")));
}

// Openings: every page starts with its own hook, and no trick is used again and again.
const DULL = /^(in this (lesson|guide|article|page)|this (lesson|guide|page) (will|covers|explains)|is lesson mein|is guide mein|let'?s (learn|look at|dive)|welcome|have you ever|imagine|aaj hum|[^.]{3,40} (is|refers to) an? [^.]{0,40}(pattern|term|candle|indicator|tool)\b)/i;
const openings = new Map();
for (const p of pages.values()) {
  const first = p.body.split("\n").map((l) => l.trim()).find((l) => l && !l.startsWith("[OWNER") && !l.startsWith("#")) ?? "", plain = first.replace(/\*\*|\[([^\]]*)\]\([^)]*\)/g, "$1").toLowerCase();
  if (DULL.test(plain)) err(p.id, `dull opening: "${plain.slice(0, 60)}"`);
  const k = `${p.loc}/${p.type}/${plain.replace(/[^a-z0-9₹$ ]/g, "").split(" ").slice(0, 2).join(" ")}`;
  openings.set(k, [...(openings.get(k) ?? []), p.id]);
}
for (const [k, ids] of openings) if (ids.length > 3) err(ids[0], `${ids.length} pages open with "${k.split("/")[2]}": ${ids.slice(1, 4).join(", ")}`);

const list = [...pages.values()]; let closest = { v: 0 };
for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
  const [a, b] = [list[i], list[j]];
  if (a.loc !== b.loc) continue;
  let same = 0; for (const s of a.sentences) if (b.sentences.has(s)) same++;
  if (same > 2) err(a.id, `shares ${same} sentences with ${b.id}`);
  let run = 0; for (const s of a.runs) if (b.runs.has(s)) run++;
  const v = run / Math.min(a.runs.size, b.runs.size);
  if (v > closest.v) closest = { v, a: a.id, b: b.id };
  if (v > 0.2) err(a.id, `${pc(v)} of its four-word runs also appear in ${b.id}`);
}
for (const p of list) if (!inbound.get(p.key) && !list.some((q) => q.loc === p.loc && q.fm.related.includes(`${p.type}/${p.fm.slug}`)) && p.type !== "pages") err(p.id, "nothing links here");

// Copy files and video scripts.
const keys = (o, p = "") => o && typeof o === "object" ? Object.entries(o).flatMap(([k, v]) => keys(v, `${p}.${k}`)) : [p];
const names = (l, d) => existsSync(join(root, l, d)) ? readdirSync(join(root, l, d)).sort() : [];
for (const f of new Set(LOCALES.flatMap((l) => names(l, "copy")))) {
  const [a, b] = LOCALES.map((l) => existsSync(join(root, l, "copy", f)) ? json(`content/${l}/copy/${f}`) : null);
  if (!a || !b) { err(`copy/${f}`, "missing in one language"); continue; }
  const [ka, kb] = [keys(a), keys(b)], diff = [...ka.filter((k) => !kb.includes(k)), ...kb.filter((k) => !ka.includes(k))];
  if (diff.length) err(`copy/${f}`, `keys differ: ${diff.slice(0, 4).join(", ")}`);
  LOCALES.forEach((l) => banned(`${l}/copy/${f}`, readFileSync(join(root, l, "copy", f), "utf8")));
  for (const [l, o] of [["en", a], ["hinglish", b]]) for (const [, h] of JSON.stringify(o).matchAll(/"href":"([^"#]*)/g))
    if (h.startsWith("/") && !byUrl.has(h) && !OTHER.includes(h.replace(l === "en" ? /^\// : /^\/hinglish\/?/, ""))) err(`${l}/copy/${f}`, `broken link ${h}`);
}
for (const l of LOCALES) for (const dir of [join(root, l, "scripts"), join(PRO, "scripts", l)]) for (const f of existsSync(dir) ? readdirSync(dir).sort() : []) {
  const t = readFileSync(join(dir, f), "utf8");
  banned(`${l}/scripts/${f}`, t);
  if (words(t) < 130) err(`${l}/scripts/${f}`, `only ${words(t)} words`);
  if (!pages.has(`${l}/lessons/${f.replace(".md", "")}`)) err(`${l}/scripts/${f}`, "no lesson with this name");
}

if (!hasPro) notes.push("the 8 PRO lessons are not on this branch, so they are not checked here");
const shown = errors.filter((e) => e.includes(filter)), placeholders = list.reduce((n, p) => n + (p.body.match(/\[OWNER/g) ?? []).length, 0);
for (const n of notes) console.log("note   ", n);
for (const e of shown) console.log("ERROR  ", e);
console.log(`${pages.size} pages, ${list.reduce((n, p) => n + words(p.body), 0)} words, ${placeholders} owner placeholders, ${shown.length} errors${filter ? ` matching "${filter}"` : ""}`);
console.log(`Closest two pages: ${pc(closest.v)} shared wording, ${closest.a} and ${closest.b}`);
process.exit(shown.length ? 1 : 0);
