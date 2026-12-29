import type { PaperAccount, PaperCurvePoint, PaperStats, PaperTrade } from "@/lib/contracts";
import { dec, div, max, min, ONE, sum, text, ZERO } from "./decimal";
import { isActive, PaperProblem, reserveFor } from "./engine";
import { CURVE_POINTS, RECENT, START_BALANCE } from "./rules";

/** Money a trade holds back from new trades. */
const held = (t: PaperTrade) =>
  t.status === "pending" ? reserveFor(t.margin, t.leverage) : t.status === "open" ? dec(t.margin) : ZERO;

export function balances(trades: PaperTrade[], start = START_BALANCE) {
  const balance = dec(start) + sum(trades.map((t) => t.realised));
  const available = max(ZERO, balance - trades.reduce((total, t) => total + held(t), ZERO));
  return { balance: text(balance), available: text(available) };
}

/** Throws if a new order does not fit in the free money. */
export function checkBalance(trades: PaperTrade[], margin: string, leverage: number) {
  if (reserveFor(margin, leverage) > dec(balances(trades).available)) throw new PaperProblem("balance");
}

const cash = (f: PaperTrade["fills"][number]) => dec(f.pnl) - dec(f.fee);

/** Balance after every fill, in market order. Worked out from the fills, so it can never disagree with them. */
export function curveOf(trades: PaperTrade[], startedAt: string, start = START_BALANCE): PaperCurvePoint[] {
  let balance = dec(start);
  const fills = trades.flatMap((t) => t.fills).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  return [{ at: startedAt, balance: start }, ...fills.map((f) => ({ at: f.at, balance: text((balance += cash(f))) }))];
}

/** Keeps the first and last point and the highest and lowest of each stretch, so no fall is hidden. */
export function thin(points: PaperCurvePoint[], most = CURVE_POINTS): PaperCurvePoint[] {
  if (points.length <= most) return points;
  const size = Math.ceil((points.length - 2) / Math.floor((most - 2) / 2));
  const out = [points[0]];
  for (let i = 1; i < points.length - 1; i += size) {
    const part = points.slice(i, Math.min(i + size, points.length - 1));
    const by = [...part].sort((a, b) => Number(a.balance) - Number(b.balance));
    const pair = [by[0], by[by.length - 1]].sort((a, b) => part.indexOf(a) - part.indexOf(b));
    out.push(...(pair[0] === pair[1] ? [pair[0]] : pair));
  }
  return [...out, points[points.length - 1]];
}

/** Result divided by what the first stop would have lost, before fees. Null without a stop. */
export function resultInR(t: PaperTrade): number | null {
  if (t.entry === null || t.firstStop === null) return null;
  const risk = Math.abs(Number(t.entry) - Number(t.firstStop)) * Number(t.qty);
  return risk > 0 ? Number(t.realised) / risk : null;
}

export function statsOf(trades: PaperTrade[], curve: PaperCurvePoint[]): PaperStats {
  const closed = trades.filter((t) => t.status === "closed");
  const results = closed.map((t) => dec(t.realised));
  const wins = results.filter((r) => r > ZERO);
  const losses = results.filter((r) => r < ZERO);
  const average = (list: bigint[]) =>
    list.length ? text(div(list.reduce((a, b) => a + b, ZERO), BigInt(list.length) * ONE)) : null;
  const inR = closed.flatMap((t) => resultInR(t) ?? []);
  let [high, fall] = [0, 0];
  for (const p of curve) {
    const now = Number(p.balance);
    high = Math.max(high, now);
    if (high > 0) fall = Math.max(fall, 1 - now / high);
  }
  return {
    closed: closed.length,
    wins: wins.length,
    losses: losses.length,
    liquidations: closed.filter((t) => t.fills.at(-1)?.kind === "liquidation").length,
    totalResult: text(sum(trades.map((t) => t.realised))),
    totalFees: text(sum(trades.map((t) => t.fees))),
    averageWin: average(wins),
    averageLoss: average(losses),
    best: results.length ? text(results.reduce(max)) : null,
    worst: results.length ? text(results.reduce(min)) : null,
    averageR: inR.length ? inR.reduce((a, b) => a + b, 0) / inR.length : null,
    largestFall: fall,
  };
}

export const endedAt = (t: PaperTrade) => Date.parse(t.closedAt ?? t.createdAt);

/** Everything the screen shows, worked out from the trades alone. */
export function accountOf(trades: PaperTrade[], startedAt: string): PaperAccount {
  const curve = curveOf(trades, startedAt);
  return {
    startBalance: START_BALANCE,
    ...balances(trades),
    startedAt,
    active: trades.filter(isActive).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)),
    recent: trades
      .filter((t) => !isActive(t))
      .sort((a, b) => endedAt(b) - endedAt(a))
      .slice(0, RECENT),
    stats: statsOf(trades, curve),
    curve: thin(curve),
  };
}

/** Profit or loss of the open part at this price, before the closing fee. Never below the money set aside. */
export function openProfit(t: PaperTrade, price: number): number {
  if (t.status !== "open" || t.entry === null) return 0;
  const move = (price - Number(t.entry)) * (t.side === "long" ? 1 : -1);
  return Math.max(-Number(t.margin), move * Number(t.remaining));
}
