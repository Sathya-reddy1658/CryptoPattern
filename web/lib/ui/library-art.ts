import "server-only";
import type { Locale } from "@/lib/contracts";
import type { Art, Board } from "./board-types";
import { getBoard } from "./boards";
import { proHook } from "./boards/pro";
import { shapeChart } from "./cases";
import type { SceneOf } from "./scene-types";
import { wordScene } from "./word-scenes";

type Hook = Board["hook"];
type T = (en: string, hi: string) => string;
type Chart = SceneOf<"chart">["chart"];
const say = (locale: Locale): T => (en, hi) => (locale === "en" ? en : hi);

/** Words that a lesson already explains in a picture: [lesson, "hook" or which panel]. */
const FROM_BOARD: Record<string, [lesson: string, panel: number | "hook"]> = {
  atr: ["indicators", 3],
  backtesting: ["backtest-and-practice", 0],
  "bid-ask-spread": ["what-is-crypto-trading", 1],
  "break-of-structure": ["market-structure", 0],
  "breakeven-stop": ["entries-stops-targets", 1],
  breakout: ["breakouts-and-retests", 0],
  "candle-body-and-wick": ["reading-candles", 0],
  candlestick: ["reading-candles", "hook"],
  drawdown: ["risk-and-position-size", 3],
  "equal-highs-and-lows": ["liquidity", 0],
  "fair-value-gap": ["fair-value-gaps", 0],
  leverage: ["leverage-and-liquidation", "hook"],
  liquidation: ["leverage-and-liquidation", 2],
  "liquidity-sweep": ["liquidity", 1],
  liquidity: ["liquidity", "hook"],
  margin: ["leverage-and-liquidation", 3],
  "market-cap": ["coins-tokens-and-stablecoins", 1],
  "moving-average": ["moving-averages", 1],
  "order-block": ["order-blocks", 0],
  "order-book": ["what-is-crypto-trading", 1],
  "position-size": ["risk-and-position-size", 0],
  "private-key-and-seed-phrase": ["exchanges-wallets-and-keys", 2],
  retest: ["breakouts-and-retests", 1],
  rsi: ["indicators", 1],
  slippage: ["what-is-crypto-trading", 2],
  "smart-money-concepts": ["order-blocks", 1],
  timeframe: ["timeframes", 3],
  "top-down-analysis": ["timeframes", 2],
  trendline: ["trendlines", 0],
  "volume-spike": ["volume", "hook"],
  volume: ["volume", 0],
  "win-rate": ["backtest-and-practice", "hook"],
};

function fromBoard(lesson: string, panel: number | "hook", locale: Locale): Hook {
  const board = getBoard(lesson, locale)!;
  const { art, alt, hand, tag } = panel === "hook" ? board.hook : board.panels[panel];
  return { art, alt, hand, tag };
}

/** A chart that arrives in three steps. Lines and words come with the candle they belong to. */
export function stepped(chart: Chart): Art {
  const all = chart.candles.length;
  const upto = [Math.ceil(all * 0.45), Math.ceil(all * 0.75), all];
  const beat = (i: number) => Math.max(0, upto.findIndex((n) => i < n));
  // A nameless level only held the scale of the older chart.
  const levels = chart.levels?.filter((l) => l.label.trim());
  return {
    kit: "chart",
    chart: { ...chart, levels },
    upto,
    showAt: { levels: levels?.map((l) => beat(l.from ?? 0)), zones: chart.zones?.map((z) => beat(z.from)), marks: chart.marks?.map((m) => beat(m.at)), lines: chart.lines?.map((l) => beat(Math.min(all - 1, l.to[0]))) },
  };
}

const own: Record<string, (t: T, locale: Locale) => Hook> = {
  "funding-rate": (t) => ({
    art: {
      kit: "stacks",
      top: 450,
      stacks: [
        { name: t("One payment", "Ek payment"), ink: "plain", at: [5] },
        { name: t("One day", "Ek din"), ink: "gold", at: [15] },
        { name: t("Thirty days", "Tees din"), ink: "down", at: [450] },
      ],
    },
    alt: t("Holding ₹50,000 of futures at a funding rate of 0.01% every 8 hours: ₹5 for one payment, ₹15 a day, ₹450 in thirty days.", "₹50,000 ke futures, har 8 ghante 0.01% funding: ek payment ₹5, ek din ₹15, tees din ₹450."),
    tag: t("Example: ₹50,000 at 0.01% every 8 hours", "Example: ₹50,000, har 8 ghante 0.01%"),
  }),
  "open-interest": (t) => ({
    art: {
      kit: "sheet",
      title: t("Contracts still open: 100", "Abhi khule contracts: 100"),
      rows: [
        { left: t("Two new traders join", "Do naye trader aaye"), right: "+1", ink: "up" },
        { left: t("One hands it to another", "Ek ne doosre ko diya"), right: "0" },
        { left: t("Two leave", "Do nikle"), right: "−1", ink: "down" },
      ],
      total: { name: t("Still open", "Abhi khule"), at: ["100"] },
    },
    alt: t("Open interest starts at 100. Two new traders join: 101. One hands the contract to another: still 101. Two leave: 100 again.", "Open interest 100 se shuru. Do naye trader aaye: 101. Ek ne doosre ko diya: phir bhi 101. Do nikle: wapas 100."),
    tag: "Example",
  }),
  "tds-on-crypto": (t) => ({
    art: {
      kit: "stacks",
      top: 50_000,
      stacks: [
        { name: t("You sell a coin", "Aap coin bechte ho"), ink: "gold", at: [50_000] },
        { name: t("1% TDS held back", "1% TDS kata"), ink: "down", at: [500] },
      ],
    },
    alt: t("You sell ₹50,000 of a coin on an Indian exchange. 1% TDS, ₹500, is held back.", "Aap Indian exchange par ₹50,000 ka coin bechte ho. 1% TDS, yaani ₹500, kat jaata hai."),
    tag: "Example",
  }),
  "perpetual-futures": (_, locale) => proHook("perpetuals-and-funding", locale)!,
};

/** The picture that opens a word. */
export function wordHook(slug: string, locale: Locale): Hook {
  const t = say(locale);
  const board = FROM_BOARD[slug];
  if (board) return fromBoard(...board, locale);
  if (own[slug]) return own[slug](t, locale);
  const scene = wordScene(slug, locale);
  if (scene?.kind === "pair") {
    const [left, right] = scene.charts.map((c) => ({ name: c.name, chart: { ...c.chart, levels: c.chart.levels?.filter((l) => l.label.trim()) } }));
    const drag = t("Drag the line", "Line kheencho");
    return { art: { kit: "swipe", left, right, drag }, alt: `${left.name}: ${left.chart.alt} ${right.name}: ${right.chart.alt}`, tag: left.chart.tag, hand: drag };
  }
  const chart = scene?.kind === "chart" ? scene.chart : shapeChart("bull-flag", "Bull flag", locale);
  return { art: stepped(chart), alt: chart.alt, tag: chart.tag };
}

const GUIDES: Record<string, { word?: string; board?: [string, number | "hook"]; shape?: [slug: string, name: string] }> = {
  "we-tested-45-patterns": { board: ["chart-patterns", 5] },
  "altcoin-checklist": { word: "market-cap" },
  "beginner-mistakes": { word: "drawdown" },
  "candlestick-cheat-sheet": { shape: ["morning-star", "Morning star"] },
  "chart-pattern-cheat-sheet": { shape: ["head-and-shoulders", "Head and shoulders"] },
  "choosing-a-crypto-exchange": { board: ["exchanges-wallets-and-keys", 1] },
  "crypto-tax-india": { word: "tds-on-crypto" },
  "day-trading-vs-swing-trading": { word: "timeframe" },
  "how-to-read-a-signal": { board: ["follow-a-signal", 3] },
  "how-we-test-patterns": { word: "backtesting" },
  "managing-an-open-trade": { word: "trailing-stop" },
  "start-crypto-trading-india": { word: "candlestick" },
  "trade-with-a-day-job": { board: ["set-up-your-chart", 2] },
  "trading-costs": { board: ["orders-and-costs", 3] },
  "trading-journal": { board: ["keep-a-journal", 2] },
  "when-not-to-trade": { word: "sideways-market" },
  "fake-signal-groups": { board: ["money-rules-first", 2] },
};
const guideOwn: Record<string, (t: T) => Hook> = {
  "check-a-crypto-app": (t) => ({
    art: {
      kit: "sheet",
      title: t("Before you deposit", "Paisa daalne se pehle"),
      rows: [{ left: t("Where did it come from?", "Kahan se aaya?") }, { left: t("Who made it?", "Kisne banaya?") }, { left: t("What does it ask for?", "Kya maangta hai?") }, { left: t("Does money come back out?", "Paisa wapas nikalta hai?"), ink: "gold" }],
    },
    alt: t("Four checks before you put money into a crypto app: where it came from, who made it, what it asks for, and whether money comes back out.", "Crypto app mein paisa daalne se pehle chaar check: kahan se aaya, kisne banaya, kya maangta hai, aur paisa wapas nikalta hai ya nahi."),
  }),
  "what-to-do-if-cheated": (t) => ({
    art: { kit: "road", stops: [{ name: t("Call 1930", "1930 par call"), say: t("first", "sabse pehle"), ink: "gold" }, { name: t("Your bank", "Aapka bank") }, { name: t("Evidence", "Saboot") }, { name: t("Cybercrime portal", "Cybercrime portal") }] },
    alt: t("The order after a scam: call 1930 first, then the bank, the evidence and the cybercrime portal.", "Thagi ke baad ka order: pehle 1930 par call, phir bank, saboot aur cybercrime portal."),
  }),
};

/** The picture that opens a guide. */
export function guideHook(slug: string, locale: Locale): Hook {
  if (guideOwn[slug]) return guideOwn[slug](say(locale));
  const g = GUIDES[slug] ?? { shape: ["bull-flag", "Bull flag"] as [string, string] };
  if (g.board) return fromBoard(...g.board, locale);
  if (g.word) return wordHook(g.word, locale);
  const chart = shapeChart(...g.shape!, locale);
  return { art: stepped(chart), alt: chart.alt, tag: chart.tag };
}
