import type { FullSignal, ResultsMethod, ResultsRange, ResultsResponse, ResultsTotals } from "@/lib/contracts";
import { readLog } from "./log";
import { FEES_RATE, SPLIT } from "./state";
import { toFullSignal } from "./view";

/** 0.05%: smaller than this is noise, not a win or a loss. */
export const BREAKEVEN_BAND = 0.0005;

const METHOD: ResultsMethod = {
  split: [SPLIT[0] / 100, SPLIT[1] / 100, SPLIT[2] / 100],
  feesRate: Number(FEES_RATE),
  breakevenBand: BREAKEVEN_BAND,
  leverage: 1,
  rules: [
    "Half is closed at TP1 and the stop moves to the entry price.",
    "A quarter is closed at TP2 and the stop moves to TP1. The last quarter is closed at TP3.",
    "0.2% is taken off every trade for entry and exit fees. No leverage. Tax, funding costs and slippage are not included.",
    "A win is a trade that made more than 0.05% after fees, a loss is one that lost more than 0.05%. Anything between is breakeven. Hitting TP1 alone does not make a trade a win.",
    "If a target and the stop were touched so close together that the order cannot be known, the stop is counted.",
    "If the price jumps past the stop, the first price after the jump is used, which makes the loss bigger.",
    "Trades are grouped by the day they finished. Every finished signal is listed, including losses and cancelled ones.",
    "The total adds up each trade as if the same amount of money was used every time. Past results do not predict future ones.",
  ],
};

const average = (list: number[]) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : null);
const tidy = <T extends number | null>(n: T) => (n === null ? n : Number(n.toFixed(6))) as T;

export function totalsOf(trades: FullSignal[], stillOpen: number): ResultsTotals {
  const results = trades.filter((t) => t.status !== "cancelled").map((t) => t.resultAfterFees!);
  const wins = results.filter((r) => r > BREAKEVEN_BAND);
  const losses = results.filter((r) => r < -BREAKEVEN_BAND);
  return {
    count: results.length,
    wins: wins.length,
    losses: losses.length,
    breakeven: results.length - wins.length - losses.length,
    cancelled: trades.length - results.length,
    stillOpen,
    winRate: results.length ? tidy(wins.length / results.length) : null,
    averageWin: tidy(average(wins)),
    averageLoss: tidy(average(losses)),
    averageResult: tidy(average(results)),
    totalResult: tidy(results.reduce((a, b) => a + b, 0)),
  };
}

/** Reads the whole log, not the signals list, so a finished trade cannot be missing. */
export async function getResults(range: ResultsRange, now = Date.now()): Promise<Omit<ResultsResponse, "checkedAt">> {
  const all = [...Map.groupBy(await readLog(), (e) => e.signalId).values()].map(toFullSignal);
  const from = range === "all" ? null : new Date(now - Number(range) * 86_400_000).toISOString();
  const trades = all
    .filter((t) => t.closedAt !== null && (from === null || t.closedAt >= from))
    .sort((a, b) => b.closedAt!.localeCompare(a.closedAt!));
  return {
    range,
    from,
    totals: totalsOf(trades, all.filter((t) => t.closedAt === null).length),
    method: METHOD,
    trades,
    containsExamples: trades.some((t) => t.example),
  };
}
