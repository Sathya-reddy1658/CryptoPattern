import { and, eq, gte, isNotNull, lt } from "drizzle-orm";
import { getDb } from "@/db/client";
import { journalTrades } from "@/db/schema";
import type { JournalMistake, WeeklyFix, WeeklyReviewResponse } from "@/lib/contracts";
import { indiaDate } from "../streak";
import { group, groupBy, resultOf, round, sum, type ClosedTrade } from "./result";

const DAY = 86_400_000;
const NEEDED = 10;
const BASIS_DAYS = 90;
const SETUP_NEEDS = 3;

const startOf = (day: string) => new Date(`${day}T00:00:00+05:30`);
const plusDays = (day: string, n: number) => new Date(Date.parse(day) + n * DAY).toISOString().slice(0, 10);
/** Monday of the week this day is in. */
const mondayOf = (day: string) => plusDays(day, -((new Date(day).getUTCDay() + 6) % 7));

interface ReviewTrade extends ClosedTrade {
  closedAt: Date;
  stop: string | null;
  amount: number | null;
  fees: number | null;
}

const average = (list: number[]) => (list.length > 0 ? round(sum(list) / list.length, 6) : null);

function findingsOf(trades: ReviewTrade[]): NonNullable<WeeklyReviewResponse["findings"]> {
  const worked = groupBy(trades.filter((t) => t.setup !== null), (t) => [t.setup])
    .filter((g) => g.trades >= SETUP_NEEDS && g.averageResult > 0)
    .sort((a, b) => b.averageResult - a.averageResult)[0];
  const costliest = groupBy(trades.filter((t) => t.mistakes.length > 0), (t) => t.mistakes)
    .map((g) => ({ ...g, key: g.key as JournalMistake, totalResult: round(g.averageResult * g.trades, 6) }))
    .filter((g) => g.totalResult < 0)
    .sort((a, b) => a.totalResult - b.totalResult)[0];
  const withoutStop = trades.filter((t) => t.stop === null).length;
  const averageWin = average(trades.filter((t) => t.result > 0).map((t) => t.result));
  const averageLoss = average(trades.filter((t) => t.result < 0).map((t) => t.result));
  // Rupee sums use only trades that have both an amount and fees written down.
  const priced = trades.flatMap((t) => (t.resultAmount !== null && t.fees !== null ? [{ fees: t.fees, before: t.resultAmount + t.fees }] : []));
  const fees = priced.length > 0 ? round(sum(priced.map((t) => t.fees)), 2) : null;
  const profit = sum(priced.filter((t) => t.before > 0).map((t) => t.before));
  const feesShare = fees !== null && profit > 0 ? round(fees / profit, 4) : null;

  let fix: WeeklyFix = "keep-going";
  if (withoutStop / trades.length >= 0.3) fix = "use-a-stop";
  else if (costliest) fix = "costliest-mistake";
  else if (averageLoss !== null && -averageLoss > (averageWin ?? 0)) fix = "losses-too-big";
  else if (feesShare !== null && feesShare >= 0.2) fix = "fees-too-high";
  return { worked: worked ?? null, costliestMistake: costliest ?? null, fix, withoutStop, averageWin, averageLoss, fees, feesShare };
}

/** `day` is any day of the week wanted. Real trades only, each in the week it closed in. */
export async function weeklyReview(userId: string, day?: string, now = new Date()): Promise<WeeklyReviewResponse> {
  const thisMonday = mondayOf(indiaDate(now));
  const from = day ? mondayOf(day) : plusDays(thisMonday, -7);
  const next = plusDays(from, 7);
  const basisFrom = plusDays(next, -BASIS_DAYS);
  const rows = await getDb()
    .select()
    .from(journalTrades)
    .where(
      and(
        eq(journalTrades.userId, userId),
        eq(journalTrades.paper, false),
        isNotNull(journalTrades.closedAt),
        gte(journalTrades.closedAt, startOf(basisFrom)),
        lt(journalTrades.closedAt, startOf(next)),
      ),
    )
    .orderBy(journalTrades.closedAt, journalTrades.id);
  const trades = rows.map((r): ReviewTrade => {
    const result = resultOf(r);
    return { ...r, ...result, closedAt: r.closedAt!, result: result.result! };
  });
  const between = (a: string, b: string) => {
    const list = trades.filter((t) => t.closedAt >= startOf(a) && t.closedAt < startOf(b));
    return list.length > 0 ? group(null, list) : null;
  };
  return {
    week: { from, to: plusDays(next, -1), finished: from < thisMonday },
    thisWeek: between(from, next),
    previousWeek: between(plusDays(from, -7), from),
    basis: { from: basisFrom, to: plusDays(next, -1), trades: trades.length, needed: NEEDED },
    findings: trades.length >= NEEDED ? findingsOf(trades) : null,
  };
}
