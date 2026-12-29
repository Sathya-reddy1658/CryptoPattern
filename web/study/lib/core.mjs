// Shared maths for the pattern study. No dependencies.
export const SETTINGS = { atrLen: 14, stopAtr: 2, maxCandles: 30, costs: 0.003, warmup: 60, swing: 5 };

export const negate = (c) => c.map((k) => ({ t: k.t, o: -k.o, h: -k.l, l: -k.h, c: -k.c }));

/** Simple average true range; atr[i] uses candles i-13..i. */
export function atrSeries(c, n = SETTINGS.atrLen) {
  const tr = c.map((k, i) => i === 0 ? k.h - k.l
    : Math.max(k.h - k.l, Math.abs(k.h - c[i - 1].c), Math.abs(k.l - c[i - 1].c)));
  const out = new Array(c.length).fill(NaN);
  for (let i = n; i < c.length; i++) {
    let s = 0;
    for (let j = i - n + 1; j <= i; j++) s += tr[j];
    out[i] = s / n;
  }
  return out;
}

/** 1 rising, -1 falling, 0 neither, judged on the close of candle i. */
export function trendAt(c, i) {
  if (i < 20) return 0;
  let s = 0;
  for (let j = i - 19; j <= i; j++) s += c[j].c;
  const avg = s / 20;
  if (c[i].c > avg && c[i].c > c[i - 10].c) return 1;
  if (c[i].c < avg && c[i].c < c[i - 10].c) return -1;
  return 0;
}

/** Indexes of swing highs. A swing at p is only usable from candle p+5. */
export function swingHighs(c, k = SETTINGS.swing) {
  const out = [];
  for (let p = k; p < c.length - k; p++) {
    let ok = true;
    for (let j = 1; j <= k && ok; j++) if (!(c[p].h > c[p - j].h && c[p].h >= c[p + j].h)) ok = false;
    if (ok) out.push(p);
  }
  return out;
}

/** Follow one test trade. Returns null if the data ends before it is settled. */
export function follow(c, i, dir, atr, mult = SETTINGS.stopAtr, max = SETTINGS.maxCandles) {
  const e = i + 1;
  if (e >= c.length || !(atr[i] > 0)) return null;
  const entry = c[e].o, d = mult * atr[i];
  const target = entry + dir * d, stop = entry - dir * d;
  for (let j = e; j < e + max; j++) {
    if (j >= c.length) return null;
    const hitStop = dir > 0 ? c[j].l <= stop : c[j].h >= stop;
    const hitTarget = dir > 0 ? c[j].h >= target : c[j].l <= target;
    const done = (outcome, exit) => ({ signal: i, entryIndex: e, exitIndex: j, dir, entry, target, stop, exit, outcome, move: dir * (exit / entry - 1) });
    if (hitStop) return done("failed", stop);
    if (hitTarget) return done("worked", target);
    if (j === e + max - 1) return done("unclear", c[j].c);
  }
  return null;
}

export const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;

export function wilson(k, n, z = 1.96) {
  const p = k / n, d = 1 + z * z / n, m = p + z * z / (2 * n);
  const w = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n));
  return [(m - w) / d, (m + w) / d];
}

/** Exact two-sided binomial test: total chance of results no more likely than k. */
export function binomialP(k, n, p) {
  const lf = [0];
  for (let i = 1; i <= n; i++) lf[i] = lf[i - 1] + Math.log(i);
  const lp = (x) => lf[n] - lf[x] - lf[n - x] + x * Math.log(p) + (n - x) * Math.log(1 - p);
  const at = lp(k) + 1e-9;
  let s = 0;
  for (let x = 0; x <= n; x++) if (lp(x) <= at) s += Math.exp(lp(x));
  return Math.min(1, s);
}

export function holm(ps) {
  const order = ps.map((p, i) => [p, i]).sort((a, b) => a[0] - b[0]);
  const out = []; let run = 0;
  order.forEach(([p, i], r) => { run = Math.max(run, Math.min(1, p * (ps.length - r))); out[i] = run; });
  return out;
}
