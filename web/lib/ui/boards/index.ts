import "server-only";
import type { Locale } from "@/lib/contracts";
import type { Board } from "../board-types";
// level 1
import whatIsCryptoTrading from "./what-is-crypto-trading";
import coinsTokensAndStablecoins from "./coins-tokens-and-stablecoins";
import exchangesWalletsAndKeys from "./exchanges-wallets-and-keys";
import ordersAndCosts from "./orders-and-costs";
import moneyRulesFirst from "./money-rules-first";
import bitcoinAndAltcoins from "./bitcoin-and-altcoins";
import newsAndBigMoves from "./news-and-big-moves";
import backtestAndPractice from "./backtest-and-practice";
import keepAJournal from "./keep-a-journal";
import tradingPlan from "./trading-plan";
import thirtyDayPractice from "./thirty-day-practice";
// levels 2-3
import setUpYourChart from "./set-up-your-chart";
import readingCandles from "./reading-candles";
import candlestickPatterns from "./candlestick-patterns";
import timeframes from "./timeframes";
import volume from "./volume";
import supportAndResistance from "./support-and-resistance";
import trends from "./trends";
import trendlines from "./trendlines";
import marketStructure from "./market-structure";
import movingAverages from "./moving-averages";
// levels 4-6
import entriesStopsTargets from "./entries-stops-targets";
import riskAndPositionSize from "./risk-and-position-size";
import leverageAndLiquidation from "./leverage-and-liquidation";
import tradingPsychology from "./trading-psychology";
import followASignal from "./follow-a-signal";
import chartPatterns from "./chart-patterns";
import breakoutsAndRetests from "./breakouts-and-retests";
import indicators from "./indicators";
import liquidity from "./liquidity";
import orderBlocks from "./order-blocks";
import fairValueGaps from "./fair-value-gaps";

const all: Record<string, (t: (en: string, hi: string) => string, locale: Locale) => Board> = {
  // level 1
  "what-is-crypto-trading": whatIsCryptoTrading,
  "coins-tokens-and-stablecoins": coinsTokensAndStablecoins,
  "exchanges-wallets-and-keys": exchangesWalletsAndKeys,
  "orders-and-costs": ordersAndCosts,
  "money-rules-first": moneyRulesFirst,
  "bitcoin-and-altcoins": bitcoinAndAltcoins,
  "news-and-big-moves": newsAndBigMoves,
  "backtest-and-practice": backtestAndPractice,
  "keep-a-journal": keepAJournal,
  "trading-plan": tradingPlan,
  "thirty-day-practice": thirtyDayPractice,
  // levels 2-3
  "set-up-your-chart": setUpYourChart,
  "reading-candles": readingCandles,
  "candlestick-patterns": candlestickPatterns,
  "timeframes": timeframes,
  "volume": volume,
  "support-and-resistance": supportAndResistance,
  "trends": trends,
  "trendlines": trendlines,
  "market-structure": marketStructure,
  "moving-averages": movingAverages,
  // levels 4-6
  "entries-stops-targets": entriesStopsTargets,
  "risk-and-position-size": riskAndPositionSize,
  "leverage-and-liquidation": leverageAndLiquidation,
  "trading-psychology": tradingPsychology,
  "follow-a-signal": followASignal,
  "chart-patterns": chartPatterns,
  "breakouts-and-retests": breakoutsAndRetests,
  "indicators": indicators,
  "liquidity": liquidity,
  "order-blocks": orderBlocks,
  "fair-value-gaps": fairValueGaps,
};

/** Lessons that are told in pictures. */
export const boardSlugs = Object.keys(all);

/** The infographics of a lesson, or null while it has none. */
export const getBoard = (slug: string, locale: Locale): Board | null => all[slug]?.((en, hi) => (locale === "en" ? en : hi), locale) ?? null;
