/**
 * npm run seo:check               builds the site with drafts shown as reviewed, reads every page, and lists what is wrong
 *   -- --no-build                 use the last check build again
 *   -- --as-is                    drafts stay drafts, as on the live site
 *   -- --faults                   also plant faults on purpose, and prove that each one is caught
 *   -- --external                 also try the links to other sites (warnings only)
 *   -- --pro <folder>             compare with the PRO lesson text (default: content-pro, if it is here)
 *   -- --save-addresses           add the addresses found to addresses.json. Nothing is ever removed.
 *   -- --save-result              write the result to lib/seo/last-check.json for the admin page
 *   -- --all                      print every problem, not three of each kind
 * Exits with 1 when something is wrong. Runs only on this computer or in CI: it never opens the live site.
 * With SEO_DATABASE_URL set to a local test database with example signals, it also looks for locked signal numbers.
 */
import { spawn } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runFaults } from "./faults.mjs";
import { readPage } from "./html.mjs";
import { check, normal } from "./rules.mjs";
import { EXTRA_PATHS, MADE_UP_PATHS, SITE } from "./site.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WEB = path.resolve(HERE, "../..");
const DIST = ".next-seo";
const ADDRESSES = path.join(HERE, "addresses.json");
const args = process.argv.slice(2);
const has = (flag) => args.includes(`--${flag}`);
const option = (flag) => (has(flag) ? args[args.indexOf(`--${flag}`) + 1] : undefined);
const json = (file) => JSON.parse(readFileSync(file, "utf8"));

if (process.env.VERCEL || process.env.VERCEL_ENV) stop("seo:check shows drafts as reviewed, so it never runs on Vercel.");
const database = process.env.SEO_DATABASE_URL;
if (database && !["localhost", "127.0.0.1", "[::1]"].includes(new URL(database).hostname)) stop("SEO_DATABASE_URL must be a database on this computer.");
if (database && /\/crypto_pattern(_dev|_new)?(\?|$)/.test(database)) stop("SEO_DATABASE_URL must be a separate test database.");

function stop(message) {
  console.error(message);
  process.exit(2);
}

const env = { ...process.env, NEXT_DIST: DIST, NEXT_PUBLIC_SITE_URL: SITE, SEO_CHECK_DRAFTS: has("as-is") ? "0" : "1", NEXT_TELEMETRY_DISABLED: "1" };
const next = path.join(WEB, "node_modules/next/dist/bin/next");

async function build() {
  // Next.js adds the build folder to tsconfig.json. That must not end up in a commit.
  const tsconfig = path.join(WEB, "tsconfig.json");
  const before = readFileSync(tsconfig);
  let log = "";
  const code = await new Promise((done) => {
    const child = spawn(process.execPath, [next, "build"], { cwd: WEB, env });
    child.stdout.on("data", (d) => (log += d));
    child.stderr.on("data", (d) => (log += d));
    child.on("close", done);
  });
  writeFileSync(tsconfig, before);
  if (code !== 0) stop(`The build failed:\n${log.slice(-4000)}`);
}

const freePort = () => new Promise((done) => {
  const s = createServer().listen(0, "127.0.0.1", () => {
    const { port } = s.address();
    s.close(() => done(port));
  });
});

async function start() {
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const server = spawn(process.execPath, [next, "start", "-p", String(port), "-H", "127.0.0.1"], {
    cwd: WEB,
    env: { ...env, SITE_URL: base, ...(database && { DATABASE_URL: database, AUTH_SECRET: "only-for-the-local-seo-check-000000000000", EMAIL_TRANSPORT: "console" }) },
    stdio: "ignore",
  });
  process.on("exit", () => server.kill());
  for (let i = 0; i < 100; i++) {
    if (await fetch(`${base}/robots.txt`).then((r) => r.ok, () => false)) return { base, server };
    await new Promise((r) => setTimeout(r, 100));
  }
  stop("The check server did not start.");
}

/** Runs `work` on a growing list, 24 at a time. */
async function inParallel(list, work, size = 24) {
  let at = 0;
  let busy = 0;
  await new Promise((done, failed) => {
    const more = () => {
      if (at >= list.length && busy === 0) return done();
      while (busy < size && at < list.length) {
        busy++;
        work(list[at++]).then(() => (busy--, more()), failed);
      }
    };
    more();
  });
}

// A normal browser name: Next.js sends some bots the tags in another way.
const HEADERS = { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/140.0 Safari/537.36", accept: "text/html,*/*" };

function sizeOf(bytes) {
  if (bytes.length > 24 && bytes.readUInt32BE(0) === 0x89504e47) return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  return { width: 0, height: 0 };
}

async function crawl(base) {
  const manifest = json(path.join(WEB, DIST, "prerender-manifest.json"));
  const moved = json(path.join(WEB, DIST, "routes-manifest.json")).redirects.map((r) => r.source).filter((s) => !/[:(]/.test(s));
  const addresses = json(ADDRESSES);
  const isPage = (p) => !/^\/(api|admin|_|og\/)|\.[a-z]+$/.test(p);
  const pages = new Map();
  const redirects = new Map();
  const images = new Map();
  const queue = [];
  const known = new Set();
  const add = (p) => {
    if (known.has(p) || !isPage(p)) return;
    known.add(p);
    queue.push(p);
  };
  // A page may answer 404 on purpose, like /contact until the owner's details are in. A link to it still counts as broken.
  const hidden = new Set(Object.keys(manifest.routes).filter((r) => manifest.routes[r].initialStatus === 404));
  Object.keys(manifest.routes).filter((r) => !hidden.has(r)).forEach(add);
  [...EXTRA_PATHS, ...moved, ...addresses].forEach(add);

  const text = await fetch(`${base}/sitemap.xml`, { headers: HEADERS });
  const xml = await text.text();
  const entries = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, e]) => ({
    url: e.match(/<loc>(.*?)<\/loc>/)?.[1],
    lastmod: e.match(/<lastmod>(.*?)<\/lastmod>/)?.[1],
    languages: Object.fromEntries([...e.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => [m[1], m[2]])),
  }));
  entries.forEach((e) => e.url?.startsWith(SITE) && add(e.url.slice(SITE.length) || "/"));

  await inParallel(queue, async (p) => {
    const r = await fetch(base + p, { headers: HEADERS, redirect: "manual" });
    const html = await r.text();
    if (r.status >= 300 && r.status < 400) {
      const to = new URL(r.headers.get("location"), base + p);
      redirects.set(p, { status: r.status, to: to.origin === base ? to.pathname + to.hash : to.href });
      if (to.origin === base) add(to.pathname);
      return;
    }
    const page = { status: r.status, robotsHeader: r.headers.get("x-robots-tag"), html, ...readPage(html) };
    pages.set(p, page);
    if (r.status !== 200) return;
    for (const href of page.links) {
      if (!URL.canParse(href, SITE + p)) continue;
      const url = new URL(href, SITE + p);
      if (url.origin === SITE) add(url.pathname);
    }
  });

  const madeUp = new Map();
  await inParallel([...MADE_UP_PATHS], async (p) => madeUp.set(p, (await fetch(base + p, { headers: HEADERS, redirect: "manual" })).status));

  const pictures = [...new Set([...pages.values()].flatMap((p) => [p.social["og:image"], p.social["twitter:image"]]).filter((u) => u?.startsWith(SITE)))];
  await inParallel(pictures, async (url) => {
    const r = await fetch(base + url.slice(SITE.length), { headers: HEADERS });
    const bytes = Buffer.from(await r.arrayBuffer());
    images.set(url, { status: r.status, type: r.headers.get("content-type") ?? "", policy: r.headers.get("cross-origin-resource-policy"), bytes: bytes.length, ...sizeOf(bytes) });
  });

  return {
    pages, redirects, images, addresses, madeUp,
    built: new Set(Object.keys(manifest.routes).filter((r) => !hidden.has(r))),
    robotsTxt: await (await fetch(`${base}/robots.txt`)).text(),
    sitemap: { status: text.status, entries, isStatic: "/sitemap.xml" in manifest.routes },
    ...proText(),
    ...(await lockedNumbers(base)),
  };
}

/** Sentences of the PRO lessons that are not part of the public preview. The text is only on the owner's computer. */
function proText() {
  const folder = path.resolve(option("pro") ?? path.join(WEB, "content-pro"));
  if (!existsSync(folder)) return { proSentences: [], proNote: "not compared: the PRO lesson text is not in this folder" };
  const preview = normal(readFileSync(path.join(WEB, "content/course.json"), "utf8"));
  const proSentences = ["en", "hinglish"].flatMap((l) =>
    readdirSync(path.join(folder, l)).filter((f) => f.endsWith(".mdx")).map((f) => {
      const body = readFileSync(path.join(folder, l, f), "utf8").replace(/^---\n[\s\S]*?\n---\n/, "").replace(/\{\/\*[\s\S]*?\*\/\}/g, " ").replace(/\]\([^)]*\)/g, "]");
      const sentences = body.split(/\n+|(?<=[.!?])\s+/).map((s) => normal(s).trim()).filter((s) => s.split(" ").length >= 8 && !preview.includes(s));
      return [`${l}/${f.slice(0, -4)}`, [...new Set(sentences)]];
    }));
  return { proSentences, proNote: `compared with ${proSentences.reduce((n, [, s]) => n + s.length, 0)} sentences of ${proSentences.length} PRO lessons` };
}

/** Hidden numbers of the open signals a guest sees as locked, read from the local test database. */
async function lockedNumbers(base) {
  if (!database) return { lockedNumbers: [], lockedNote: "not compared: SEO_DATABASE_URL is not set" };
  const { default: pg } = await import("pg");
  const db = new pg.Client({ connectionString: database });
  await db.connect();
  const { rows } = await db.query("select s.id, l.payload from signals s join signal_log l on l.signal_id = s.id and l.kind = 'created' where s.status in ('waiting', 'active', 'tp1', 'tp2')");
  await db.end();
  const answer = await fetch(`${base}/api/signals`, { headers: HEADERS });
  const body = await answer.text();
  if (!answer.ok) stop(`/api/signals answers ${answer.status}, so locked signals cannot be checked.`);
  const list = JSON.parse(body);
  const lockedIds = new Set((list.signals ?? list.items ?? []).filter((s) => s.locked).map((s) => s.id));
  // Short numbers such as 1.5 are on many pages by chance.
  const lockedNumbers = rows.filter((r) => lockedIds.has(r.id)).map(({ id, payload: p }) => ({
    signal: id, numbers: [p.entry, p.stop, ...p.targets].map((n) => (n.includes(".") ? n.replace(/\.?0+$/, "") : n)).filter((n) => n.replace(/[.0]/g, "").length >= 4),
  }));
  return { lockedNumbers, lockedNote: `compared with ${lockedNumbers.reduce((n, l) => n + l.numbers.length, 0)} hidden numbers of ${lockedNumbers.length} locked signals`, signalsAnswer: body };
}

async function external(site) {
  const where = new Map();
  for (const [p, page] of site.pages) for (const href of page.links) if (/^https?:/.test(href) && !href.startsWith(SITE)) where.set(href.split("#")[0], p);
  const warnings = [];
  await inParallel([...where], async ([url, p]) => {
    const status = await fetch(url, { headers: { "user-agent": HEADERS["user-agent"] }, signal: AbortSignal.timeout(15_000) }).then((r) => (r.body?.cancel(), r.status), (e) => e.name);
    if (status !== 200) warnings.push({ rule: "external-link", path: p, detail: `${url} answers ${status}` });
  }, 8);
  return { warnings, tried: where.size };
}

function report(title, list, all) {
  const groups = Map.groupBy(list, (x) => x.rule);
  console.log(`\n${title}: ${list.length}`);
  for (const [rule, found] of [...groups].sort((a, b) => b[1].length - a[1].length)) {
    console.log(`  ${rule}  ${found.length}`);
    for (const x of all ? found : found.slice(0, 3)) console.log(`      ${x.path}  ${x.detail}`);
  }
}

const seconds = (from) => ((performance.now() - from) / 1000).toFixed(1);
let clock = performance.now();
if (!has("no-build")) {
  await build();
  console.log(`Built in ${seconds(clock)} s`);
} else if (!existsSync(path.join(WEB, DIST, "BUILD_ID"))) stop("There is no check build yet. Run without --no-build first.");

clock = performance.now();
const { base, server } = await start();
const site = await crawl(base);
const result = check(site);
if (has("external")) {
  const { warnings, tried } = await external(site);
  console.log(`Tried ${tried} links to other sites`);
  result.warnings.push(...warnings);
}
server.kill();
const pagesRead = [...site.pages.values()].filter((p) => p.status === 200).length;
console.log(`Read ${pagesRead} pages, ${site.redirects.size} redirects and ${site.images.size} share images in ${seconds(clock)} s`);
console.log(`${result.indexable.length} pages may be indexed${has("as-is") ? "" : " once every draft is reviewed"}`);
console.log(`PRO text: ${site.proNote}\nLocked signals: ${site.lockedNote}`);
report("Warnings", result.warnings, has("all"));
report("Problems", result.problems, has("all"));

if (has("save-addresses")) {
  const found = [...site.pages].filter(([p, page]) => page.status === 200 && !p.includes("seo-check")).map(([p]) => p);
  writeFileSync(ADDRESSES, `${JSON.stringify([...new Set([...site.addresses, ...found, ...site.redirects.keys()])].sort(), null, 1)}\n`);
  console.log(`\nSaved the addresses`);
}
if (has("save-result")) {
  const count = (list) => Object.fromEntries([...Map.groupBy(list, (x) => x.rule)].map(([rule, l]) => [rule, l.length]).sort());
  writeFileSync(path.join(WEB, "lib/seo/last-check.json"), `${JSON.stringify({ at: new Date().toISOString(), pages: pagesRead, draftsAsReviewed: !has("as-is"), problems: count(result.problems), warnings: count(result.warnings), byPage: Object.fromEntries([...Map.groupBy(result.problems, (x) => x.path)].map(([p, l]) => [p, l.map((x) => `${x.rule}: ${x.detail}`)])) }, null, 1)}\n`);
}
let faultsMissed = 0;
if (has("faults")) faultsMissed = runFaults(site, check);
process.exitCode = result.problems.length || faultsMissed ? 1 : 0;
