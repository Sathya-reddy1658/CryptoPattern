import type { Locale } from "@/lib/contracts";
import candle from "./candle";
import coins from "./coins";
import crowd from "./crowd";
import dots from "./dots";
import first from "./first";
import frames from "./frames";
import keys from "./keys";
import levels from "./levels";
import leverage from "./leverage";
import money from "./money";
import orders from "./orders";
import type { Story, StoryProps } from "./parts";
import ruler from "./ruler";
import setup from "./setup";
import shapes from "./shapes";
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
  "leverage-and-liquidation": leverage,
};

export const getStory = (slug: string, locale: Locale, p: StoryProps): Story | null => stories[slug]?.(locale, p) ?? null;
