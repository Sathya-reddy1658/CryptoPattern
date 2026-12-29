/**
 * npm run security:check     looks for keys and PRO lesson text in tracked files and in commits that are not on GitHub yet,
 *                            and asks npm about known problems in our packages
 * npm run security:hook      makes git run the same check before every push, in every worktree of this repo
 *
 * As the git hook "pre-push" it also refuses to push PRO lessons, with `git push --all` too.
 * It never prints a key it finds, only the file, the line and the kind. Uses nothing but Node.js, so the hook can be one copied file.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SELF = fileURLToPath(import.meta.url);
const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 2 ** 30, stdio: ["ignore", "pipe", "pipe"] });
const gitOr = (other, ...args) => {
  try {
    return git(...args);
  } catch {
    return other;
  }
};
// Git tells a hook which repo it is in through these, and they would confuse the commands below in a worktree.
const ROOT = git("rev-parse", "--show-toplevel").trim();
process.chdir(ROOT);

const PRO_BRANCH = "content-pro";
const PRO_FOLDER = "web/content-pro/";

const KEYS = {
  "Anthropic key": /sk-ant-[\w-]{20,}/,
  "OpenAI or Stripe key": /\b(?:sk|rk)[-_](?:live|proj|test)[-_]\w{16,}/,
  "Resend key": /\bre_[A-Za-z0-9]{6,}_[A-Za-z0-9]{16,}/,
  "Google secret": /GOCSPX-[\w-]{20,}/,
  "Google key": /\bAIza[\w-]{35}/,
  "Amazon key": /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/,
  "GitHub token": /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{40,})/,
  "Vercel token": /\bvc[pkraib]_[A-Za-z0-9]{20,}/,
  "Neon password or key": /\bnpg_[A-Za-z0-9]{10,}|\bnapi_[a-z0-9]{40,}/,
  "Slack token": /\bxox[abeoprs]-[\w-]{10,}/,
  "npm token": /\bnpm_[A-Za-z0-9]{36}/,
  "private key": /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----/,
  "secret written into a settings line": /^(?:export )?(?:AUTH_SECRET|CRON_SECRET|EMAIL_API_KEY|ANTHROPIC_API_KEY|GOOGLE_CLIENT_SECRET)=["']?[^\s"'<$]{20,}/,
};
const DATABASE = /postgres(?:ql)?:\/\/[^\s:/@"'`]+:([^\s@"'`]+)@([\w.-]+)/g;
/** Made-up addresses for tests and examples. */
const PRETEND_HOST = /^(?:localhost|127\.0\.0\.1|db|host|.*\.(?:example|test|invalid|local))$/;
/** A live key made of simple words in a test is still refused: change the test. */
function kindsIn(line) {
  const kinds = Object.entries(KEYS).filter(([, shape]) => shape.test(line)).map(([kind]) => kind);
  for (const [, password, host] of line.matchAll(DATABASE)) if (!PRETEND_HOST.test(host) && !/^[$<{*]|^\.+$/.test(password) && password.length >= 6) kinds.push("database password");
  for (const [name, value] of ownSecrets()) if (line.includes(value)) kinds.push(`the ${name} of this computer`);
  return kinds;
}

let own;
/** The real values from this worktree's settings file, to compare with. They stay in memory. */
function ownSecrets() {
  if (own) return own;
  const file = path.join(ROOT, "web/.env.local");
  const lines = existsSync(file) ? readFileSync(file, "utf8").split("\n") : [];
  return (own = lines
    .map((l) => /^\s*(?:export )?(\w+)\s*=\s*["']?([^"'\n]*?)["']?\s*$/.exec(l))
    .filter((m) => m && /KEY|SECRET|TOKEN|PASSWORD/.test(m[1]) && m[2].length >= 16)
    .map((m) => [m[1], m[2]]));
}

const plain = (text) => text.toLowerCase().replace(/\s+/g, " ").replace(/[“”]/g, '"').replace(/[‘’]/g, "'");
/** Sentences of the full PRO lessons that are in no public place on purpose. Empty when the lessons are not on this computer. */
function proSentences() {
  const files = gitOr("", "ls-tree", "-r", "--name-only", PRO_BRANCH, "--", PRO_FOLDER).split("\n").filter((f) => f.endsWith(".mdx"));
  const open = plain(gitOr("", "show", "HEAD:web/content/course.json").replaceAll('\\"', '"'));
  const found = new Set();
  for (const file of files) {
    const body = git("show", `${PRO_BRANCH}:${file}`).replace(/^---\n[\s\S]*?\n---\n/, "");
    for (const line of body.split("\n"))
      for (const sentence of plain(line).split(/(?<=[.?!])\s/)) if (sentence.length >= 60 && !/^import |^</.test(sentence) && !open.includes(sentence)) found.add(sentence);
  }
  return { files: files.length, found: [...found] };
}

const problems = [];
const problem = (text) => problems.push(text);

/** Looks at pieces of text: { where, lines: [[number, text]] }. */
function look(pieces, pro) {
  const starts = new Map();
  // Finding the first 24 letters first keeps this fast: thousands of sentences against millions of letters.
  for (const s of pro.found) starts.set(s.slice(0, 24), [...(starts.get(s.slice(0, 24)) ?? []), s]);
  for (const { where, lines } of pieces) {
    for (const [n, line] of lines) for (const kind of kindsIn(line)) problem(`${where}:${n}: ${kind}`);
    if (starts.size === 0) continue;
    const text = plain(lines.map(([, l]) => l).join("\n").replaceAll('\\"', '"'));
    let hits = 0;
    for (let i = 0; i + 24 <= text.length; i++) if ((i === 0 || /[^a-z]/.test(text[i - 1])) && starts.get(text.slice(i, i + 24))?.some((s) => text.startsWith(s, i))) hits++;
    if (hits > 0) problem(`${where}: ${hits} ${hits === 1 ? "sentence" : "sentences"} of the full PRO lessons`);
  }
}

const isSettingsFile = (f) => /(^|\/)\.env(\.|$)/.test(f) && !f.endsWith(".env.example");
const numbered = (text) => text.split("\n").map((l, i) => [i + 1, l]);

function trackedFiles() {
  const files = git("ls-files", "-z").split("\0").filter(Boolean);
  for (const f of files) {
    if (isSettingsFile(f)) problem(`${f}: a settings file with secrets must never be in git`);
    if (f.startsWith(PRO_FOLDER)) problem(`${f}: PRO lessons belong only on the local branch ${PRO_BRANCH}`);
  }
  return files
    .filter((f) => existsSync(f))
    .map((f) => ({ f, data: readFileSync(f) }))
    .filter(({ data }) => !data.subarray(0, 8000).includes(0))
    .map(({ f, data }) => ({ where: f, lines: numbered(data.toString("utf8")) }));
}

/** Every line added by commits that GitHub does not have. A key that was added and removed again is still in the history. */
function newCommits(tips) {
  const range = [...tips, "--not", "--remotes"];
  for (const line of git("log", "--format=%h", "--name-only", ...range, "--", PRO_FOLDER).split("\n").filter((l) => l.startsWith(PRO_FOLDER)).slice(0, 1))
    problem(`These commits hold PRO lessons (${line}). They can never be pushed.`);
  const names = new Set(git("log", "--format=", "--name-only", "--diff-filter=d", ...range).split("\n"));
  for (const f of names) if (isSettingsFile(f)) problem(`These commits hold ${f}: a settings file with secrets must never be in git`);
  const pieces = new Map();
  let commit = "", file = "", n = 0;
  for (const line of git("log", "-p", "--diff-merges=first-parent", "--no-color", "--no-ext-diff", "--unified=0", "--format=commit %h", ...range).split("\n")) {
    if (/^commit [0-9a-f]+$/.test(line)) commit = line.slice(7);
    else if (line.startsWith("+++ ")) file = line.startsWith("+++ b/") ? line.slice(6) : "";
    else if (line.startsWith("@@ ")) n = Number(/\+(\d+)/.exec(line)[1]);
    else if (line.startsWith("+") && file) {
      const where = `commit ${commit}, ${file}`;
      if (!pieces.has(where)) pieces.set(where, []);
      pieces.get(where).push([n++, line.slice(1)]);
    }
  }
  return [...pieces].map(([where, lines]) => ({ where, lines }));
}

function packages() {
  const { stdout } = spawnSync("npm", ["audit", "--json", "--package-lock-only"], { cwd: path.join(ROOT, "web"), encoding: "utf8", maxBuffer: 2 ** 28 });
  let counts;
  try {
    counts = JSON.parse(stdout).metadata.vulnerabilities;
  } catch {
    return problem("npm could not be asked about our packages. Is the internet on? Try again.");
  }
  if (counts.high + counts.critical > 0) problem(`npm knows ${counts.high + counts.critical} serious problems in our packages. See: npm audit`);
  console.log(`Packages: ${counts.total} known problems, ${counts.high + counts.critical} of them serious`);
}

function finish(done, refused) {
  if (problems.length === 0) return console.log(done);
  console.error(`\n${refused}\n${problems.map((p) => `  - ${p}`).join("\n")}\n`);
  process.exit(1);
}

function installHook() {
  const folder = path.resolve(git("rev-parse", "--git-path", "hooks").trim());
  const hook = path.join(folder, "pre-push");
  if (existsSync(hook) && !readFileSync(hook, "utf8").includes("security-check.mjs")) {
    console.error(`There is already another hook at ${hook}. Nothing was changed.`);
    process.exit(1);
  }
  // A copy, because older branches do not have this file.
  copyFileSync(SELF, path.join(folder, "security-check.mjs"));
  writeFileSync(
    hook,
    `#!/bin/sh
# Made by "npm run security:hook". Refuses a push that holds keys or PRO lessons.
PATH="$PATH:${path.dirname(process.execPath)}"
exec node "$(dirname "$0")/security-check.mjs" --pre-push
`,
  );
  chmodSync(hook, 0o755);
  console.log(`Installed ${hook}`);
}

function prePush() {
  const tips = [];
  for (const line of readFileSync(0, "utf8").split("\n").filter(Boolean)) {
    const [localRef, sha, remoteRef] = line.split(" ");
    // A push can also delete a branch. Then there is nothing to look at.
    if (/^0+$/.test(sha)) continue;
    if ([localRef, remoteRef].some((ref) => ref.split("/").pop() === PRO_BRANCH)) problem(`The branch ${PRO_BRANCH} is local only and must never be pushed. (git push --all includes it.)`);
    tips.push(sha);
  }
  if (tips.length === 0 && problems.length === 0) return;
  if (tips.length > 0) look(newCommits(tips), proSentences());
  if (problems.length === 0) packages();
  finish("Safe to push: no keys and no PRO lessons found.", "PUSH REFUSED. Nothing was sent to GitHub.");
}

const mode = process.argv[2];
if (mode === "--install-hook") installHook();
else if (mode === "--pre-push") prePush();
else {
  const pro = proSentences();
  const tracked = trackedFiles();
  look(tracked, pro);
  // The branch checked out here. The other branches are looked at when somebody pushes them.
  const commits = newCommits(["HEAD"]);
  look(commits, pro);
  console.log(`Looked at ${tracked.length} files and ${commits.length} changes in commits that are not on GitHub`);
  console.log(pro.files > 0 ? `Compared with ${pro.found.length} sentences from ${pro.files} PRO lesson files` : `PRO lesson text not compared: the branch ${PRO_BRANCH} is not on this computer`);
  packages();
  finish("No keys, no PRO lessons, no serious package problems found.", "PROBLEMS FOUND:");
}
