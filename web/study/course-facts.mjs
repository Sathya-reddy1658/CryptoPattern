// Facts used in the course lessons added on 29 December 2026: how coins move together, moving averages, big moves.
// Usage: node study/course-facts.mjs [dataFolder] [outputFolder]. Downloads daily candles for five more coins if they are missing.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { mean } from "./lib/core.mjs";

const here = fileURLToPath(new URL(".", import.meta.url));
const dataDir = process.argv[2] ?? join(here, "data"), outDir = process.argv[3] ?? here;
const END = Date.UTC(2026, 9, 1) - 1, FROM = Date.UTC(2021, 0, 1);
const r = (x, n = 4) => +x.toFixed(n);
const day = (t) => new Date(t).toISOString().slice(0, 10);
const median = (a) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

for (const symbol of ["SOLUSDT", "XRPUSDT", "DOGEUSDT", "ADAUSDT", "BNBUSDT"]) {
  const file = join(dataDir, `${symbol}-1d.csv`);
  if (existsSync(file)) continue;
  const rows = [];
  for (let from = 0; ;) {
    const res = await fetch(`https://data-api.binance.vision/api/v3/klines?symbol=${symbol}&interval=1d&startTime=${from}&endTime=${END}&limit=1000`);
    if (!res.ok) throw new Error(`${res.status} for ${symbol}`);
    const page = await res.json();
    for (const k of page) rows.push(k.slice(0, 6).join(","));
    if (page.length < 1000) break;
    from = page.at(-1)[0] + 1;
  }
  writeFileSync(file, "openTime,open,high,low,close,volume\n" + rows.join("\n") + "\n");
}
const load = (s, tf) => readFileSync(join(dataDir, `${s}-${tf}.csv`), "utf8").trim().split("\n").slice(1)
  .map((l) => { const [t, o, h, lo, c] = l.split(",").map(Number); return { t, o, h, l: lo, c }; });

// 1. Do coins move together? Daily candles, 1 Jan 2021 to 30 Sep 2026.
const btc = load("BTCUSDT", "1d").filter((k) => k.t >= FROM), move = (k) => k.c / k.o - 1;
const alts = ["ETHUSDT", "SOLUSDT", "XRPUSDT", "DOGEUSDT", "ADAUSDT"];
const by = Object.fromEntries([...alts, "BNBUSDT"].map((s) => [s, new Map(load(s, "1d").map((k) => [k.t, move(k)]))]));
const corr = (x, y) => { const a = mean(x), b = mean(y); let n = 0, p = 0, q = 0; x.forEach((v, i) => { n += (v - a) * (y[i] - b); p += (v - a) ** 2; q += (y[i] - b) ** 2; }); return n / Math.sqrt(p * q); };
const bad = btc.filter((k) => move(k) <= -0.05), good = btc.filter((k) => move(k) >= 0.05);
const together = {
  from: day(btc[0].t), to: day(btc.at(-1).t), days: btc.length,
  missingDays: Object.fromEntries(Object.keys(by).map((s) => [s, btc.filter((k) => !by[s].has(k.t)).length])),
  btcFell5: bad.length, btcRose5: good.length,
  coins: Object.fromEntries(Object.keys(by).map((s) => [s, {
    correlation: r(corr(btc.map(move), btc.map((k) => by[s].get(k.t)))),
    averageOnBadDays: r(mean(bad.map((k) => by[s].get(k.t)))), alsoFellOnBadDays: bad.filter((k) => by[s].get(k.t) < 0).length,
    fell10OnBadDays: bad.filter((k) => by[s].get(k.t) <= -0.1).length,
  }])),
  btcAverageOnBadDays: r(mean(bad.map(move))),
  /** The worst Bitcoin day of 2026 in this data, used as the example in the lesson. */
  worstDay2026: (() => {
    const k = btc.filter((x) => x.t >= Date.UTC(2026, 0, 1)).sort((x, y) => move(x) - move(y))[0];
    return { day: day(k.t), BTCUSDT: r(move(k)), ...Object.fromEntries(alts.map((s) => [s, r(by[s].get(k.t))])), fiveEqualParts: r(mean(alts.map((s) => by[s].get(k.t)))) };
  })(),
  allFiveFellOnBadDays: bad.filter((k) => alts.every((s) => by[s].get(k.t) < 0)).length,
  allFiveFellAnyDay: btc.filter((k) => alts.every((s) => by[s].get(k.t) < 0)).length,
  fiveEqualPartsOnBadDays: r(mean(bad.map((k) => mean(alts.map((s) => by[s].get(k.t)))))),
};

// 2. Moving averages on Bitcoin. A cross is a close on the other side of the average from the close before.
const sma = (c, n, i) => mean(c.slice(i - n + 1, i + 1).map((k) => k.c));
const crosses = (c, n, back) => {
  const side = c.map((k, i) => (i < n - 1 ? 0 : Math.sign(k.c - sma(c, n, i)))), at = side.flatMap((v, i) => (i >= n && v !== side[i - 1] ? [i] : []));
  const done = at.filter((i) => i + back < c.length);
  return { crosses: at.length, crossedBackWithin: back, crossedBack: done.filter((i) => side.slice(i + 1, i + back + 1).includes(-side[i])).length, checked: done.length, shareAbove: r(side.filter((v) => v > 0).length / side.filter((v) => v).length) };
};
const b1 = load("BTCUSDT", "1d"), b4 = load("BTCUSDT", "4h");
const averages = { "BTC 4h, 20": crosses(b4, 20, 5), "BTC 1d, 20": crosses(b1, 20, 5), "BTC 1d, 50": crosses(b1, 50, 5), "BTC 1d, 200": crosses(b1, 200, 5) };

// 3. Big moves on Bitcoin, 4-hour candles.
const range = (k) => k.h / k.l - 1, mid = median(b4.map(range));
const big = b4.map((k, i) => ({ i, v: range(k) })).filter((x) => x.i >= 6).sort((a, b) => b.v - a.v).slice(0, 100);
const quietBefore = big.filter((x) => median(b4.slice(x.i - 6, x.i).map(range)) <= mid).length;
const ranks = b4.map((k, i) => (i < 6 ? null : median(b4.slice(i - 6, i).map(range)))).filter((v) => v != null);
const weekend = big.filter((x) => [0, 6].includes(new Date(b4[x.i].t).getUTCDay())).length;
const fall = b1.map((k, i) => ({ i, v: move(k) })).filter((x) => x.v <= -0.05 && x.i + 1 < b1.length);
const news = {
  typicalRange4h: r(mid), candles: b4.length, over5pct: b4.filter((k) => range(k) >= 0.05).length, over10pct: b4.filter((k) => range(k) >= 0.1).length,
  biggest100: { smallest: r(big.at(-1).v), quietDayBefore: quietBefore, quietDayBeforeAnyCandle: r(ranks.filter((v) => v <= mid).length / ranks.length), onWeekend: weekend },
  biggestCandle: { time: new Date(b4[big[0].i].t).toISOString(), range: r(big[0].v), open: b4[big[0].i].o, low: b4[big[0].i].l, high: b4[big[0].i].h, close: b4[big[0].i].c },
  dayAfter5pctFall: { cases: fall.length, roseNextDay: fall.filter((x) => move(b1[x.i + 1]) > 0).length },
};
writeFileSync(join(outDir, "course-facts.json"), JSON.stringify({ note: "Moves are fractions of 1. Daily moves are open to close, in UTC days.", together, averages, news }, null, 2) + "\n");
