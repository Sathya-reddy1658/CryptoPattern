// The detectors. Each one matches a row in RULES.md.
// x = { c: candles, atr, highs, lows }. Returns null, or { dir, points } when candle i completes the pattern.
import { trendAt, negate, swingHighs, atrSeries, mean } from "./core.mjs";

const body = (k) => Math.abs(k.c - k.o);
const range = (k) => k.h - k.l;
const upper = (k) => k.h - Math.max(k.o, k.c);
const lower = (k) => Math.min(k.o, k.c) - k.l;
const green = (k) => k.c > k.o;
const red = (k) => k.c < k.o;

export function context(c) {
  const n = negate(c);
  return { c, atr: atrSeries(c), highs: swingHighs(c), lows: swingHighs(n) };
}
export function mirrorContext(x) {
  return { c: negate(x.c), atr: x.atr, highs: x.lows, lows: x.highs };
}

const hammerShape = (k, a) => range(k) >= a && body(k) > 0.05 * range(k)
  && lower(k) >= 2 * body(k) && upper(k) <= 0.1 * range(k);

const hammer = ({ c, atr }, i) =>
  trendAt(c, i - 1) === -1 && hammerShape(c[i], atr[i - 1]) ? { dir: 1, points: [i] } : null;
const hangingMan = ({ c, atr }, i) =>
  trendAt(c, i - 1) === 1 && hammerShape(c[i], atr[i - 1]) ? { dir: -1, points: [i] } : null;

const bullishEngulfing = ({ c, atr }, i) => {
  const a = atr[i - 2], p = c[i - 1], k = c[i];
  return trendAt(c, i - 2) === -1 && red(p) && green(k) && k.o <= p.c + 0.05 * a && k.c > p.o
    && body(k) >= 0.5 * a ? { dir: 1, points: [i - 1, i] } : null;
};

const doji = ({ c, atr }, i) => {
  const t = trendAt(c, i - 1), k = c[i];
  return t !== 0 && range(k) > 0 && range(k) >= 0.5 * atr[i - 1] && body(k) <= 0.05 * range(k)
    ? { dir: -t, points: [i] } : null;
};

const morningStar = ({ c, atr }, i) => {
  const [k1, k2, k3] = [c[i - 2], c[i - 1], c[i]], a = atr[i - 3];
  return trendAt(c, i - 3) === -1 && red(k1) && body(k1) >= 0.6 * a && body(k2) <= 0.3 * body(k1)
    && green(k3) && k3.c > (k1.o + k1.c) / 2 ? { dir: 1, points: [i - 2, i - 1, i] } : null;
};

const threeWhiteSoldiers = ({ c, atr }, i) => {
  const ks = [c[i - 2], c[i - 1], c[i]], a = atr[i - 3];
  return trendAt(c, i - 3) === -1 && ks.every((k) => green(k) && body(k) >= 0.5 * a && upper(k) <= 0.3 * range(k))
    && ks[1].c > ks[0].c && ks[2].c > ks[1].c ? { dir: 1, points: [i - 2, i - 1, i] } : null;
};

/** The last n swing points already confirmed at candle i, oldest first. */
function lastSwings(list, i, n) {
  let hi = list.length;
  let lo = 0;
  while (lo < hi) { const m = (lo + hi) >> 1; if (list[m] + 5 <= i) lo = m + 1; else hi = m; }
  return lo >= n ? list.slice(lo - n, lo) : null;
}
const maxHigh = (c, a, b) => { let m = -Infinity; for (let j = a; j <= b; j++) m = Math.max(m, c[j].h); return m; };
const minLowIndex = (c, a, b) => { let m = a; for (let j = a; j <= b; j++) if (c[j].l < c[m].l) m = j; return m; };

const doubleBottom = ({ c, atr, lows }, i) => {
  const s = lastSwings(lows, i, 2);
  if (!s) return null;
  const [p, q] = s, a = atr[i - 1], gap = q - p;
  if (gap < 10 || gap > 60 || i - q > 30 || p < 20) return null;
  if (Math.abs(c[p].l - c[q].l) > 0.5 * a || !(c[p].c < c[p - 20].c)) return null;
  const neck = maxHigh(c, p + 1, q - 1);
  if (neck - (c[p].l + c[q].l) / 2 < 2 * a || !(c[i].c > neck)) return null;
  for (let j = q; j < i; j++) if (c[j].c > neck) return null;
  return { dir: 1, points: [p, q, i], line: neck };
};

const headAndShoulders = ({ c, atr, highs }, i) => {
  const s = lastSwings(highs, i, 3);
  if (!s) return null;
  const [ls, h, rs] = s, a = atr[i - 1];
  if (rs - ls < 15 || rs - ls > 100 || i - rs > 30) return null;
  if (c[h].h < Math.max(c[ls].h, c[rs].h) + a || Math.abs(c[ls].h - c[rs].h) > a) return null;
  const n1 = minLowIndex(c, ls + 1, h - 1), n2 = minLowIndex(c, h + 1, rs - 1);
  const neck = (j) => c[n1].l + (c[n2].l - c[n1].l) * (j - n1) / (n2 - n1);
  if (!(c[i].c < neck(i))) return null;
  for (let j = rs; j < i; j++) if (c[j].c < neck(j)) return null;
  return { dir: -1, points: [ls, n1, h, n2, rs, i], line: neck(i) };
};

const slope = (c, a, b) => {
  const n = b - a + 1, mx = (n - 1) / 2; let my = 0, num = 0, den = 0;
  for (let j = a; j <= b; j++) my += c[j].c / n;
  for (let j = a; j <= b; j++) { num += (j - a - mx) * (c[j].c - my); den += (j - a - mx) ** 2; }
  return num / den;
};

const bullFlag = ({ c, atr }, i) => {
  const a = atr[i - 1];
  for (let len = 5; len <= 20; len++) {           // flag = candles top+1 .. i-1
    const top = i - 1 - len;
    if (top < 10) return null;
    const high = c[top].h;
    const from = minLowIndex(c, top - 10, top - 1), rise = high - c[from].l;
    if (rise < 4 * a || maxHigh(c, from, top) > high) continue;
    const flagHigh = maxHigh(c, top + 1, i - 1);
    const flagLow = c[minLowIndex(c, top + 1, i - 1)].l;
    if (flagHigh > high || high - flagLow > rise / 2) continue;
    if (slope(c, top + 1, i - 1) > 0 || !(c[i].c > flagHigh)) continue;
    // Closes inside the flag cannot be above its own highest high, so this is the first close above it.
    return { dir: 1, points: [from, top, i], line: flagHigh };
  }
  return null;
};

function lastFour({ highs, lows }, i) {
  const hs = lastSwings(highs, i, 2), ls = lastSwings(lows, i, 2);
  if (!hs || !ls) return null;
  const all = [...hs, ...ls], first = Math.min(...all), last = Math.max(...all);
  return last - first >= 15 && last - first <= 60 && i - last <= 30 ? { hs, ls, last } : null;
}

const ascendingTriangle = (x, i) => {
  const f = lastFour(x, i);
  if (!f) return null;
  const { c, atr } = x, a = atr[i - 1], [h1, h2] = f.hs, [l1, l2] = f.ls;
  if (Math.abs(c[h1].h - c[h2].h) > 0.5 * a || c[l2].l - c[l1].l < 0.5 * a) return null;
  const top = Math.max(c[h1].h, c[h2].h);
  if (!(c[i].c > top)) return null;
  for (let j = f.last; j < i; j++) if (c[j].c > top) return null;
  return { dir: 1, points: [h1, h2, l1, l2, i], line: top };
};

const symmetricalTriangle = (x, i) => {
  const f = lastFour(x, i);
  if (!f) return null;
  const { c, atr } = x, a = atr[i - 1], [h1, h2] = f.hs, [l1, l2] = f.ls;
  if (c[h1].h - c[h2].h < 0.5 * a || c[l2].l - c[l1].l < 0.5 * a) return null;
  const up = (j) => c[h1].h + (c[h2].h - c[h1].h) * (j - h1) / (h2 - h1);
  const dn = (j) => c[l1].l + (c[l2].l - c[l1].l) * (j - l1) / (l2 - l1);
  if (up(i) <= dn(i)) return null;
  const side = (j) => c[j].c > up(j) ? 1 : c[j].c < dn(j) ? -1 : 0;
  const dir = side(i);
  if (dir === 0) return null;
  for (let j = f.last; j < i; j++) if (side(j) !== 0) return null;
  return { dir, points: [h1, h2, l1, l2, i], line: dir > 0 ? up(i) : dn(i) };
};

// ---------- Round 2: 30 more patterns ----------
const flipCandle = (k) => ({ o: -k.o, h: -k.l, l: -k.h, c: -k.c });
const inside = (k, p) => Math.max(k.o, k.c) <= Math.max(p.o, p.c) && Math.min(k.o, k.c) >= Math.min(p.o, p.c);

const dragonfly = ({ c, atr }, i) => {
  const k = c[i];
  return trendAt(c, i - 1) === -1 && range(k) > 0 && range(k) >= 0.5 * atr[i - 1] && body(k) <= 0.05 * range(k) && upper(k) <= 0.1 * range(k)
    ? { dir: 1, points: [i] } : null;
};
const longLegged = ({ c, atr }, i) => {
  const t = trendAt(c, i - 1), k = c[i];
  return t !== 0 && range(k) >= 1.5 * atr[i - 1] && body(k) <= 0.05 * range(k) && upper(k) >= 0.35 * range(k) && lower(k) >= 0.35 * range(k)
    ? { dir: -t, points: [i] } : null;
};
const spinningTop = ({ c, atr }, i) => {
  const t = trendAt(c, i - 1), k = c[i], r = range(k);
  return t !== 0 && r > 0 && r >= 0.5 * atr[i - 1] && body(k) > 0.05 * r && body(k) <= 0.3 * r && upper(k) >= 0.25 * r && lower(k) >= 0.25 * r
    ? { dir: -t, points: [i] } : null;
};
const invertedHammer = ({ c, atr }, i) =>
  trendAt(c, i - 1) === -1 && hammerShape(flipCandle(c[i]), atr[i - 1]) ? { dir: 1, points: [i] } : null;
const marubozu = ({ c, atr }, i) =>
  green(c[i]) && body(c[i]) >= atr[i - 1] && body(c[i]) >= 0.9 * range(c[i]) ? { dir: 1, points: [i] } : null;
const harami = ({ c, atr }, i) => {
  const p = c[i - 1], k = c[i];
  return trendAt(c, i - 2) === -1 && red(p) && body(p) >= 0.6 * atr[i - 2] && green(k) && inside(k, p) && body(k) <= 0.5 * body(p)
    ? { dir: 1, points: [i - 1, i] } : null;
};
const piercing = ({ c, atr }, i) => {
  const a = atr[i - 2], p = c[i - 1], k = c[i];
  return trendAt(c, i - 2) === -1 && red(p) && body(p) >= 0.6 * a && green(k) && k.o <= p.c + 0.05 * a && k.c > (p.o + p.c) / 2 && k.c <= p.o
    ? { dir: 1, points: [i - 1, i] } : null;
};
const tweezer = ({ c, atr }, i) => {
  const a = atr[i - 2], p = c[i - 1], k = c[i];
  return trendAt(c, i - 2) === -1 && red(p) && green(k) && range(p) >= 0.5 * a && range(k) >= 0.5 * a && Math.abs(p.l - k.l) <= 0.05 * a
    ? { dir: 1, points: [i - 1, i] } : null;
};

const tripleBottom = ({ c, atr, lows }, i) => {
  const s = lastSwings(lows, i, 3);
  if (!s) return null;
  const [p, q, t] = s, a = atr[i - 1], ls = s.map((j) => c[j].l);
  if (q - p < 8 || t - q < 8 || t - p > 120 || i - t > 30 || p < 20) return null;
  if (Math.max(...ls) - Math.min(...ls) > 0.75 * a || !(c[p].c < c[p - 20].c)) return null;
  const neck = maxHigh(c, p + 1, t - 1);
  if (neck - mean(ls) < 2 * a || !(c[i].c > neck)) return null;
  for (let j = t; j < i; j++) if (c[j].c > neck) return null;
  return { dir: 1, points: [p, q, t, i], line: neck };
};

/** Straight-line slope of any value over candles a..b. */
const fit = (c, a, b, f) => slope(c.slice(a, b + 1).map((k) => ({ c: f(k) })), 0, b - a);
const pennant = ({ c, atr }, i) => {
  const a = atr[i - 1];
  for (let len = 5; len <= 20; len++) {
    const top = i - 1 - len;
    if (top < 10) return null;
    const high = c[top].h, from = minLowIndex(c, top - 10, top - 1), rise = high - c[from].l;
    if (rise < 4 * a || maxHigh(c, from, top) > high) continue;
    const penHigh = maxHigh(c, top + 1, i - 1), penLow = c[minLowIndex(c, top + 1, i - 1)].l;
    if (penHigh > high || high - penLow > rise / 2 || !(c[i].c > penHigh)) continue;
    if (fit(c, top + 1, i - 1, (k) => k.h) >= 0 || fit(c, top + 1, i - 1, (k) => k.l) <= 0) continue;
    return { dir: 1, points: [from, top, i], line: penHigh };
  }
  return null;
};

/** Two lines through the last two swing highs and lows. ok() decides the shape; the first close outside gives the direction. */
const channel = (ok, need = 0) => (x, i) => {
  const f = lastFour(x, i);
  if (!f) return null;
  const { c, atr } = x, a = atr[i - 1], [h1, h2] = f.hs, [l1, l2] = f.ls;
  const dh = c[h2].h - c[h1].h, dl = c[l2].l - c[l1].l, sh = dh / (h2 - h1), sl = dl / (l2 - l1);
  const up = (j) => c[h1].h + sh * (j - h1), dn = (j) => c[l1].l + sl * (j - l1);
  if (up(i) <= dn(i) || !ok({ dh, dl, sh, sl, a, height: up(f.last) - dn(f.last) })) return null;
  const side = (j) => c[j].c > up(j) ? 1 : c[j].c < dn(j) ? -1 : 0, dir = side(i);
  if (dir === 0 || (need && dir !== need)) return null;
  for (let j = f.last; j < i; j++) if (side(j) !== 0) return null;
  return { dir, points: [h1, h2, l1, l2, i], line: dir > 0 ? up(i) : dn(i) };
};
const fallingWedge = channel(({ dh, dl, sh, sl, a }) => dh <= -0.5 * a && dl <= -0.25 * a && sh < sl, 1);
const rectangle = channel(({ dh, dl, a, height }) => Math.abs(dh) <= 0.5 * a && Math.abs(dl) <= 0.5 * a && height >= 2 * a);
const broadening = channel(({ dh, dl, a }) => dh >= 0.5 * a && dl <= -0.5 * a);

const cupAndHandle = ({ c, atr, highs }, i) => {
  const q = lastSwings(highs, i, 1)?.[0], a = atr[i - 1];
  if (q == null || i - q < 6 || i - q > 30) return null;
  for (let n = highs.lastIndexOf(q) - 1; n >= 0 && q - highs[n] <= 150; n--) {
    const p = highs[n], width = q - p;
    if (width < 30 || Math.abs(c[p].h - c[q].h) > a) continue;
    const rim = Math.max(c[p].h, c[q].h);
    if (maxHigh(c, p + 1, q - 1) > rim) return null;
    const b = minLowIndex(c, p + 1, q - 1), depth = rim - c[b].l;
    if (depth < 3 * a || b - p < 0.25 * width || q - b < 0.25 * width) continue;
    const mid = c.slice(p + Math.round(width / 4), q - Math.round(width / 4) + 1);
    if (mid.filter((k) => k.c < rim - depth / 2).length < (2 / 3) * mid.length) continue;
    if (rim - c[minLowIndex(c, q + 1, i - 1)].l > depth / 2 || !(c[i].c > rim)) return null;
    for (let j = q; j < i; j++) if (c[j].c > rim) return null;
    return { dir: 1, points: [p, b, q, i], line: rim };
  }
  return null;
};

const roundingBottom = ({ c, atr }, i) => {
  const a = atr[i - 1];
  for (const len of [40, 60, 80]) {
    const s = i - len;
    if (s < 0) return null;
    let rim = -Infinity;
    for (let j = s; j < s + 5; j++) rim = Math.max(rim, c[j].c);
    if (!(c[i].c > rim)) continue;
    let ok = true;
    for (let j = s + 5; j < i && ok; j++) if (c[j].c > rim) ok = false;
    if (!ok) continue;
    // Least-squares curve y = A + B u + C v, with u and v at right angles to each other, so each term is simple.
    const m = (len - 1) / 2, y = c.slice(s, i).map((k) => k.c), avg = mean(y), w = mean(y.map((_, j) => (j - m) ** 2));
    let uy = 0, uu = 0, vy = 0, vv = 0, tot = 0;
    y.forEach((v, j) => { const u = j - m, q = u * u - w; uy += u * v; uu += u * u; vy += q * v; vv += q * q; tot += (v - avg) ** 2; });
    const B = uy / uu, C = vy / vv, r2 = (B * uy + C * vy) / tot, low = m - B / (2 * C);
    if (C <= 0 || r2 < 0.8 || low < len / 3 || low > (2 * len) / 3 || C * m * m < 3 * a) continue;
    return { dir: 1, points: [s, s + Math.round(low), i], line: rim };
  }
  return null;
};

const diamondTop = ({ c, atr, highs, lows }, i) => {
  const hs = lastSwings(highs, i, 3), ls = lastSwings(lows, i, 3), a = atr[i - 1];
  if (!hs || !ls) return null;
  const all = [...hs, ...ls], first = Math.min(...all), last = Math.max(...all);
  if (last - first < 20 || last - first > 100 || i - last > 30 || first < 20 || !(c[first].c > c[first - 20].c)) return null;
  const [h1, h2, h3] = hs.map((j) => c[j].h), [l1, l2, l3] = ls.map((j) => c[j].l);
  if (h2 < Math.max(h1, h3) + 0.5 * a || l2 > Math.min(l1, l3) - 0.5 * a) return null;
  const dn = (j) => l2 + (l3 - l2) * (j - ls[1]) / (ls[2] - ls[1]);
  if (!(c[i].c < dn(i))) return null;
  for (let j = last; j < i; j++) if (c[j].c < dn(j)) return null;
  return { dir: -1, points: [...hs, ...ls, i], line: dn(i) };
};

// ---------- Setups taught in the course ----------
const memo = (f) => { const m = new WeakMap(); return (c) => { if (!m.has(c)) m.set(c, f(c)); return m.get(c); }; };
const sma = (n) => memo((c) => { const out = new Array(c.length).fill(NaN); let s = 0; c.forEach((k, i) => { s += k.c; if (i >= n) s -= c[i - n].c; if (i >= n - 1) out[i] = s / n; }); return out; });
const sma50 = sma(50), sma200 = sma(200);
const rsi = memo((c) => {
  const out = new Array(c.length).fill(NaN); let g = 0, l = 0;
  for (let i = 1; i < c.length; i++) {
    const d = c[i].c - c[i - 1].c, up = Math.max(d, 0), dn = Math.max(-d, 0);
    if (i <= 14) { g += up / 14; l += dn / 14; } else { g = (g * 13 + up) / 14; l = (l * 13 + dn) / 14; }
    if (i >= 14) out[i] = g + l === 0 ? 50 : (100 * g) / (g + l);
  }
  return out;
});

const gapAt = (c, atr, j) => {                       // candles j-2, j-1, j
  const lo = c[j - 2].h, hi = c[j].l, m = c[j - 1];
  return hi - lo >= 0.5 * atr[j - 3] && green(m) && body(m) >= atr[j - 3] ? { lo, hi } : null;
};
const fairValueGap = ({ c, atr }, i) => {
  for (let j = i - 1; j >= Math.max(20, i - 30); j--) {
    const g = gapAt(c, atr, j);
    if (!g || c[i].l > g.hi || c[i].c < g.lo) continue;
    let first = true;
    for (let k = j + 1; k < i && first; k++) if (c[k].l <= g.hi) first = false;
    if (first) return { dir: 1, points: [j - 2, j - 1, j, i], line: g.hi };
  }
  return null;
};
const orderBlock = ({ c, atr, highs }, i) => {
  for (let b = i - 2; b >= Math.max(20, i - 60); b--) {  // b = the last red candle before the push
    if (!red(c[b]) || !green(c[b + 1])) continue;
    const swing = lastSwings(highs, b, 1)?.[0], zone = c[b];
    if (swing == null) continue;
    let e = -1;
    for (let j = b + 1; j <= Math.min(b + 5, i - 1); j++) if (c[j].c - zone.l >= 3 * atr[b - 1] && c[j].c > c[swing].h) { e = j; break; }
    if (e < 0 || c[i].l > zone.h || c[i].c < zone.l) continue;
    let first = true;
    for (let k = e + 1; k < i && first; k++) if (c[k].l <= zone.h) first = false;
    if (first) return { dir: 1, points: [b, e, i], line: zone.h };
  }
  return null;
};
const liquiditySweep = ({ c, lows }, i) => {
  const p = lastSwings(lows, i, 1)?.[0];
  if (p == null || i - p > 60 || !(c[i].l < c[p].l && c[i].c > c[p].l)) return null;
  for (let j = p + 1; j < i; j++) if (c[j].l < c[p].l) return null;
  return { dir: 1, points: [p, i], line: c[p].l };
};
const breakoutRetest = ({ c, atr, highs }, i) => {
  for (let b = i - 1; b >= Math.max(20, i - 20); b--) {  // b = the breakout candle
    const p = lastSwings(highs, b, 1)?.[0];
    if (p == null || b - p > 60) continue;
    const level = c[p].h, near = (j) => c[j].l <= level + 0.25 * atr[b - 1];
    if (!(c[b].c > level) || !near(i) || !(c[i].c > level)) continue;
    let ok = true;
    for (let j = p + 1; j < b && ok; j++) if (c[j].c > level) ok = false;
    for (let j = b + 1; j < i && ok; j++) if (c[j].c <= level || near(j)) ok = false;
    if (ok) return { dir: 1, points: [p, b, i], line: level };
  }
  return null;
};
const rsiTurn = ({ c }, i) => rsi(c)[i - 1] < 30 && rsi(c)[i] >= 30 ? { dir: 1, points: [i] } : null;
const maCross = ({ c }, i) => sma50(c)[i - 1] <= sma200(c)[i - 1] && sma50(c)[i] > sma200(c)[i] ? { dir: 1, points: [i] } : null;
export const facts = { gapAt };

const P = (id, name, kind, direction, detect, mirror = false) => ({ id, name, kind, direction, detect, mirror });
export const PATTERNS = [
  P("hammer", "Hammer", "candlestick", "bullish", hammer),
  P("hanging-man", "Hanging man", "candlestick", "bearish", hangingMan),
  P("shooting-star", "Shooting star", "candlestick", "bearish", hammer, true),
  P("bullish-engulfing", "Bullish engulfing", "candlestick", "bullish", bullishEngulfing),
  P("bearish-engulfing", "Bearish engulfing", "candlestick", "bearish", bullishEngulfing, true),
  P("doji", "Doji", "candlestick", "neutral", doji),
  P("morning-star", "Morning star", "candlestick", "bullish", morningStar),
  P("evening-star", "Evening star", "candlestick", "bearish", morningStar, true),
  P("three-white-soldiers", "Three white soldiers", "candlestick", "bullish", threeWhiteSoldiers),
  P("double-bottom", "Double bottom", "chart", "bullish", doubleBottom),
  P("double-top", "Double top", "chart", "bearish", doubleBottom, true),
  P("head-and-shoulders", "Head and shoulders", "chart", "bearish", headAndShoulders),
  P("bull-flag", "Bull flag", "chart", "bullish", bullFlag),
  P("ascending-triangle", "Ascending triangle", "chart", "bullish", ascendingTriangle),
  P("symmetrical-triangle", "Symmetrical triangle", "chart", "neutral", symmetricalTriangle),
  // Round 2
  P("dragonfly-doji", "Dragonfly doji", "candlestick", "bullish", dragonfly),
  P("gravestone-doji", "Gravestone doji", "candlestick", "bearish", dragonfly, true),
  P("long-legged-doji", "Long-legged doji", "candlestick", "neutral", longLegged),
  P("spinning-top", "Spinning top", "candlestick", "neutral", spinningTop),
  P("inverted-hammer", "Inverted hammer", "candlestick", "bullish", invertedHammer),
  { ...P("bullish-marubozu", "Bullish marubozu", "candlestick", "bullish", marubozu), anyTrend: true },
  { ...P("bearish-marubozu", "Bearish marubozu", "candlestick", "bearish", marubozu, true), anyTrend: true },
  P("bullish-harami", "Bullish harami", "candlestick", "bullish", harami),
  P("bearish-harami", "Bearish harami", "candlestick", "bearish", harami, true),
  P("piercing-line", "Piercing line", "candlestick", "bullish", piercing),
  P("dark-cloud-cover", "Dark cloud cover", "candlestick", "bearish", piercing, true),
  P("tweezer-bottom", "Tweezer bottom", "candlestick", "bullish", tweezer),
  P("tweezer-top", "Tweezer top", "candlestick", "bearish", tweezer, true),
  P("three-black-crows", "Three black crows", "candlestick", "bearish", threeWhiteSoldiers, true),
  P("inverse-head-and-shoulders", "Inverse head and shoulders", "chart", "bullish", headAndShoulders, true),
  P("triple-bottom", "Triple bottom", "chart", "bullish", tripleBottom),
  P("triple-top", "Triple top", "chart", "bearish", tripleBottom, true),
  P("descending-triangle", "Descending triangle", "chart", "bearish", ascendingTriangle, true),
  P("bear-flag", "Bear flag", "chart", "bearish", bullFlag, true),
  P("bullish-pennant", "Bullish pennant", "chart", "bullish", pennant),
  P("bearish-pennant", "Bearish pennant", "chart", "bearish", pennant, true),
  P("falling-wedge", "Falling wedge", "chart", "bullish", fallingWedge),
  P("rising-wedge", "Rising wedge", "chart", "bearish", fallingWedge, true),
  P("cup-and-handle", "Cup and handle", "chart", "bullish", cupAndHandle),
  P("inverse-cup-and-handle", "Inverse cup and handle", "chart", "bearish", cupAndHandle, true),
  P("rounding-bottom", "Rounding bottom", "chart", "bullish", roundingBottom),
  P("rounding-top", "Rounding top", "chart", "bearish", roundingBottom, true),
  P("rectangle", "Rectangle", "chart", "neutral", rectangle),
  P("broadening-formation", "Broadening formation", "chart", "neutral", broadening),
  P("diamond-top", "Diamond top", "chart", "bearish", diamondTop),
];

/** Setups from the course. Each is tested both ways up. */
const S = (id, name, detect) => ({ ...P(id, name, "setup", "neutral", detect), both: true });
export const SETUPS = [
  S("fair-value-gap", "Fair value gap, first return", fairValueGap),
  S("order-block", "Order block, first return", orderBlock),
  S("liquidity-sweep", "Liquidity sweep", liquiditySweep),
  S("breakout-retest", "Breakout and retest", breakoutRetest),
  S("rsi-30-70", "RSI back from 30 or 70", rsiTurn),
  S("ma-cross-50-200", "50 and 200 average cross", maCross),
];

/** All signals of one pattern, before the no-overlap rule. */
export function findAll(p, x, mx, warmup) {
  if (p.both) return [false, true].flatMap((mirror) => findAll({ ...p, both: false, mirror }, x, mx, warmup)).sort((a, b) => a.i - b.i || a.dir - b.dir);
  const use = p.mirror ? mx : x, out = [];
  for (let i = warmup; i < x.c.length; i++) {
    const s = p.detect(use, i);
    if (s) out.push({ i, dir: p.mirror ? -s.dir : s.dir, points: s.points, line: s.line == null ? null : p.mirror ? -s.line : s.line });
  }
  return out;
}
