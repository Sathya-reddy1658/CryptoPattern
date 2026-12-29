// Checks the detectors and the maths on hand-made candles. Usage: node --test study/test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { follow, binomialP, wilson, holm, atrSeries, trendAt } from "./lib/core.mjs";
import { PATTERNS, SETUPS, context, mirrorContext, findAll } from "./lib/patterns.mjs";

const k = (o, h, l, c) => ({ t: 0, o, h, l, c });
/** Path of closes to candles with small wicks. */
const path = (closes) => closes.map((c, i) => { const o = i ? closes[i - 1] : c; return k(o, Math.max(o, c) + 0.5, Math.min(o, c) - 0.5, c); });
const fall = (n = 70, from = 200) => path(Array.from({ length: n }, (_, i) => from - i));
const rise = (n = 70, from = 100) => path(Array.from({ length: n }, (_, i) => from + i));
const line = (...pts) => { const out = [pts[0][1]]; for (let s = 1; s < pts.length; s++) { const n = pts[s][0]; const a = out.at(-1); for (let j = 1; j <= n; j++) out.push(a + (pts[s][1] - a) * j / n); } return out; };
const flip = (c) => c.map((x) => k(1000 - x.o, 1000 - x.l, 1000 - x.h, 1000 - x.c));
const hits = (id, c) => { const x = context(c); return findAll([...PATTERNS, ...SETUPS].find((p) => p.id === id), x, mirrorContext(x), 30); };
const fires = (id, c, dir) => { const h = hits(id, c).filter((s) => s.i === c.length - 1); assert.equal(h.length, 1, id); assert.equal(h[0].dir, dir, id); };

test("trend and ATR", () => {
  assert.equal(trendAt(rise(), 60), 1); assert.equal(trendAt(fall(), 60), -1);
  assert.equal(atrSeries(fall())[40], 2);
});
test("hammer, hanging man, shooting star", () => {
  const down = [...fall(), k(131, 131.7, 126, 131.6)], up = [...rise(), k(169, 169.7, 164, 169.6)];
  fires("hammer", down, 1); fires("hanging-man", up, -1); fires("shooting-star", flip(down), -1);
  assert.equal(hits("hammer", up).length, 0); assert.equal(hits("hanging-man", down).length, 0);
});
test("engulfing", () => {
  const c = [...fall(), k(131, 131.2, 129.8, 130), k(130, 132, 129.7, 131.8)];
  fires("bullish-engulfing", c, 1); fires("bearish-engulfing", flip(c), -1);
});
test("doji goes against the earlier trend", () => {
  fires("doji", [...fall(), k(131, 132, 130, 131.05)], 1); fires("doji", [...rise(), k(169, 170, 168, 169.05)], -1);
});
test("stars and soldiers", () => {
  const star = [...fall(), k(131, 131.2, 127.8, 128), k(128, 128.4, 127.5, 128.2), k(128.2, 130.8, 128, 130.5)];
  fires("morning-star", star, 1); fires("evening-star", flip(star), -1);
  fires("three-white-soldiers", [...fall(), k(131, 132.7, 130.9, 132.5), k(132.5, 134.2, 132.4, 134), k(134, 135.7, 133.9, 135.5)], 1);
});
test("double bottom and top", () => {
  const c = path(line([0, 200], [50, 150], [12, 165], [12, 150], [8, 164], [2, 168]));
  assert.ok(hits("double-bottom", c).some((s) => s.dir === 1)); assert.ok(hits("double-top", flip(c)).some((s) => s.dir === -1));
  const uneven = path(line([0, 200], [50, 150], [12, 165], [12, 140], [8, 164], [2, 168]));
  assert.equal(hits("double-bottom", uneven).length, 0);
});
test("head and shoulders", () => {
  const c = path(line([0, 100], [50, 150], [10, 135], [10, 165], [10, 135], [8, 150], [8, 136], [3, 128]));
  const h = hits("head-and-shoulders", c); assert.equal(h.length, 1); assert.equal(h[0].dir, -1);
});
test("bull flag", () => {
  const c = path([...line([0, 100], [50, 102], [8, 130]), 129, 128, 127.5, 127, 126, 125.5, 125, 131]);
  const h = hits("bull-flag", c); assert.equal(h.length, 1); assert.equal(h[0].i, c.length - 1);
});
test("triangles", () => {
  const asc = path(line([0, 120], [45, 120.1], [8, 100], [8, 130], [8, 112], [8, 130], [6, 124], [4, 135]));
  assert.ok(hits("ascending-triangle", asc).some((s) => s.dir === 1));
  const sym = path(line([0, 120], [45, 120.1], [8, 100], [8, 140], [8, 108], [8, 130], [7, 120], [3, 136]));
  assert.ok(hits("symmetrical-triangle", sym).some((s) => s.dir === 1));
  assert.ok(hits("symmetrical-triangle", flip(sym)).some((s) => s.dir === -1));
});
test("round 2 single candles", () => {
  const f = fall(), at = 131;
  const dragon = [...f, k(at, 131.1, 128, 131.02)], top = [...f, k(at, 132, 129.8, 131.4)], inv = [...f, k(at, 136, 130.9, 131.6)];
  fires("dragonfly-doji", dragon, 1); fires("gravestone-doji", flip(dragon), -1);
  fires("long-legged-doji", [...f, k(at, 133, 129, 131.05)], 1); fires("spinning-top", top, 1); fires("inverted-hammer", inv, 1);
  assert.equal(hits("inverted-hammer", [...rise(), k(169, 174, 168.9, 169.6)]).length, 0);
  const maru = [...f, k(at, 135.1, 130.9, 135)]; fires("bullish-marubozu", maru, 1); fires("bearish-marubozu", flip(maru), -1);
});
test("round 2 two and three candles", () => {
  const f = fall(), big = k(131, 131.2, 126.8, 127), pairs = {
    "bullish-harami": [k(128, 129.2, 127.8, 129), "bearish-harami"], "piercing-line": [k(127, 130.2, 126.5, 130), "dark-cloud-cover"], "tweezer-bottom": [k(127, 129, 126.8, 128.5), "tweezer-top"] };
  for (const [id, [candle, mirror]] of Object.entries(pairs)) { fires(id, [...f, big, candle], 1); fires(mirror, flip([...f, big, candle]), -1); }
  fires("three-black-crows", flip([...f, k(131, 132.7, 130.9, 132.5), k(132.5, 134.2, 132.4, 134), k(134, 135.7, 133.9, 135.5)]), -1);
});
test("round 2 chart patterns", () => {
  const both = (up, down, c) => { assert.ok(hits(up, c).some((s) => s.dir === 1), up); assert.ok(hits(down, flip(c)).some((s) => s.dir === -1), down); };
  both("inverse-head-and-shoulders", "head-and-shoulders", flip(path(line([0, 100], [50, 150], [10, 135], [10, 165], [10, 135], [8, 150], [8, 136], [3, 128]))));
  both("triple-bottom", "triple-top", path(line([0, 200], [50, 150], [10, 165], [10, 150], [10, 165], [10, 150], [8, 164], [2, 170])));
  both("falling-wedge", "rising-wedge", path(line([0, 200], [45, 160], [8, 175], [10, 150], [8, 160], [8, 146], [7, 150], [3, 162])));
  both("cup-and-handle", "inverse-cup-and-handle", path(line([0, 100], [50, 150], [10, 130], [8, 124], [8, 123], [8, 125], [10, 131], [8, 150], [7, 143], [6, 154])));
  const u = Array.from({ length: 60 }, (_, j) => 120 + ((j - 29.5) ** 2) / 40);
  both("rounding-bottom", "rounding-top", path([...line([0, 180], [50, 142]), ...u, 146, 150]));
  const pole = [...line([0, 100], [50, 102], [8, 130])], pen = [127, 122, 126.5, 123, 126, 124, 125.5, 124.8, 125.2];
  both("bullish-pennant", "bearish-pennant", path([...pole, ...pen, 132]));
  both("bull-flag", "bear-flag", path([...pole, 129, 128, 127.5, 127, 126, 125.5, 125, 131]));
  both("ascending-triangle", "descending-triangle", path(line([0, 120], [45, 120.1], [8, 100], [8, 130], [8, 112], [8, 130], [6, 124], [4, 135])));
  const box = path(line([0, 120], [45, 120.1], [8, 130], [8, 110], [8, 130], [8, 110], [7, 122], [4, 136]));
  assert.ok(hits("rectangle", box).some((s) => s.dir === 1)); assert.ok(hits("rectangle", flip(box)).some((s) => s.dir === -1));
  const wide = path(line([0, 120], [45, 120.1], [8, 128], [8, 114], [8, 136], [8, 106], [8, 122], [8, 150]));
  assert.ok(hits("broadening-formation", wide).some((s) => s.dir === 1));
  const dia = path(line([0, 80], [45, 118], [6, 128], [7, 116], [8, 140], [10, 110], [8, 128], [7, 114], [6, 124], [6, 106]));
  assert.ok(hits("diamond-top", dia).some((s) => s.dir === -1));
});
test("course setups", () => {
  const base = path(line([0, 120], [45, 120.1], [8, 110], [8, 118], [6, 112]));
  const p = base.at(-1).c, push = [k(p, p + 1, p - 1, p + 0.8), k(p + 0.8, p + 10, p + 0.6, p + 9.8), k(p + 9.8, p + 12, p + 6, p + 11)];
  const back = [k(p + 11, p + 11.2, p + 5, p + 7)];
  assert.ok(hits("fair-value-gap", [...base, ...push, ...back]).some((s) => s.dir === 1));
  assert.ok(hits("fair-value-gap", flip([...base, ...push, ...back])).some((s) => s.dir === -1));
  const ob = [...base, ...push, k(p + 11, p + 11.2, p - 0.8, p + 1)]; assert.ok(hits("order-block", ob).some((s) => s.dir === 1));
  const sw = path(line([0, 150], [45, 130], [8, 120], [10, 132], [8, 121]));
  assert.ok(hits("liquidity-sweep", [...sw, k(121, 123, 118, 122)]).some((s) => s.dir === 1));
  const re = path(line([0, 100], [45, 110], [8, 122], [10, 112], [9, 127], [3, 124.5], [2, 123.2], [1, 124.5]));
  assert.ok(hits("breakout-retest", re).some((s) => s.dir === 1));
  assert.ok(hits("rsi-30-70", path(line([0, 200], [70, 130], [10, 150]))).some((s) => s.dir === 1));
  assert.ok(hits("ma-cross-50-200", path(line([0, 300], [220, 100], [150, 250]))).some((s) => s.dir === 1));
});
test("no look-ahead: later candles never change an earlier signal", () => {
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const c = []; let p = 1000;
  for (let i = 0; i < 6000; i++) { const o = p; let h = o, l = o; for (let j = 0; j < 12; j++) { p += (rnd() - 0.5) * 6; h = Math.max(h, p); l = Math.min(l, p); } c.push(k(o, h, l, p)); }
  for (const id of [...PATTERNS, ...SETUPS].map((q) => q.id)) {
    const cut = 3500, full = hits(id, c).filter((x) => x.i < cut).map((x) => x.i);
    assert.deepEqual(hits(id, c.slice(0, cut)).map((x) => x.i), full, id);
  }
});
test("following a trade", () => {
  const flat = Array.from({ length: 60 }, () => k(100, 101, 99, 100)), a = atrSeries(flat); // ATR 2, so 96 and 104
  const with1 = (x) => { const c = flat.slice(); c[25] = x; return follow(c, 20, 1, a); };
  assert.equal(with1(k(100, 104, 99, 100)).outcome, "worked");
  assert.equal(with1(k(100, 101, 96, 100)).outcome, "failed");
  assert.equal(with1(k(100, 105, 95, 100)).outcome, "failed");
  assert.equal(follow(flat, 20, 1, a).outcome, "unclear");
  assert.equal(follow(flat, 20, 1, a).exitIndex, 50);
  assert.equal(follow(flat, 45, 1, a), null);
});
test("statistics", () => {
  assert.ok(Math.abs(binomialP(5, 10, 0.5) - 1) < 1e-6); assert.ok(Math.abs(binomialP(0, 10, 0.5) - 2 / 1024) < 1e-9);
  const [lo, hi] = wilson(50, 100); assert.ok(Math.abs(lo - 0.4038) < 1e-3 && Math.abs(hi - 0.5962) < 1e-3);
  assert.deepEqual(holm([0.01, 0.04, 0.03]).map((x) => +x.toFixed(4)), [0.03, 0.06, 0.06]);
});
