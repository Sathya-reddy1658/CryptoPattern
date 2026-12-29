// Runs the whole study. Usage: node study/run.mjs [dataFolder] [outputFolder]
// Same data in, same files out: there are no dates, clocks or random numbers in the output.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { SETTINGS, follow, mean, wilson, binomialP, holm, trendAt } from "./lib/core.mjs";
import { PATTERNS, SETUPS, context, mirrorContext, findAll } from "./lib/patterns.mjs";

const here = fileURLToPath(new URL(".", import.meta.url));
const dataDir = process.argv[2] ?? join(here, "data");
const outDir = process.argv[3] ?? here;
for (const d of ["results", "examples", "trades"]) mkdirSync(join(outDir, d), { recursive: true });

const COINS = ["BTCUSDT", "ETHUSDT"];
const ERAS = [["2017-08-17", "2020-12-31"], ["2021-01-01", "2023-12-31"], ["2024-01-01", "2026-09-30"]];
const HOURS = { "4h": 4, "1d": 24 };
const r = (x, n = 6) => x == null || Number.isNaN(x) ? null : +x.toFixed(n);
const day = (t) => new Date(t).toISOString().slice(0, 10);
const stamp = (t) => new Date(t).toISOString().slice(0, 16) + "Z";
const save = (p, v) => writeFileSync(join(outDir, p), JSON.stringify(v, null, 2) + "\n");
const share = (list, o) => list.filter((x) => x.outcome === o).length / list.length;

const dataInfo = {};
function load(symbol, tf) {
  const text = readFileSync(join(dataDir, `${symbol}-${tf}.csv`), "utf8");
  const c = text.trim().split("\n").slice(1).map((l) => { const [t, o, h, lo, cl] = l.split(",").map(Number); return { t, o, h, l: lo, c: cl }; });
  const step = HOURS[tf] * 3600e3;
  dataInfo[`${symbol}-${tf}`] = {
    candles: c.length, from: day(c[0].t), to: day(c.at(-1).t),
    missingCandles: (c.at(-1).t - c[0].t) / step + 1 - c.length,
    badCandles: c.filter((k) => !(k.l <= Math.min(k.o, k.c) && k.h >= Math.max(k.o, k.c) && k.l > 0)).length,
    sha256: createHash("sha256").update(text).digest("hex"),
  };
  return c;
}

function describe(list) {
  if (!list.length) return { sampleSize: 0, successRate: null, failureRate: null, unclearRate: null, averageMove: null, averageMoveAfterCosts: null };
  const m = mean(list.map((x) => x.move));
  return {
    sampleSize: list.length, successRate: r(share(list, "worked")), failureRate: r(share(list, "failed")),
    unclearRate: r(share(list, "unclear")), averageMove: r(m, 7), averageMoveAfterCosts: r(m - SETTINGS.costs, 7),
  };
}

/** Most failures in a row, taking both coins together in time order. */
function longestRun(trades) {
  let run = 0, best = 0;
  for (const t of [...trades].sort((a, b) => a.time - b.time || a.symbol.localeCompare(b.symbol))) { run = t.outcome === "failed" ? run + 1 : 0; best = Math.max(best, run); }
  return best;
}

const summary = [];
for (const tf of ["4h", "1d"]) {
  const coins = COINS.map((symbol) => {
    const c = load(symbol, tf), x = context(c), every = { 1: [], "-1": [] };
    for (let i = SETTINGS.warmup; i < c.length; i++) for (const dir of [1, -1]) {
      const f = follow(c, i, dir, x.atr);
      if (f) every[dir].push({ outcome: f.outcome, move: f.move, trend: trendAt(c, i - 1) });
    }
    return { symbol, c, x, mx: mirrorContext(x), every };
  });
  const rows = [...PATTERNS, ...SETUPS].map((p) => {
    const trades = [];
    let signals = 0, skippedOverlap = 0, cutOff = 0;
    const other = { 1: [], 3: [] };
    for (const k of coins) {
      const all = findAll(p, k.x, k.mx, SETTINGS.warmup);
      signals += all.length;
      let busy = -1;
      for (const s of all) {
        if (s.i <= busy) { skippedOverlap++; continue; }
        const f = follow(k.c, s.i, s.dir, k.x.atr);
        if (!f) { cutOff++; continue; }
        busy = f.exitIndex;
        trades.push({ ...f, symbol: k.symbol, points: s.points, line: s.line, time: k.c[s.i].t });
        for (const m of [1, 3]) { const g = follow(k.c, s.i, s.dir, k.x.atr, m); if (g) other[m].push(g); }
      }
    }
    // Chance scores use the same mix of coin and direction as the pattern's own trades.
    const blend = (pick) => mean(trades.map((t) => pick(coins.find((k) => k.symbol === t.symbol), t.dir)));
    const memo = {};
    const rate = (k, dir, trendOnly, f) => memo[[k.symbol, dir, trendOnly, f.name]] ??= f(k.every[dir].filter((e) => !trendOnly || e.trend === -dir));
    const win = (l) => share(l, "worked"), move = (l) => mean(l.map((e) => e.move));
    const n = trades.length;
    const chance = n ? blend((k, d) => rate(k, d, false, win)) : null;
    const chanceMove = n ? blend((k, d) => rate(k, d, false, move)) : null;
    const trendOnly = n && p.kind === "candlestick" && !p.anyTrend ? blend((k, d) => rate(k, d, true, win)) : null;
    const wins = trades.filter((t) => t.outcome === "worked").length;
    const nets = trades.map((t) => t.move - SETTINGS.costs), avg = n ? mean(nets) : null;
    const se = n > 1 ? Math.sqrt(nets.reduce((a, v) => a + (v - avg) ** 2, 0) / (n - 1) / n) : null;
    return { p, trades, signals, skippedOverlap, cutOff, other, chance, chanceMove, trendOnly, wins, avg, se,
      pValue: n ? binomialP(wins, n, chance) : 1 };
  });
  // Two families: the 45 patterns, and the 6 course setups.
  const ps = rows.map((q) => q.pValue), adj = [...holm(ps.slice(0, PATTERNS.length)), ...holm(ps.slice(PATTERNS.length))];
  rows.forEach((q, idx) => {
    const { p, trades } = q, n = trades.length, id = `${p.id}-${tf}`, base = describe(trades);
    const verdict = n < 30 ? "too-few" : adj[idx] >= 0.05 ? "no-clear-difference" : q.wins / n > q.chance ? "better-than-chance" : "worse-than-chance";
    const result = {
      studyId: id, sampleSize: n,
      period: { from: dataInfo[`BTCUSDT-${tf}`].from, to: dataInfo[`BTCUSDT-${tf}`].to },
      timeframe: tf, feesAssumed: SETTINGS.costs,
      successRate: base.successRate, failureRate: base.failureRate, averageMove: base.averageMove,
      // Everything below is extra to the shared contract. See study/README.md.
      patternName: p.name, direction: p.direction, unclearRate: base.unclearRate,
      averageMoveAfterCosts: base.averageMoveAfterCosts,
      averageMoveAfterCosts95: n > 1 ? [r(q.avg - 1.96 * q.se, 7), r(q.avg + 1.96 * q.se, 7)] : null,
      successRate95: n ? wilson(q.wins, n).map((v) => r(v)) : null,
      chanceRate: r(q.chance), chanceAverageMove: r(q.chanceMove, 7), trendOnlyRate: r(q.trendOnly),
      pValue: r(q.pValue), pValueCorrected: r(adj[idx]), verdict,
      workedCount: q.wins, failedCount: trades.filter((t) => t.outcome === "failed").length,
      longestFailingRun: longestRun(trades), averageStopDistance: n ? r(mean(trades.map((t) => Math.abs(t.stop / t.entry - 1)))) : null,
      signalsFound: q.signals, skippedOverlap: q.skippedOverlap, skippedDataEnd: q.cutOff,
      byCoin: Object.fromEntries(COINS.map((s) => [s, describe(trades.filter((t) => t.symbol === s))])),
      byPeriod: ERAS.map(([from, to]) => ({ from, to, ...describe(trades.filter((t) => day(t.time) >= from && day(t.time) <= to)) })),
      otherDistances: Object.fromEntries([1, 3].map((m) => [`${m}atr`, describe(q.other[m])])),
    };
    save(`results/${id}.json`, result);
    summary.push({ studyId: id, patternName: p.name, kind: p.kind, direction: p.direction, timeframe: tf, sampleSize: n, successRate: result.successRate,
      failureRate: result.failureRate, unclearRate: result.unclearRate, chanceRate: result.chanceRate, averageMove: result.averageMove, averageMoveAfterCosts: result.averageMoveAfterCosts, verdict });
    const lines = trades.map((t) => [t.symbol, stamp(t.time), t.dir > 0 ? "up" : "down", t.entry, r(t.target, 2), r(t.stop, 2), r(t.exit, 2), stamp(coins.find((k) => k.symbol === t.symbol).c[t.exitIndex].t), t.outcome, r(t.move, 5)].join(","));
    writeFileSync(join(outDir, `trades/${id}.csv`), "coin,signal_candle_utc,expected,entry,target,stop,exit,exit_candle_utc,outcome,move_before_costs\n" + lines.join("\n") + "\n");
    if (tf === "4h") {
      // Examples are picked by a fixed rule, not by eye: the latest Bitcoin case of each outcome, or Ethereum if Bitcoin has none.
      const example = (outcome) => {
        const t = COINS.map((sym) => trades.filter((v) => v.symbol === sym && v.outcome === outcome).at(-1)).find(Boolean);
        if (!t) return null;
        const k = coins.find((v) => v.symbol === t.symbol);
        const from = Math.max(0, Math.min(...t.points) - 20), to = Math.min(k.c.length - 1, t.exitIndex + 3);
        return { outcome, symbol: t.symbol, expected: t.dir > 0 ? "up" : "down", signalCandle: stamp(t.time), entry: t.entry, target: r(t.target, 2), stop: r(t.stop, 2),
          exit: r(t.exit, 2), exitCandle: stamp(k.c[t.exitIndex].t), candlesHeld: t.exitIndex - t.entryIndex + 1, move: r(t.move, 5), moveAfterCosts: r(t.move - SETTINGS.costs, 5),
          patternTimes: t.points.map((v) => stamp(k.c[v].t)), line: r(t.line, 2),
          candles: k.c.slice(from, to + 1).map((v) => ({ openTime: v.t, open: v.o, high: v.h, low: v.l, close: v.c })) };
      };
      save(`examples/${p.id}.json`, { studyId: id, pickedBy: "Latest Bitcoin case of each outcome in the study, or Ethereum if Bitcoin has none", failed: example("failed"), worked: example("worked") });
    }
  });
}
save("summary.json", { settings: SETTINGS, data: dataInfo, results: summary });

{
  const pc = (v) => v == null ? "-" : (v * 100).toFixed(1);
  for (const s of summary) console.log(s.studyId.padEnd(26), String(s.sampleSize).padStart(5), "ok", pc(s.successRate).padStart(5), "fail", pc(s.failureRate).padStart(5), "unclear", pc(s.unclearRate).padStart(5), "chance", pc(s.chanceRate).padStart(5), "net%", (s.averageMoveAfterCosts * 100).toFixed(2).padStart(6), s.verdict);
}

