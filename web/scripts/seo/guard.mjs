/**
 * npm run seo:guard -- --baseline [branch]   remember how every page is now (default branch: frontend-v2)
 * npm run seo:guard -- <branch>              build that branch, merged with the baseline's branch, and list what each page lost
 *   --again          compare the saved result of that branch again, without building or reading anything
 *   --no-build       use the last guard build again        --no-browser   skip the look in Chrome
 *   --every-page     look at every page in Chrome, not one of each kind       --all   list every page, not four of each kind
 * The branch is checked out in a worktree of its own (.worktrees/seo-guard), never in the folder of another session.
 * Results are written to web/.seo-guard/, which Git ignores. Exits with 1 when something must be fixed.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync, gzipSync } from "node:zlib";
import { lookAt } from "./browser.mjs";
import { compare, snapshot, summary } from "./compare.mjs";
import { build, crawl, start, stop } from "./crawl.mjs";
import { check } from "./rules.mjs";
import { isListPage } from "./site.mjs";

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const OUT = path.join(WEB, ".seo-guard");
const BASELINE = path.join(OUT, "baseline.json.gz");
const args = process.argv.slice(2);
const has = (flag) => args.includes(`--${flag}`);
const branch = args.find((a) => !a.startsWith("--")) ?? (has("baseline") ? "frontend-v2" : stop("Which branch? npm run seo:guard -- <branch>"));

const run = (command, list, cwd) => spawnSync(command, list, { cwd, encoding: "utf8" });
function git(cwd, ...list) {
  const r = run("git", list, cwd);
  if (r.status !== 0) stop(`git ${list.join(" ")}: ${r.stderr || r.stdout}`);
  return r.stdout.trim();
}
const COPY = path.join(path.dirname(git(WEB, "rev-parse", "--show-toplevel")), "seo-guard");
const web = path.join(COPY, "web");

function prepare(base) {
  if (!existsSync(COPY)) git(WEB, "worktree", "add", "--detach", COPY, branch);
  const at = git(WEB, "rev-parse", branch);
  git(COPY, "reset", "--hard", "-q");
  git(COPY, "checkout", "-q", "--detach", at);
  if (base) {
    const merge = run("git", ["merge", "-q", "--no-edit", base], COPY);
    if (merge.status !== 0) {
      const files = git(COPY, "diff", "--name-only", "--diff-filter=U");
      git(COPY, "merge", "--abort");
      console.log(`Does not merge with the baseline (${base.slice(0, 7)}), so it is checked as it is. In conflict:\n${files}\n`);
    }
  }
  const lock = (folder) => readFileSync(path.join(folder, "package-lock.json"), "utf8");
  if (lock(web) !== lock(WEB)) stop("This branch has other packages than this folder. Install them here first, with the owner's yes.");
  // A copy on the same disk takes no space on a Mac (-c). A link would point outside the project, which the build refuses.
  if (!existsSync(path.join(web, "node_modules")) && run("cp", ["-cR", path.join(WEB, "node_modules"), web]).status !== 0) symlinkSync(path.join(WEB, "node_modules"), path.join(web, "node_modules"));
  return at;
}

/** One page of each kind in both languages, plus every page that is not made from content/. */
function kinds(pages) {
  const count = new Map();
  return pages.filter((p) => {
    if (p.includes("seo-check")) return false;
    const kind = p.replace(/^(\/hinglish)?(\/academy(?:\/(?:patterns|guides|glossary))?)\/[^/]+$/, "$1$2/*");
    if (kind === p || isListPage(p) || p.endsWith("/what-is-crypto-trading")) return true;
    count.set(kind, (count.get(kind) ?? 0) + 1);
    return [1, 9].includes(count.get(kind));
  });
}

/** The words of every lesson file by address, without its settings and link targets. */
function writtenText() {
  const at = { lessons: "/academy/", patterns: "/academy/patterns/", glossary: "/academy/glossary/", guides: "/academy/guides/", safety: "/academy/guides/", pages: "/" };
  return Object.fromEntries(["en", "hinglish"].flatMap((l) => Object.entries(at).flatMap(([type, folder]) => {
    const from = path.join(web, "content", l, type);
    return readdirSync(from).filter((f) => f.endsWith(".mdx")).map((f) => [`${l === "en" ? "" : "/hinglish"}${folder}${f.slice(0, -4)}`, readFileSync(path.join(from, f), "utf8").replace(/^(?!title|description|summary|promise)[a-zA-Z]+: .*$/gm, "").replace(/\]\([^)]*\)/g, "]")]);
  })));
}

mkdirSync(OUT, { recursive: true });
const before = has("baseline") ? null : existsSync(BASELINE) ? JSON.parse(gunzipSync(readFileSync(BASELINE))) : stop("There is no baseline yet: npm run seo:guard -- --baseline");
const name = branch.replace(/[^\w-]+/g, "-");

async function look() {
  const commit = has("no-build") ? git(WEB, "rev-parse", branch) : prepare(before?.commit);
  const clock = performance.now();
  const seconds = () => Math.round((performance.now() - clock) / 1000);
  if (!has("no-build")) {
    await build(web, false);
    console.log(`Built ${branch} ${commit.slice(0, 7)} in ${seconds()} s`);
  }
  const { base, server } = await start(web, false);
  const site = await crawl(base, web, process.env.SEO_PRO_FOLDER);
  const good = [...site.pages].filter(([, p]) => p.status === 200).map(([p]) => p).sort();
  const seen = has("no-browser") ? null : await lookAt(base, has("every-page") ? good.filter((p) => !p.includes("seo-check")) : kinds(good));
  server.kill();
  console.log(`Read ${good.length} pages${seen ? `, ${Object.keys(seen).length} of them in Chrome` : ""}, ${seconds()} s in all\nLocked signals: ${site.lockedNote}, ${good.filter((p) => /\/signals\/[0-9a-f]{8}-/.test(p)).length} real signal pages read`);
  return snapshot(site, check(site), seen, { branch, commit, at: new Date().toISOString() });
}

const now = has("again") ? JSON.parse(gunzipSync(readFileSync(path.join(OUT, `${name}.json.gz`)))) : await look();
const { commit } = now;
if (has("baseline")) {
  writeFileSync(BASELINE, gzipSync(JSON.stringify(now)));
  console.log(`Baseline saved: ${Object.keys(now.pages).length} pages of ${branch} ${commit.slice(0, 7)}, ${now.problems.length} problems known`);
} else {
  const found = compare(before, now, writtenText());
  const text = `# ${branch} ${commit.slice(0, 7)} compared with ${before.branch} ${before.commit.slice(0, 7)}\n\n`;
  writeFileSync(path.join(OUT, `${name}.md`), `${text}${summary(found, true)}\n`);
  writeFileSync(path.join(OUT, `${name}.json.gz`), gzipSync(JSON.stringify(now)));
  console.log(`\n${text}${summary(found, has("all"))}\n\nAll of it: ${path.join(OUT, `${name}.md`)}`);
  process.exitCode = found.some((f) => f.weight === 3) ? 1 : 0;
}
