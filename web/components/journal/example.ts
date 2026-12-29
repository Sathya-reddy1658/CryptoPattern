import type { JournalGroup, JournalMistake, JournalTrade } from "@/lib/contracts";
import { seeded } from "@/lib/ui/random";
import { keysOf, type View } from "./words";

const SETUPS = [
  ["Bull flag", 0.009],
  ["Retest", 0.006],
  ["Breakout", -0.002],
  ["Order block", -0.003],
] as const;
const MISTAKES: [JournalMistake, number, number][] = [
  ["revenge-trade", 0.14, -0.026],
  ["entered-late", 0.27, -0.012],
  ["no-stop", 0.35, -0.019],
  ["closed-early", 0.45, -0.001],
];

/** 72 made-up trades. Always shown with the Example label. The same on every visit. */
export function exampleTrades(): JournalTrade[] {
  const rand = seeded(12);
  return Array.from({ length: 72 }, (_, i) => {
    const setup = SETUPS[Math.floor(rand() * 4)];
    const dice = rand();
    const mistake = MISTAKES.find(([, upTo]) => dice < upTo);
    const hour = Math.floor(rand() * 24);
    const late = hour >= 20 || hour < 4 ? -0.009 : 0.003;
    const result = Math.round((setup[1] + (mistake?.[2] ?? 0.006) + late + (rand() - 0.5) * 0.036) * 1e4) / 1e4;
    const openedAt = new Date(Date.UTC(2026, 8, 1, hour) + i * 86_400_000 * 1.6 - 5.5 * 3_600_000).toISOString();
    return {
      id: `example-${i}`, market: "BTC/USDT", direction: "long", openedAt, closedAt: openedAt, entry: "100", exit: "100", stop: null, amount: 10000, fees: null,
      setup: setup[0], mistakes: mistake ? [mistake[0]] : [], note: null, signalId: null, paper: false, result, resultAmount: Math.round(result * 10000), resultR: null, createdAt: openedAt, updatedAt: openedAt,
    };
  });
}

/** The same sums the server makes for real trades. Only used for the example. */
export function exampleGroups(trades: JournalTrade[], view: View): JournalGroup[] {
  const groups = new Map<string | null, JournalTrade[]>();
  for (const t of trades) for (const k of keysOf(t, view)) groups.set(k, [...(groups.get(k) ?? []), t]);
  return [...groups].map(([key, list]) => ({
    key: view === "bySetup" ? list[0].setup : key,
    trades: list.length,
    wins: list.filter((t) => t.result! > 0).length,
    averageResult: list.reduce((n, t) => n + t.result!, 0) / list.length,
    totalAmount: list.reduce((n, t) => n + t.resultAmount!, 0),
    averageR: null,
  }));
}
