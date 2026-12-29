import type { JournalGroup, JournalStatsResponse, SignalDirection } from "@/lib/contracts";

export const round = (n: number, digits: number) => {
  const factor = 10 ** digits;
  // "+ 0" turns -0 into 0.
  return Math.round(n * factor) / factor + 0;
};

export interface TradeNumbers {
  direction: SignalDirection;
  entry: string;
  exit: string | null;
  stop: string | null;
  amount: number | null;
  fees: number | null;
}

export function resultOf(t: TradeNumbers) {
  if (t.exit === null) return { result: null, resultAmount: null, resultR: null };
  const entry = Number(t.entry);
  const sign = t.direction === "long" ? 1 : -1;
  const move = ((Number(t.exit) - entry) / entry) * sign;
  const net = move - (t.amount ? (t.fees ?? 0) / t.amount : 0);
  // A stop moved past the entry has no risk to compare with.
  const risk = t.stop === null ? 0 : ((entry - Number(t.stop)) / entry) * sign;
  return {
    result: round(net, 6),
    resultAmount: t.amount === null ? null : round(net * t.amount, 2),
    resultR: risk > 0 ? round(net / risk, 2) : null,
  };
}

export interface ClosedTrade {
  openedAt: Date;
  setup: string | null;
  mistakes: string[];
  result: number;
  resultAmount: number | null;
  resultR: number | null;
}

export const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
const known = (list: (number | null)[]) => list.filter((n) => n !== null);

export function group(key: string | null, trades: ClosedTrade[]): JournalGroup {
  const amounts = known(trades.map((t) => t.resultAmount));
  const rs = known(trades.map((t) => t.resultR));
  return {
    key,
    trades: trades.length,
    wins: trades.filter((t) => t.result > 0).length,
    averageResult: round(sum(trades.map((t) => t.result)) / trades.length, 6),
    totalAmount: amounts.length > 0 ? round(sum(amounts), 2) : null,
    averageR: rs.length > 0 ? round(sum(rs) / rs.length, 2) : null,
  };
}

const INDIA = 5.5 * 3_600_000;
const indiaTime = (d: Date) => new Date(d.getTime() + INDIA);
const weekday = (t: ClosedTrade) => String((indiaTime(t.openedAt).getUTCDay() + 6) % 7);
const hourBlock = (t: ClosedTrade) => String(Math.floor(indiaTime(t.openedAt).getUTCHours() / 4) * 4);

/** Groups keep the order they first appear in. "Bull flag" and "bull flag" are the same setup. */
export function groupBy(trades: ClosedTrade[], keys: (t: ClosedTrade) => (string | null)[]): JournalGroup[] {
  const groups = new Map<string | null, { name: string | null; trades: ClosedTrade[] }>();
  for (const trade of trades)
    for (const name of keys(trade)) {
      const id = name?.toLowerCase() ?? null;
      const found = groups.get(id);
      if (found) found.trades.push(trade);
      else groups.set(id, { name, trades: [trade] });
    }
  return [...groups.values()].map((g) => group(g.name, g.trades));
}
const mostFirst = (a: JournalGroup, b: JournalGroup) => b.trades - a.trades;
const byKey = (a: JournalGroup, b: JournalGroup) => Number(a.key) - Number(b.key);

export function statsOf(trades: ClosedTrade[]): JournalStatsResponse {
  return {
    all: trades.length > 0 ? group(null, trades) : null,
    bySetup: groupBy(trades, (t) => [t.setup]).sort(mostFirst),
    byMistake: groupBy(trades, (t) => (t.mistakes.length > 0 ? t.mistakes : [null])).sort(mostFirst),
    byWeekday: groupBy(trades, (t) => [weekday(t)]).sort(byKey),
    byHour: groupBy(trades, (t) => [hourBlock(t)]).sort(byKey),
  };
}
