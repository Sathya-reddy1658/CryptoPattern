// Downloads fresh data, runs everything again in a temporary folder, and compares every file.
// Usage: node study/verify.mjs
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const here = fileURLToPath(new URL(".", import.meta.url));
const tmp = mkdtempSync(join(tmpdir(), "study-"));
let bad = 0, n = 0;
try {
  execFileSync("node", [join(here, "fetch.mjs"), join(tmp, "data")], { stdio: "inherit" });
  execFileSync("node", [join(here, "run.mjs"), join(tmp, "data"), join(tmp, "out")]);
  execFileSync("node", [join(here, "lesson-facts.mjs"), join(tmp, "data"), join(tmp, "out")]);
  execFileSync("node", [join(here, "gap-facts.mjs"), join(tmp, "data"), join(tmp, "out")]);
  execFileSync("node", [join(here, "course-facts.mjs"), join(tmp, "data"), join(tmp, "out")]);
  const files = ["summary.json", "lesson-facts.json", "gap-facts.json", "course-facts.json", ...["results", "examples", "trades"].flatMap((d) => readdirSync(join(here, d)).map((f) => `${d}/${f}`))];
  for (const f of files) {
    n++;
    if (!readFileSync(join(here, f)).equals(readFileSync(join(tmp, "out", f)))) { bad++; console.log("DIFFERENT", f); }
  }
} finally { rmSync(tmp, { recursive: true, force: true }); }
console.log(bad ? `${bad} of ${n} files differ` : `All ${n} files reproduced exactly`);
process.exit(bad ? 1 : 0);
