import type { Locale } from "@/lib/contracts";
import block from "./block";
import calm from "./calm";
import candle from "./candle";
import coins from "./coins";
import crowd from "./crowd";
import dots from "./dots";
import diary from "./diary";
import five from "./five";
import first from "./first";
import frames from "./frames";
import gauge from "./gauge";
import hole from "./hole";
import keys from "./keys";
import leave from "./leave";
import levels from "./levels";
import leverage from "./leverage";
import money from "./money";
import month from "./month";
import names from "./names";
import orders from "./orders";
import type { Story, StoryProps } from "./parts";
import pile from "./pile";
import plan from "./plan";
import proof from "./proof";
import ruler from "./ruler";
import setup from "./setup";
import shapes from "./shapes";
import sheet from "./sheet";
import signal from "./signal";
import size from "./size";
import storm from "./storm";
import temper from "./temper";
import trend from "./trend";

/** Lessons told as a story. All others use the pictures in lib/ui/boards. */
const stories: Record<string, (locale: Locale, p: StoryProps) => Story> = {
  "what-is-crypto-trading": first,
  "coins-tokens-and-stablecoins": coins,
  "exchanges-wallets-and-keys": keys,
  "orders-and-costs": orders,
  "money-rules-first": money,
  "set-up-your-chart": setup,
  "reading-candles": candle,
  "candlestick-patterns": shapes,
  timeframes: frames,
  volume: crowd,
  "support-and-resistance": levels,
  trends: trend,
  trendlines: ruler,
  "market-structure": dots,
  "moving-averages": calm,
  "entries-stops-targets": plan,
  "risk-and-position-size": size,
  "trading-psychology": temper,
  "follow-a-signal": signal,
  "chart-patterns": names,
  "breakouts-and-retests": leave,
  indicators: gauge,
  liquidity: pile,
  "order-blocks": block,
  "fair-value-gaps": hole,
  "bitcoin-and-altcoins": five,
  "news-and-big-moves": storm,
  "backtest-and-practice": proof,
  "keep-a-journal": diary,
  "trading-plan": sheet,
  "thirty-day-practice": month,
  "leverage-and-liquidation": leverage,
};

export const getStory = (slug: string, locale: Locale, p: StoryProps): Story | null => stories[slug]?.(locale, p) ?? null;
