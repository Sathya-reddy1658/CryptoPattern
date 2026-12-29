/**
 * Tells Bing and other search engines that use IndexNow which pages are new or changed. Google does not use it.
 *   npm run indexnow                  dry run: shows what would be sent, and sends nothing
 *   npm run indexnow -- --make-key    makes the key file in public/ (once). The key is public, not a secret
 *   npm run indexnow -- --send        really sends. Only after launch, with the site online
 * The address comes from NEXT_PUBLIC_SITE_URL. Without a real public address it refuses to run.
 * scripts/seo/indexnow-sent.json remembers what was sent, so that unchanged pages are never sent twice.
 */
import { randomBytes } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.resolve(HERE, "../../public");
const SENT = path.join(HERE, "indexnow-sent.json");
const ENDPOINT = "https://api.indexnow.org/indexnow";
const MOST = 10_000;

/** The site's origin, or an error in plain words. */
export function publicOrigin(value) {
  if (!value || !URL.canParse(value)) throw new Error("There is no public address yet. Set NEXT_PUBLIC_SITE_URL once the site is online.");
  const { protocol, hostname, origin } = new URL(value);
  const local = !hostname.includes(".") || /(^|\.)(localhost|local|internal|invalid|test|example)$/.test(hostname) || /^[\d.]+$/.test(hostname) || hostname.startsWith("[");
  if (protocol !== "https:" || local) throw new Error(`${origin} is not a public https address.`);
  return origin;
}

export const readSitemap = (xml) =>
  [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, e]) => ({ url: e.match(/<loc>(.*?)<\/loc>/)[1], lastmod: e.match(/<lastmod>(.*?)<\/lastmod>/)?.[1] ?? "" }));

/** New pages, and pages whose date changed since they were last sent. */
export const changed = (entries, sent) => entries.filter((e) => sent[e.url] !== e.lastmod);

async function main(args) {
  const keyFile = () => readdirSync(PUBLIC).find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
  if (args.includes("--make-key")) {
    if (keyFile()) return console.log(`There is already a key: public/${keyFile()}`);
    const key = randomBytes(16).toString("hex");
    writeFileSync(path.join(PUBLIC, `${key}.txt`), key);
    return console.log(`Made public/${key}.txt. Commit it, and put the site online with it.`);
  }
  const origin = publicOrigin(process.env.NEXT_PUBLIC_SITE_URL);
  const answer = await fetch(`${origin}/sitemap.xml`);
  if (!answer.ok) throw new Error(`${origin}/sitemap.xml answers ${answer.status}.`);
  const entries = readSitemap(await answer.text());
  if (entries.some((e) => new URL(e.url).origin !== origin)) throw new Error("The sitemap lists another address. Build the site with the same NEXT_PUBLIC_SITE_URL.");
  const sent = existsSync(SENT) ? JSON.parse(readFileSync(SENT, "utf8")) : {};
  const list = changed(entries, sent).slice(0, MOST);
  console.log(`${entries.length} pages in the sitemap, ${list.length} new or changed`);
  for (const e of list) console.log(`  ${e.url}  ${e.lastmod}`);
  if (!args.includes("--send")) return console.log("Dry run: nothing was sent. Add --send to send.");
  if (!list.length) return;
  if (!keyFile()) throw new Error("There is no key yet. Run with --make-key, then put the site online again.");
  const key = keyFile().slice(0, -4);
  const online = await fetch(`${origin}/${key}.txt`).then((r) => (r.ok ? r.text() : ""));
  if (online.trim() !== key) throw new Error(`${origin}/${key}.txt is not online yet, so nothing was sent.`);
  const result = await fetch(ENDPOINT, { method: "POST", headers: { "content-type": "application/json; charset=utf-8" }, body: JSON.stringify({ host: new URL(origin).host, key, keyLocation: `${origin}/${key}.txt`, urlList: list.map((e) => e.url) }) });
  if (result.status !== 200 && result.status !== 202) throw new Error(`IndexNow answers ${result.status}. Nothing was marked as sent.`);
  writeFileSync(SENT, `${JSON.stringify({ ...sent, ...Object.fromEntries(list.map((e) => [e.url, e.lastmod])) }, null, 1)}\n`);
  console.log(`Sent ${list.length} addresses. Commit scripts/seo/indexnow-sent.json.`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href)
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
