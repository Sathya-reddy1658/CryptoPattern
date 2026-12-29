// How often fair value gaps get filled. Usage: node study/gap-facts.mjs [dataFolder] [outputFolder]
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { atrSeries, negate } from "./lib/core.mjs";
import { facts } from "./lib/patterns.mjs";

const here = fileURLToPath(new URL(".", import.meta.url)), dataDir = process.argv[2] ?? join(here, "data");
let gaps = 0; const touched = { 10: 0, 30: 0, 100: 0 }, filled = { 10: 0, 30: 0, 100: 0 };
for (const s of ["BTCUSDT", "ETHUSDT"]) {
  const raw = readFileSync(join(dataDir, `${s}-4h.csv`), "utf8").trim().split("\n").slice(1).map((l) => { const [t, o, h, lo, c] = l.split(",").map(Number); return { t, o, h, l: lo, c }; });
  for (const c of [raw, negate(raw)]) {
    const atr = atrSeries(c);
    for (let j = 20; j < c.length - 100; j++) {
      const g = facts.gapAt(c, atr, j);
      if (!g) continue;
      gaps++;
      for (const n of [10, 30, 100]) { const low = Math.min(...c.slice(j + 1, j + 1 + n).map((k) => k.l)); if (low <= g.hi) touched[n]++; if (low <= g.lo) filled[n]++; }
    }
  }
}
const share = (o) => Object.fromEntries(Object.entries(o).map(([n, v]) => [n, +(v / gaps).toFixed(4)]));
const out = { note: "4-hour Bitcoin and Ethereum candles, 17 Aug 2017 to 30 Sep 2026. Gap rule as in RULES.md. Shares by number of candles after the gap.", gaps, touched: share(touched), fullyFilled: share(filled) };
writeFileSync(join(process.argv[3] ?? here, "gap-facts.json"), JSON.stringify(out, null, 2) + "\n");
console.log(JSON.stringify(out));
