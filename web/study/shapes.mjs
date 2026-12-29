// Builds clean model candles for every pattern, for the 3D scenes. Usage: node study/shapes.mjs
// These are drawings, not market data. Each one must trigger our own detector on the signal candle, or this script fails.
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PATTERNS, context, mirrorContext, findAll } from "./lib/patterns.mjs";

const out = fileURLToPath(new URL("../content/shapes/", import.meta.url));
mkdirSync(out, { recursive: true });
const k = (o, h, l, c) => ({ o, h, l, c });
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const FLIP = 240, flip = (c) => c.map((x) => k(FLIP - x.o, FLIP - x.l, FLIP - x.h, FLIP - x.c));
const line = (...pts) => { const o = [pts[0][1]]; for (let s = 1; s < pts.length; s++) { const [n, p] = pts[s], a = o.at(-1); for (let j = 1; j <= n; j++) o.push(a + ((p - a) * j) / n); } return o; };
const T = (en, hinglish) => ({ en, hinglish });

/** Closes to candles with small, uneven bodies and wicks. Turning points keep their exact price. */
function candles(closes, seed, noise, keep) {
  const r = rng(seed), y = closes.map((v, i) => keep.has(i) ? v : v + (r() - 0.5) * noise);
  return y.map((c, i) => { const o = i ? y[i - 1] : c; return k(o, Math.max(o, c) + 0.15 + r() * 0.5, Math.min(o, c) - 0.15 - r() * 0.5, c); });
}
const signalAt = (id, c) => { const p = PATTERNS.find((q) => q.id === id), x = context(c.map((v) => ({ t: 0, ...v }))); return findAll(p, x, mirrorContext(x), 30); };
const r2 = (v) => +v.toFixed(2);

function write(id, c, from, sig, points, parts, lines, stop, target, dir) {
  const s = points.map((p) => p - from), entry = c[sig].c;
  const clean = c.slice(from).map((v) => ({ o: r2(v.o), h: r2(v.h), l: r2(v.l), c: r2(v.c) }));
  const ok = clean.every((v) => v.l <= Math.min(v.o, v.c) && v.h >= Math.max(v.o, v.c) && v.l > 0) && (dir > 0 ? stop < entry && target > entry : stop > entry && target < entry);
  if (!ok) throw new Error(`${id}: bad candles or levels`);
  writeFileSync(`${out}${id}.json`, JSON.stringify({
    slug: id, note: "Model drawing in made-up price units, not market data", direction: dir > 0 ? "up" : "down",
    signalCandle: sig - from, patternCandles: [Math.min(...s), sig - from], candles: clean,
    parts, lines, levels: { entry: r2(entry), stop: r2(stop), target: r2(target) },
  }, null, 1) + "\n");
}

// ---------- Candlesticks: 7 candles of trend, the pattern, then 4 candles ----------
const L = {
  body: T("Small body", "Chhoti body"), lw: T("Long lower wick", "Lambi neeche wali wick"), uw: T("Long upper wick", "Lambi upar wali wick"),
  none: T("Almost no body", "Body na ke barabar"), both: T("Long wicks both sides", "Dono taraf lambi wick"), full: T("All body, no wick", "Poori body, wick nahi"),
};
const at = 100; // price where the pattern starts, after a fall
const ONE = {
  hammer: [[k(at, 100.7, 95, 100.6)], "down", [[0, L.body], [0, L.lw]]],
  "inverted-hammer": [[k(at, 105.6, 99.9, 100.7)], "down", [[0, L.body], [0, L.uw]]],
  "hanging-man": [[k(at, 100.7, 95, 100.6)], "up", [[0, L.body], [0, L.lw]]],
  "dragonfly-doji": [[k(at, 100.15, 96, 100.05)], "down", [[0, L.none], [0, L.lw]]],
  doji: [[k(at, 101.6, 98.6, 100.08)], "down", [[0, L.none]]],
  "long-legged-doji": [[k(at, 103, 97.2, 100.1)], "down", [[0, L.none], [0, L.both]]],
  "spinning-top": [[k(at, 102.1, 98.6, 100.8)], "down", [[0, L.body], [0, L.both]]],
  "bullish-marubozu": [[k(at, 104.6, 99.9, 104.5)], "down", [[0, L.full]]],
  "bullish-engulfing": [[k(at, 100.3, 98.4, 98.7), k(98.7, 101.9, 98.4, 101.6)], "down", [[0, T("Small red candle", "Chhoti red candle")], [1, T("Green body swallows it", "Green body use nigal gayi")]]],
  "bullish-harami": [[k(at, 100.3, 95.6, 96), k(97, 98.6, 96.7, 98.3)], "down", [[0, T("Big red candle", "Badi red candle")], [1, T("Small green inside it", "Uske andar chhoti green")]]],
  "piercing-line": [[k(at, 100.3, 95.7, 96), k(96, 99.3, 95.4, 99)], "down", [[0, T("Strong red candle", "Tagdi red candle")], [1, T("Closes above the middle", "Aadhe se upar band")]]],
  "tweezer-bottom": [[k(at, 100.3, 96.6, 97.3), k(97.3, 99.4, 96.6, 99)], "down", [[0, T("First low", "Pehla low")], [1, T("Same low again", "Wahi low phir se")]]],
  "morning-star": [[k(at, 100.2, 96.6, 97), k(97, 97.5, 96.4, 97.3), k(97.3, 100, 97.1, 99.6)], "down", [[0, T("Sellers in charge", "Sellers haavi")], [1, T("Pause", "Thehraav")], [2, T("Buyers answer", "Buyers ka jawaab")]]],
  "three-white-soldiers": [[k(at, 101.8, 99.8, 101.6), k(101.6, 103.5, 101.4, 103.3), k(103.3, 105.2, 103.1, 105)], "down", [[0, T("One", "Ek")], [1, T("Two", "Do")], [2, T("Three", "Teen")]]],
};
const MIRROR = { "shooting-star": "hammer", "gravestone-doji": "dragonfly-doji", "bearish-marubozu": "bullish-marubozu", "bearish-engulfing": "bullish-engulfing", "bearish-harami": "bullish-harami",
  "dark-cloud-cover": "piercing-line", "tweezer-top": "tweezer-bottom", "evening-star": "morning-star", "three-black-crows": "three-white-soldiers" };
const MIRROR_PARTS = {
  "shooting-star": [[0, L.body], [0, L.uw]], "gravestone-doji": [[0, L.none], [0, L.uw]], "bearish-marubozu": [[0, L.full]],
  "bearish-engulfing": [[0, T("Small green candle", "Chhoti green candle")], [1, T("Red body swallows it", "Red body use nigal gayi")]],
  "bearish-harami": [[0, T("Big green candle", "Badi green candle")], [1, T("Small red inside it", "Uske andar chhoti red")]],
  "dark-cloud-cover": [[0, T("Strong green candle", "Tagdi green candle")], [1, T("Closes below the middle", "Aadhe se neeche band")]],
  "tweezer-top": [[0, T("First high", "Pehla high")], [1, T("Same high again", "Wahi high phir se")]],
  "evening-star": [[0, T("Buyers in charge", "Buyers haavi")], [1, T("Pause", "Thehraav")], [2, T("Sellers answer", "Sellers ka jawaab")]],
  "three-black-crows": [[0, T("One", "Ek")], [1, T("Two", "Do")], [2, T("Three", "Teen")]],
};
function candlestick(id, [pat, trend, parts], mirrored) {
  const dir = id === "hanging-man" ? -1 : 1, slope = trend === "down" ? 1 : -1, lead = 70, last = pat.at(-1).c;
  const closes = Array.from({ length: lead }, (_, i) => at + slope * (lead - 1 - i) * 0.9);
  const before = candles(closes, 11, 0.7, new Set([lead - 1])), after = candles([last, ...[1.2, 2.1, 1.7, 3].map((v) => last + dir * v)], 5, 0.3, new Set([0])).slice(1);
  let c = [...before, ...pat, ...after], d = dir;
  const sig = lead + pat.length - 1, points = pat.map((_, i) => lead + i);
  if (mirrored) { c = flip(c); d = -d; }
  if (!signalAt(id, c).some((s) => s.i === sig && s.dir === d)) throw new Error(`${id}: our detector does not see it`);
  const edge = d > 0 ? Math.min(...points.map((i) => c[i].l)) : Math.max(...points.map((i) => c[i].h)), entry = c[sig].c, stop = entry - d * Math.max(1.4, Math.abs(entry - edge) + 0.3);
  write(id, c, lead - 7, sig, points, parts.map(([i, label]) => ({ candle: 7 + i, label })), [], stop, entry + 2 * (entry - stop), d);
}
for (const [id, v] of Object.entries(ONE)) candlestick(id, v);
for (const [id, src] of Object.entries(MIRROR)) candlestick(id, [ONE[src][0], ONE[src][1], MIRROR_PARTS[id]], true);

// ---------- Chart patterns ----------
// pts: [candles, price] steps. The first step is hidden lead-in. seq names the turning points, by step number.
const names = {
  dip: T("Low", "Low"), top: T("High", "High"), neck: T("Neckline", "Neckline"), pole: T("Pole", "Pole"), flag: T("Flag", "Flag"), pen: T("Pennant", "Pennant"),
  up: T("Breakout", "Breakout"), down: T("Breakdown", "Breakdown"), ls: T("Left shoulder", "Baaya kandha"), hd: T("Head", "Sir"), rs: T("Right shoulder", "Daaya kandha"),
  cup: T("Cup", "Cup"), handle: T("Handle", "Handle"), curve: T("Slow turn", "Dheere ghoomna"),
};
const u = Array.from({ length: 60 }, (_, j) => [1, 120 + (j - 29.5) ** 2 / 40]);
const CHART = [
  { id: "double-bottom", mirror: "double-top", pts: [[0, 200], [50, 150], [12, 165], [12, 150], [8, 164], [2, 168]], show: 40, mark: [[1, "dip"], [3, "dip"], [2, "neck"]], flat: 2, stop: 3 },
  { id: "triple-bottom", mirror: "triple-top", pts: [[0, 200], [50, 150], [10, 165], [10, 150], [10, 165], [10, 150], [8, 164], [2, 170]], show: 40, mark: [[1, "dip"], [3, "dip"], [5, "dip"], [2, "neck"]], flat: 2, stop: 5 },
  { id: "head-and-shoulders", mirror: "inverse-head-and-shoulders", dir: -1, pts: [[0, 100], [50, 150], [10, 135], [10, 165], [10, 135], [8, 150], [8, 136], [3, 128]], show: 38, mark: [[1, "ls"], [3, "hd"], [5, "rs"], [2, "neck"]], lines: [[2, 4]], stop: 5, base: 3 },
  { id: "ascending-triangle", mirror: "descending-triangle", pts: [[0, 120], [45, 120.1], [8, 100], [8, 130], [8, 112], [8, 130], [6, 124], [4, 135]], show: 44, mark: [[3, "top"], [5, "top"], [4, "dip"]], lines: [[3, 5], [2, 4]], stop: 6, base: 2 },
  { id: "symmetrical-triangle", pts: [[0, 120], [45, 120.1], [8, 100], [8, 140], [8, 108], [8, 130], [7, 120], [3, 136]], show: 44, mark: [[3, "top"], [4, "dip"]], lines: [[3, 5], [2, 4]], stop: 6, base: 4 },
  { id: "falling-wedge", mirror: "rising-wedge", pts: [[0, 200], [45, 160], [8, 175], [10, 150], [8, 160], [8, 146], [7, 150], [3, 162]], show: 38, mark: [[2, "top"], [4, "top"], [3, "dip"], [5, "dip"]], lines: [[2, 4], [3, 5]], stop: 5, height: [2, 3] },
  { id: "rectangle", pts: [[0, 120], [45, 120.1], [8, 130], [8, 110], [8, 130], [8, 110], [7, 122], [4, 136]], show: 44, mark: [[2, "top"], [4, "top"], [3, "dip"], [5, "dip"]], lines: [[2, 4], [3, 5]], stop: 6, base: 3 },
  { id: "broadening-formation", pts: [[0, 120], [45, 120.1], [8, 128], [8, 114], [8, 136], [8, 106], [8, 122], [8, 150]], show: 44, mark: [[2, "top"], [4, "top"], [3, "dip"], [5, "dip"]], lines: [[2, 4], [3, 5]], stop: 6, base: 3 },
  { id: "diamond-top", dir: -1, pts: [[0, 80], [45, 118], [6, 128], [7, 116], [8, 140], [10, 110], [8, 128], [7, 114], [6, 124], [6, 106]], show: 40, mark: [[2, "top"], [4, "top"], [6, "top"], [5, "dip"]], lines: [[2, 4], [4, 6], [3, 5], [5, 7]], stop: 8, base: 4 },
  { id: "bull-flag", mirror: "bear-flag", pts: [[0, 100], [50, 102], [8, 130], [1, 129], [1, 128], [1, 127.5], [1, 127], [1, 126], [1, 125.5], [1, 125], [1, 131]], show: 46, mark: [[1, "pole", 4], [2, "flag", 4]], channel: 2, stop: 9, base: 1 },
  { id: "bullish-pennant", mirror: "bearish-pennant", pts: [[0, 100], [50, 102], [8, 130], [1, 127], [1, 122], [1, 126.5], [1, 123], [1, 126], [1, 124], [1, 125.5], [1, 124.8], [1, 125.2], [1, 132]], show: 46, mark: [[1, "pole", 4], [2, "pen", 5]], channel: 2, stop: 4, base: 1 },
  { id: "cup-and-handle", mirror: "inverse-cup-and-handle", pts: [[0, 100], [50, 150], [10, 130], [8, 124], [8, 123], [8, 125], [10, 131], [8, 150], [7, 143], [6, 154]], show: 44, mark: [[4, "cup"], [8, "handle"]], flat: 1, stop: 8, base: 4 },
  { id: "rounding-bottom", mirror: "rounding-top", pts: [[0, 180], [50, 142], ...u, [1, 146], [1, 150]], show: 50, mark: [[31, "curve"]], flat: 2, stop: 31, base: 31 },
];
const MIRROR_NAME = { dip: "top", top: "dip", neck: "neck" };
function chart(s, mirrored) {
  const id = mirrored ? s.mirror : s.id, dir0 = s.dir ?? 1, dir = mirrored ? -dir0 : dir0;
  const idx = []; let n = 0; for (const [step] of s.pts) idx.push((n += step));
  const closes = line(...s.pts), more = closes.at(-1), all = [...closes, ...[1, 2.4, 2, 3.6, 5].map((v) => more + dir0 * v)];
  for (const noise of [2.4, 1.6, 1, 0.6, 0.3, 0]) for (let seed = 1; seed <= 300; seed++) {
    let c = candles(all, seed, s.id.startsWith("rounding") ? Math.min(noise, 0.8) : noise, new Set(idx));
    if (mirrored) c = flip(c);
    const hit = signalAt(id, c).filter((v) => v.i > idx.at(-1) - 9 && v.i <= idx.at(-1) + 1);
    if (hit.length !== 1 || hit[0].dir !== dir) continue;
    const sig = hit[0].i, from = s.show, tip = (i, up) => up ? c[i].h : c[i].l;
    const isTop = (step) => { const a = s.pts[step][1], b = s.pts[step - 1]?.[1] ?? a; return (a >= b) !== !!mirrored; };
    const lines = (s.lines ?? []).map(([a, b]) => { const [i, j] = [idx[a], idx[b]], up = isTop(a), y = (x) => tip(i, up) + ((tip(j, up) - tip(i, up)) * (x - i)) / (j - i);
      const inner = s.id === "diamond-top" && b !== 7; const end = inner ? j : sig; return { from: [i - from, r2(tip(i, up))], to: [end - from, r2(y(end))] }; });
    if (s.flat != null) lines.push({ from: [idx[s.flat === 1 ? 1 : s.flat - 1] - from, r2(hit[0].line)], to: [sig - from, r2(hit[0].line)] });
    if (s.channel) { const e = sig - 1; for (const up of [true, false]) { const a = idx[s.channel] + (s.id === "bullish-pennant" && up === !!mirrored ? 2 : 1); lines.push({ from: [a - from, r2(tip(a, up))], to: [e - from, r2(tip(e, up))] }); } }
    const parts = s.mark.map(([step, name, shift = 0]) => ({ candle: idx[step] + shift - from, label: names[mirrored ? MIRROR_NAME[name] ?? name : name] }));
    parts.push({ candle: sig - from, label: names[dir > 0 ? "up" : "down"] });
    const entry = c[sig].c, stop = tip(idx[s.stop], dir < 0) - dir * 0.6;
    const height = s.height ? Math.abs(c[idx[s.height[0]]].c - c[idx[s.height[1]]].c) : Math.abs(tip(idx[s.base ?? 1], dir < 0) - hit[0].line);
    return write(id, c, from, sig, hit[0].points.filter((p) => p >= from), parts, lines, stop, entry + dir * height, dir);
  }
  throw new Error(`${id}: no drawing passes our detector`);
}
for (const s of CHART) { chart(s, false); if (s.mirror) chart(s, true); }
console.log(PATTERNS.length, "patterns,", Object.keys(ONE).length + Object.keys(MIRROR).length + CHART.length + CHART.filter((s) => s.mirror).length, "shapes written, each seen by our detector");
