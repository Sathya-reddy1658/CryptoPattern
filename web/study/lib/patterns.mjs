// The detectors. Each one matches a row in RULES.md.
// x = { c: candles, atr, highs, lows }. Returns null, or { dir, points } when candle i completes the pattern.
import { trendAt, negate, swingHighs, atrSeries } from "./core.mjs";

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
];

/** All signals of one pattern, before the no-overlap rule. */
export function findAll(p, x, mx, warmup) {
  const use = p.mirror ? mx : x, out = [];
  for (let i = warmup; i < x.c.length; i++) {
    const s = p.detect(use, i);
    if (s) out.push({ i, dir: p.mirror ? -s.dir : s.dir, points: s.points, line: s.line == null ? null : p.mirror ? -s.line : s.line });
  }
  return out;
}
