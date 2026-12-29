/**
 * Rebuilds the mock market data from Binance's public market-data API.
 * These are real past candles. Run from web/:  node lib/ui/mock/build-mock.mjs
 *
 * Rounds are picked by a seeded random generator, not by hand, so nobody can
 * say the charts were chosen to make a pattern look good.
 */
import { writeFileSync } from "node:fs";

const API = "https://data-api.binance.vision/api/v3/klines";
const SYMBOLS = ["BTCUSDT", "ETHUSDT", "SOLUSDT", "BNBUSDT"];
const VISIBLE = 18;
const MAINTENANCE = 0.005;

let s = 20261229;
const rand = () => {
  s = (s + 0x6d2b79f5) >>> 0;
  let t = s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const load = async (symbol, interval) => {
  const res = await fetch(`${API}?symbol=${symbol}&interval=${interval}&limit=1000`);
  if (!res.ok) throw new Error(`${symbol} ${interval}: ${res.status}`);
  // The last candle is still open, so drop it.
  return (await res.json()).slice(0, -1).map((k) => [k[0], +k[1], +k[2], +k[3], +k[4], Math.round(+k[5])]);
};

const sets = await Promise.all(
  SYMBOLS.flatMap((symbol) => ["1d", "4h"].map(async (interval) => ({ symbol, interval, k: await load(symbol, interval) }))),
);

const rounds = [];
while (rounds.length < 60) {
  const set = sets[rounds.length % sets.length];
  const at = Math.floor(rand() * (set.k.length - VISIBLE - 1));
  const rows = set.k.slice(at, at + VISIBLE + 1);
  const next = rows[VISIBLE];
  // Skip near-flat candles: "up or down" has no fair answer there.
  if (Math.abs(next[4] / rows[VISIBLE - 1][4] - 1) < 0.002) continue;
  rounds.push({ id: `mock-${rounds.length + 1}`, symbol: set.symbol, interval: set.interval, rows });
}
writeFileSync("public/mock/rounds.json", JSON.stringify(rounds));
writeFileSync("lib/ui/mock/first-round.json", JSON.stringify(rounds[0]));

const btc = sets.find((x) => x.symbol === "BTCUSDT" && x.interval === "1d").k;
const DAYS = 30;
const months = [];
const used = [];
while (months.length < 10) {
  const at = Math.floor(rand() * (btc.length - DAYS));
  if (used.some((u) => Math.abs(u - at) < DAYS)) continue;
  used.push(at);
  months.push(btc.slice(at, at + DAYS).map((r) => r.slice(0, 5)));
}
writeFileSync("lib/ui/mock/months.json", JSON.stringify(months));

/** For every start day: how much leverage would have been the first to be wiped out? */
const starts = btc.length - DAYS + 1;
const survived = { long: [], short: [] };
for (let lev = 1; lev <= 50; lev++) {
  let long = 0;
  let short = 0;
  for (let i = 0; i < starts; i++) {
    const entry = btc[i][1];
    const win = btc.slice(i, i + DAYS);
    const low = Math.min(...win.map((r) => r[3]));
    const high = Math.max(...win.map((r) => r[2]));
    if (lev === 1 || low > entry * (1 - 1 / lev + MAINTENANCE)) long++;
    if (high < entry * (1 + 1 / lev - MAINTENANCE)) short++;
  }
  survived.long.push(long);
  survived.short.push(short);
}
const day = (t) => new Date(t).toISOString().slice(0, 10);
writeFileSync(
  "lib/ui/mock/survival.json",
  JSON.stringify({ symbol: "BTCUSDT", from: day(btc[0][0]), to: day(btc.at(-1)[0]), days: DAYS, starts, maintenance: MAINTENANCE, survived }),
);
const up = rounds.filter((r) => r.rows.at(-1)[4] > r.rows.at(-1)[1]).length;
console.log({ rounds: rounds.length, up, starts, long10: survived.long[9], long3: survived.long[2], long25: survived.long[24], short10: survived.short[9] });
