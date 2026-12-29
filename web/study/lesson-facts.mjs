// Small facts used in lessons and glossary pages, from the same candles as the pattern study.
// Usage: node study/lesson-facts.mjs [dataFolder] [outputFolder]
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { atrSeries, trendAt, follow, SETTINGS } from "./lib/core.mjs";

const here = fileURLToPath(new URL(".", import.meta.url));
const dataDir = process.argv[2] ?? join(here, "data"), outDir = process.argv[3] ?? here;
const load = (s, tf) => readFileSync(join(dataDir, `${s}-${tf}.csv`), "utf8").trim().split("\n").slice(1)
  .map((l) => { const [t, o, h, lo, c, v] = l.split(",").map(Number); return { t, o, h, l: lo, c, v }; });
const r = (x, n = 4) => +x.toFixed(n);
const median = (a) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const share = (a, f) => r(a.filter(f).length / a.length);
const out = { note: "Shares and moves are fractions. Period 17 Aug 2017 to 30 Sep 2026 unless a year is named." };

for (const s of ["BTCUSDT", "ETHUSDT"]) {
  const d = load(s, "1d"), h = load(s, "4h");
  const recent = d.filter((k) => k.t >= Date.UTC(2024, 0, 1));
  const falls = (a) => Object.fromEntries([1, 2, 4, 5, 10, 20].map((p) => [`${p}pct`, { days: a.filter((k) => k.l <= k.o * (1 - p / 100)).length, share: share(a, (k) => k.l <= k.o * (1 - p / 100)) }]));
  const rises = (a) => Object.fromEntries([1, 2, 4, 5, 10, 20].map((p) => [`${p}pct`, { days: a.filter((k) => k.h >= k.o * (1 + p / 100)).length, share: share(a, (k) => k.h >= k.o * (1 + p / 100)) }]));
  const atr = atrSeries(h), trendCounts = { rising: 0, falling: 0, neither: 0 }, along = [];
  for (let i = 60; i < h.length; i++) {
    const t = trendAt(h, i);
    trendCounts[t > 0 ? "rising" : t < 0 ? "falling" : "neither"]++;
    if (t) { const f = follow(h, i, t, atr); if (f) along.push(f.outcome); }
  }
  const slots = [0, 4, 8, 12, 16, 20].map((hr) => ({ startUtc: hr, avg: h.filter((k) => new Date(k.t).getUTCHours() === hr).reduce((a, k) => a + k.v * k.c, 0) }));
  const total = slots.reduce((a, x) => a + x.avg, 0);
  let peak = 0, worst = 0, worstDate = null;
  for (const k of d) { peak = Math.max(peak, k.h); const dd = 1 - k.l / peak; if (dd > worst) { worst = dd; worstDate = new Date(k.t).toISOString().slice(0, 10); } }
  out[s] = {
    days: d.length, greenDays: share(d, (k) => k.c > k.o), green4h: share(h, (k) => k.c > k.o),
    medianRange: { "4h": r(median(h.map((k) => k.h / k.l - 1))), "1d": r(median(d.map((k) => k.h / k.l - 1))), "1d_since2024": r(median(recent.map((k) => k.h / k.l - 1))) },
    dayFellFromOpenBy: falls(d), dayRoseFromOpenBy: rises(d), since2024: { days: recent.length, fell: falls(recent), rose: rises(recent) },
    trend4h: Object.fromEntries(Object.entries(trendCounts).map(([k, v]) => [k, r(v / (h.length - 60))])),
    followingTrendWorked: share(along, (o) => o === "worked"), followingTrendFailed: share(along, (o) => o === "failed"),
    tradedValueShareByUtcSlot: Object.fromEntries(slots.map((x) => [x.startUtc, r(x.avg / total)])),
    deepestFallFromPeak: { share: r(worst), low: worstDate },
    oneDayWorst: (() => { const k = d.reduce((a, b) => b.l / b.o < a.l / a.o ? b : a); return { date: new Date(k.t).toISOString().slice(0, 10), fromOpen: r(k.l / k.o - 1) }; })(),
  };
}
out.settings = { costs: SETTINGS.costs };
writeFileSync(join(outDir, "lesson-facts.json"), JSON.stringify(out, null, 2) + "\n");
