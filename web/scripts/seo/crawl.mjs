/** Builds a copy of the site, starts it on a free port and reads every page. Used by check.mjs and guard.mjs. */
import { spawn } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readPage } from "./html.mjs";
import { normal } from "./rules.mjs";
import { EXTRA_PATHS, MADE_UP_PATHS, SITE } from "./site.mjs";

export const DIST = ".next-seo";
export const ADDRESSES = path.join(path.dirname(fileURLToPath(import.meta.url)), "addresses.json");
const json = (file) => JSON.parse(readFileSync(file, "utf8"));

export function stop(message) {
  console.error(message);
  process.exit(2);
}

if (process.env.VERCEL || process.env.VERCEL_ENV) stop("seo:check shows drafts as reviewed, so it never runs on Vercel.");
const database = process.env.SEO_DATABASE_URL;
if (database && !["localhost", "127.0.0.1", "[::1]"].includes(new URL(database).hostname)) stop("SEO_DATABASE_URL must be a database on this computer.");
if (database && /\/crypto_pattern(_dev|_new)?(\?|$)/.test(database)) stop("SEO_DATABASE_URL must be a separate test database.");

/** Real signals from the test database, on the pages too. Without this the pages show the built-in examples. */
const LIVE = process.env.NEXT_PUBLIC_API_MODE === "live";

const envFor = (asIs) => ({ ...process.env, NEXT_DIST: DIST, NEXT_PUBLIC_SITE_URL: SITE, SEO_CHECK_DRAFTS: asIs ? "0" : "1", NEXT_TELEMETRY_DISABLED: "1" });
const nextOf = (web) => path.join(web, "node_modules/next/dist/bin/next");

export async function build(web, asIs) {
  // Next.js adds the build folder to tsconfig.json. That must not end up in a commit.
  const tsconfig = path.join(web, "tsconfig.json");
  const before = readFileSync(tsconfig);
  let log = "";
  const code = await new Promise((done) => {
    const child = spawn(process.execPath, [nextOf(web), "build"], { cwd: web, env: envFor(asIs) });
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

export async function start(web, asIs) {
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const server = spawn(process.execPath, [nextOf(web), "start", "-p", String(port), "-H", "127.0.0.1"], {
    cwd: web,
    env: { ...envFor(asIs), SITE_URL: base, ...(database && { DATABASE_URL: database, AUTH_SECRET: "only-for-the-local-seo-check-000000000000", EMAIL_TRANSPORT: "console" }) },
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
export async function inParallel(list, work, size = 24) {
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
export const HEADERS = { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/140.0 Safari/537.36", accept: "text/html,*/*" };

function sizeOf(bytes) {
  if (bytes.length > 24 && bytes.readUInt32BE(0) === 0x89504e47) return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  return { width: 0, height: 0 };
}

export async function crawl(base, web, pro) {
  const manifest = json(path.join(web, DIST, "prerender-manifest.json"));
  const moved = json(path.join(web, DIST, "routes-manifest.json")).redirects.map((r) => r.source).filter((s) => !/[:(]/.test(s));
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
  Object.keys(manifest.routes).forEach(add);
  [...EXTRA_PATHS, ...moved, ...addresses].forEach(add);

  const locked = await lockedNumbers(base);
  if (LIVE && database) {
    // The build has no database, so the first board is empty. Wait until the server has made a new one with signals in it.
    const shown = (p) => fetch(base + p, { headers: HEADERS }).then((r) => r.text()).then((t) => /href="[^"]*\/signals\/[0-9a-f]{8}-/.test(t), () => false);
    for (let i = 0; i < 40 && !((await shown("/signals")) && (await shown("/hinglish/signals"))); i++) await new Promise((r) => setTimeout(r, 3000));
    for (const { signal } of locked.lockedNumbers) [`/signals/${signal}`, `/hinglish/signals/${signal}`].forEach(add);
  }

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
    built: new Set(Object.keys(manifest.routes)),
    robotsTxt: await (await fetch(`${base}/robots.txt`)).text(),
    sitemap: { status: text.status, entries, isStatic: "/sitemap.xml" in manifest.routes },
    ...proText(web, pro),
    ...locked,
  };
}

/** Sentences of the PRO lessons that are not part of the public preview. The text is only on the owner's computer. */
function proText(web, pro) {
  const folder = path.resolve(pro ?? path.join(web, "content-pro"));
  if (!existsSync(folder)) return { proSentences: [], proNote: "not compared: the PRO lesson text is not in this folder" };
  const preview = normal(readFileSync(path.join(web, "content/course.json"), "utf8"));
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
    signal: id, numbers: [p.entry, p.stop, ...p.targets].map((n) => (n.includes(".") ? n.replace(/\.?0+$/, "") : n)).filter((n) => n.replace(/^[0.]+|\.|0+$/g, "").length >= 4),
  }));
  return { lockedNumbers, lockedNote: `compared with ${lockedNumbers.reduce((n, l) => n + l.numbers.length, 0)} hidden numbers of ${lockedNumbers.length} locked signals`, signalsAnswer: body };
}
