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
import { existsSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ADDRESSES, build, crawl, DIST, HEADERS, inParallel, start, stop } from "./crawl.mjs";
import { runFaults } from "./faults.mjs";
import { check } from "./rules.mjs";
import { SITE } from "./site.mjs";

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const args = process.argv.slice(2);
const has = (flag) => args.includes(`--${flag}`);
const option = (flag) => (has(flag) ? args[args.indexOf(`--${flag}`) + 1] : undefined);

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
  await build(WEB, has("as-is"));
  console.log(`Built in ${seconds(clock)} s`);
} else if (!existsSync(path.join(WEB, DIST, "BUILD_ID"))) stop("There is no check build yet. Run without --no-build first.");

clock = performance.now();
const { base, server } = await start(WEB, has("as-is"));
const site = await crawl(base, WEB, option("pro"));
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
console.log(`Typical page: ${result.typicalKb} KB of HTML before compression`);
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
