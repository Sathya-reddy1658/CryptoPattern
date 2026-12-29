import "server-only";
import type { ChartData } from "@/components/chart/live-chart";
import type { Locale } from "@/lib/contracts";
import facts from "@/study/lesson-facts.json";
import { shapeChart } from "./cases";
import { percent } from "./i18n";
import { lessonScenes } from "./scenes";
import type { Scene } from "./scene-types";
import { walkThrough } from "./walk";

/** Words that share a picture with a lesson: [lesson, which picture]. */
const FROM_LESSON: Record<string, [string, number]> = {
  backtesting: ["backtest-and-practice", 0],
  "breakeven-stop": ["entries-stops-targets", 1],
  breakout: ["breakouts-and-retests", 0],
  "candle-body-and-wick": ["reading-candles", 0],
  candlestick: ["reading-candles", 1],
  drawdown: ["risk-and-position-size", 2],
  "equal-highs-and-lows": ["liquidity", 0],
  "fair-value-gap": ["fair-value-gaps", 0],
  leverage: ["leverage-and-liquidation", 3],
  liquidation: ["leverage-and-liquidation", 1],
  "liquidity-sweep": ["liquidity", 2],
  liquidity: ["liquidity", 0],
  margin: ["leverage-and-liquidation", 0],
  "moving-average": ["indicators", 0],
  "order-block": ["order-blocks", 0],
  "position-size": ["risk-and-position-size", 0],
  retest: ["breakouts-and-retests", 1],
  rsi: ["indicators", 1],
  "smart-money-concepts": ["order-blocks", 1],
  timeframe: ["timeframes", 2],
  "top-down-analysis": ["timeframes", 2],
  trendline: ["trendlines", 0],
  "volume-spike": ["volume", 1],
  volume: ["volume", 0],
  "win-rate": ["entries-stops-targets", 2],
};

/** One picture for every word in the glossary. */
export function wordScene(slug: string, locale: Locale): Scene | null {
  const shared = FROM_LESSON[slug];
  if (shared) return lessonScenes(shared[0], locale)[shared[1]] ?? null;
  const t = (en: string, hi: string) => (locale === "en" ? en : hi);
  const tag = t("Example", "Example");
  const chart = (alt: string, c: Omit<ChartData, "alt" | "tag">): Scene => ({ kind: "chart", chart: { ...c, alt, tag } });
  const bars = (title: string, rows: [string, number, string, "up" | "down" | "gold" | "room" | "plain"][]): Scene => ({ kind: "bars", title, rows: rows.map(([label, value, show, tone]) => ({ label, value, show, tone })), note: tag });
  const lines = (title: string, items: string[]): Scene => ({ kind: "lines", title, lines: items });
  const E = t("Entry", "Entry");
  const S = t("Stop", "Stop");
  const T = t("Target", "Target");
  const btc = facts.BTCUSDT.medianRange;
  const eth = facts.ETHUSDT.medianRange;

  const own: Record<string, () => Scene> = {
    atr: () => ({
      kind: "bars",
      title: t("A normal 4-hour candle, low to high, since 2017", "Normal 4-hour candle, low se high, 2017 se"),
      rows: [
        { label: "Bitcoin", value: btc["4h"], show: percent(btc["4h"], 1), tone: "gold" },
        { label: "Ethereum", value: eth["4h"], show: percent(eth["4h"], 1), tone: "room" },
      ],
    }),
    "bid-ask-spread": () => chart(t("The best buyer and the best seller, with a gap between.", "Sabse achha buyer aur seller, beech mein gap."), { candles: walkThrough([100, 100.4, 99.7, 100.2, 100], 5, 41), levels: [{ price: 100.1, label: t("Seller ₹100.10", "Seller ₹100.10"), tone: "down" }, { price: 99.9, label: t("Buyer ₹99.90", "Buyer ₹99.90"), tone: "up" }] }),
    "bollinger-bands": () =>
      chart(t("Bands squeeze together, then open when price moves.", "Bands paas aate hain, phir price chalte hi khulte hain."), {
        candles: walkThrough([100, 104, 99, 101.5, 100.4, 101.2, 112], 5, 42),
        lines: [
          { from: [0, 108], to: [22, 103], tone: "room" },
          { from: [22, 103], to: [29, 114], tone: "room" },
          { from: [0, 95], to: [22, 99], tone: "room" },
          { from: [22, 99], to: [29, 94], tone: "room" },
        ],
      }),
    "bull-and-bear-market": () => chart(t("A long climb, then a long slide.", "Lambi chadhai, phir lambi giraawat."), { candles: walkThrough([40, 62, 55, 100, 82, 88, 50, 58, 32], 4, 43), marks: [{ at: 8, text: "Bull" }, { at: 27, text: "Bear" }] }),
    "break-of-structure": () => chart(t("In a rising market a candle closes above the last swing high at ₹120. That close is a break of structure.", "Chadhte market mein ek candle ₹120 ke aakhri swing high ke upar band hoti hai. Yahi break of structure hai."), { candles: walkThrough([100, 120, 110, 122], 6, 43), levels: [{ price: 120, label: t("Last high ₹120", "Aakhri high ₹120"), tone: "gold", from: 5 }], marks: [{ at: 17, text: "BOS" }] }),
    "change-of-character": () => chart(t("The first lower low after a rising market.", "Chadhte market ke baad pehla lower low."), { candles: walkThrough([100, 108, 104, 114, 109, 112, 105], 5, 44), levels: [{ price: 109, label: t("Last low", "Aakhri low"), tone: "gold", from: 19 }], marks: [{ at: 29, text: "CHoCH", below: true }] }),
    confluence: () => chart(t("A zone and a trendline meet at the same place.", "Zone aur trendline ek hi jagah milte hain."), { candles: walkThrough([100, 108, 103, 112, 106.5, 114], 5, 45), zones: [{ low: 105, high: 107.5, from: 4, tone: "gold" }], lines: [{ from: [0, 99], to: [24, 107], tone: "room" }], marks: [{ at: 19, text: t("Both agree", "Dono sahmat"), below: true }] }),
    divergence: () => chart(t("Price makes a higher high while momentum gets weaker.", "Price naya high banata hai, taakat kam hoti hai."), { candles: walkThrough([100, 112, 105, 115, 108], 6, 46), marks: [{ at: 5, text: "RSI 74" }, { at: 17, text: "RSI 61" }], lines: [{ from: [5, 113], to: [17, 116], tone: "gold" }] }),
    entry: () => chart(t("The price where the trade begins.", "Jahan trade shuru hota hai."), { candles: walkThrough([104, 98, 101, 99, 107], 5, 47), levels: [{ price: 101, label: `${E} ₹101`, tone: "gold", from: 15 }] }),
    "fake-breakout": () => chart(t("Price closes above the level and falls straight back.", "Price level ke upar close hota hai aur seedha gir jaata hai."), { candles: walkThrough([95, 100, 96.5, 102.4, 98, 93], 5, 48), levels: [{ price: 100.4, label: "Level", tone: "gold", from: 3 }], marks: [{ at: 14, text: t("Trap", "Jaal") }] }),
    "fibonacci-retracement": () => chart(t("After a climb, common pullback levels are marked.", "Chadhai ke baad pullback ke aam levels."), { candles: walkThrough([100, 120, 110, 124], 7, 49), levels: [{ price: 112.4, label: "38.2%", tone: "room", from: 6 }, { price: 110, label: "50%", tone: "gold", from: 6 }, { price: 107.6, label: "61.8%", tone: "room", from: 6 }] }),
    "funding-rate": () => bars(t("Holding ₹50,000 of futures at 0.01% every 8 hours", "₹50,000 futures, har 8 ghante 0.01%"), [[t("One payment", "Ek payment"), 5, "₹5", "gold"], [t("One day", "Ek din"), 15, "₹15", "gold"], [t("Thirty days", "Tees din"), 450, "₹450", "down"]]),
    "higher-high-and-higher-low": () => chart(t("Each peak and each valley is higher.", "Har peak aur har valley upar."), { candles: walkThrough([100, 108, 103, 114, 109, 120], 5, 50), marks: [{ at: 4, text: "HH" }, { at: 9, text: "HL", below: true }, { at: 14, text: "HH" }, { at: 19, text: "HL", below: true }, { at: 24, text: "HH" }] }),
    "lower-high-and-lower-low": () => chart(t("Each peak and each valley is lower.", "Har peak aur har valley neeche."), { candles: walkThrough([120, 109, 114, 103, 108, 97], 5, 51), marks: [{ at: 4, text: "LL", below: true }, { at: 9, text: "LH" }, { at: 14, text: "LL", below: true }, { at: 19, text: "LH" }, { at: 24, text: "LL", below: true }] }),
    "long-and-short": () => ({
      kind: "pair",
      charts: [
        { name: "Long", chart: { candles: walkThrough([100, 98, 104, 102, 110], 5, 52), levels: [{ price: 110, label: T, tone: "up", from: 5 }, { price: 98.5, label: E, tone: "gold", from: 5 }, { price: 95, label: S, tone: "down", from: 5 }], alt: t("A long earns when price rises.", "Long tab kamaata hai jab price chadhe."), tag } },
        { name: "Short", chart: { candles: walkThrough([100, 102, 96, 98, 90], 5, 53), levels: [{ price: 105, label: S, tone: "down", from: 5 }, { price: 101.5, label: E, tone: "gold", from: 5 }, { price: 90, label: T, tone: "up", from: 5 }], alt: t("A short earns when price falls.", "Short tab kamaata hai jab price gire."), tag } },
      ],
    }),
    macd: () => chart(t("Two averages of price, one quick and one slow, crossing.", "Price ke do average, ek tez aur ek dheema, cross karte hue."), { candles: walkThrough([110, 100, 104, 116], 7, 54), lines: [{ from: [2, 109], to: [10, 102], tone: "gold" }, { from: [10, 102], to: [20, 114], tone: "gold" }, { from: [2, 110.5], to: [12, 105], tone: "room" }, { from: [12, 105], to: [20, 109], tone: "room" }] }),
    "market-cap": () => bars(t("Price × coins = market cap", "Price × coins = market cap"), [[t("₹1 coin, 1,000 crore coins", "₹1 ka coin, 1,000 crore coins"), 1000, "₹1,000 crore", "gold"], [t("₹1,000 coin, 10 lakh coins", "₹1,000 ka coin, 10 lakh coins"), 100, "₹100 crore", "room"]]),
    "market-order-vs-limit-order": () => chart(t("A market order fills now. A limit order waits at your price.", "Market order abhi bharta hai. Limit order aapke price par wait karta hai."), { candles: walkThrough([102, 104, 101, 98, 105], 5, 55), levels: [{ price: 102, label: "Market", tone: "gold", from: 0 }, { price: 98.4, label: "Limit", tone: "room", from: 0 }] }),
    "open-interest": () => bars(t("Contracts still open", "Abhi khule contracts"), [[t("Two new traders join: +1", "Do naye trader aaye: +1"), 101, "101", "up"], [t("One passes it to another: 0", "Ek ne doosre ko diya: 0"), 101, "101", "plain"], [t("Two leave: -1", "Do nikle: -1"), 100, "100", "down"]]),
    "order-book": () => bars(t("Orders waiting around ₹100", "₹100 ke aas-paas ruke orders"), [[t("Sell at ₹102", "Sell ₹102"), 80, "80", "down"], [t("Sell at ₹101", "Sell ₹101"), 35, "35", "down"], [t("Buy at ₹99", "Buy ₹99"), 50, "50", "up"], [t("Buy at ₹98", "Buy ₹98"), 95, "95", "up"]]),
    "overbought-and-oversold": () => chart(t("RSI is over 70 and price keeps climbing.", "RSI 70 ke upar, phir bhi price chadhta hai."), { candles: walkThrough([100, 110, 107, 118, 115, 127], 5, 56), marks: [{ at: 4, text: "RSI 72" }, { at: 14, text: "RSI 76" }, { at: 24, text: "RSI 78" }] }),
    "perpetual-futures": () => lines(t("Spot or futures? Tick what is true for you", "Spot ya futures? Jo sach hai us par tick"), [t("I own the coin", "Coin mera hai"), t("I pay no funding", "Main funding nahi deta"), t("Nobody can close it for me", "Koi mera trade band nahi kar sakta"), t("I can wait as long as I like", "Jitna chaahun ruk sakta hoon")]),
    "private-key-and-seed-phrase": () => lines(t("Your seed phrase, checked", "Aapka seed phrase, check"), [t("It is on paper, not in a photo", "Kaagaz par hai, photo mein nahi"), t("I never typed it into a website", "Kabhi website mein nahi daala"), t("Nobody has ever asked me for it and got it", "Kisi ko kabhi nahi diya"), t("There is a second copy somewhere safe", "Doosri copy surakshit jagah hai")]),
    pullback: () => chart(t("A climb, a small step back, then more climb.", "Chadhai, chhota kadam peeche, phir chadhai."), { candles: walkThrough([100, 112, 107, 119], 6, 57), marks: [{ at: 11, text: "Pullback", below: true }] }),
    "resistance-level": () => chart(t("Price turns down at the same ceiling three times.", "Price ek hi ceiling se teen baar mudta hai."), { candles: walkThrough([100, 110, 103, 109.6, 102, 110.2, 105], 5, 58), zones: [{ low: 109, high: 111, from: 3, tone: "down", label: "Resistance" }] }),
    "support-level": () => chart(t("Price turns up at the same floor three times.", "Price ek hi floor se teen baar uthta hai."), { candles: walkThrough([110, 100, 107, 100.4, 108, 99.8, 106], 5, 59), zones: [{ low: 98.8, high: 101, from: 3, tone: "up", label: "Support" }] }),
    "risk-reward-ratio": () => chart(t("One step of risk below, two steps of reward above.", "Neeche ek kadam risk, upar do kadam reward."), { candles: walkThrough([103, 99, 101, 100, 110], 5, 60), levels: [{ price: 110, label: "+₹10", tone: "up", from: 15 }, { price: 100, label: `${E} ₹100`, tone: "gold", from: 15 }, { price: 95, label: "−₹5", tone: "down", from: 15 }] }),
    "role-reversal": () => chart(t("An old ceiling is touched from above and holds.", "Purani ceiling upar se chhui gayi aur tik gayi."), { candles: walkThrough([94, 100, 96, 106, 100.6, 111], 5, 61), zones: [{ low: 99.2, high: 101, from: 3, tone: "gold" }], marks: [{ at: 4, text: t("Ceiling", "Ceiling") }, { at: 19, text: t("Now a floor", "Ab floor"), below: true }] }),
    "sideways-market": () => chart(t("Price bounces between two walls and goes nowhere.", "Price do deewaron ke beech uchhalta hai, kahin nahi jaata."), { candles: walkThrough([102, 105, 100, 104.8, 100.4, 105, 100.2, 103], 4, 62), zones: [{ low: 104.4, high: 105.8, from: 2, tone: "down" }, { low: 99, high: 100.8, from: 5, tone: "up" }] }),
    slippage: () => bars(t("You pressed buy at ₹100", "Aapne ₹100 par buy dabaya"), [[t("Price you saw", "Price jo dikha"), 100, "₹100.00", "room"], [t("Price you got", "Price jo mila"), 100.6, "₹100.60", "down"]]),
    "spot-trading": () => chart(t("You own the coin through the dip and the climb.", "Giraawat aur chadhai, coin aapka hi hai."), { candles: walkThrough([100, 88, 94, 82, 104], 5, 63), levels: [{ price: 100, label: t("Bought", "Kharida"), tone: "gold" }], marks: [{ at: 14, text: t("Still yours", "Ab bhi aapka"), below: true }] }),
    "stablecoin-usdt": () => ({
      kind: "pair",
      charts: [
        { name: "Bitcoin", chart: { candles: walkThrough([100, 112, 96, 118, 104], 5, 64), alt: t("A normal coin swings.", "Aam coin jhoolta hai."), tag } },
        { name: "USDT", chart: { candles: walkThrough([100, 100.2, 99.9, 100.1, 100], 5, 65), levels: [{ price: 118, label: " ", tone: "plain" }, { price: 90, label: " ", tone: "plain" }], alt: t("A stablecoin tries to stay flat at one dollar.", "Stablecoin ek dollar par seedha rehne ki koshish karta hai."), tag } },
      ],
    }),
    "stop-loss": () => chart(t("Price falls to the stop, the trade ends, price keeps falling.", "Price stop tak girta hai, trade khatam, price aur girta hai."), { candles: walkThrough([100, 103, 99, 95.5, 88], 5, 66), levels: [{ price: 100, label: `${E} ₹100`, tone: "gold" }, { price: 96, label: `${S} ₹96`, tone: "down" }], marks: [{ at: 14, text: t("Out here", "Yahan bahar"), below: true }] }),
    "swing-high-and-swing-low": () => chart(t("Peaks and valleys marked with dots.", "Peaks aur valleys par nishaan."), { candles: walkThrough([100, 110, 103, 113, 105], 6, 67), marks: [{ at: 5, text: "Swing high" }, { at: 11, text: "Swing low", below: true }, { at: 17, text: "Swing high" }] }),
    "take-profit": () => chart(t("Three targets reached one after another.", "Teen target ek ke baad ek."), { candles: walkThrough([100, 98, 104, 102, 108, 106, 114], 4, 68), levels: [{ price: 114, label: "TP3", tone: "up", from: 7 }, { price: 108, label: "TP2", tone: "up", from: 7 }, { price: 104, label: "TP1", tone: "up", from: 7 }, { price: 98.4, label: E, tone: "gold", from: 7 }] }),
    "tds-on-crypto": () => bars(t("You sell ₹50,000 of a coin on an Indian exchange", "Aap Indian exchange par ₹50,000 ka coin bechte ho"), [[t("Sale", "Bikri"), 50_000, "₹50,000", "room"], [t("1% TDS held back", "1% TDS kata"), 500, "₹500", "down"]]),
    "trailing-stop": () => chart(t("The stop follows price up and never goes back down.", "Stop price ke peeche upar jaata hai, neeche kabhi nahi."), { candles: walkThrough([100, 107, 104, 114, 110, 119, 111], 5, 69), lines: [{ from: [0, 96], to: [5, 101], tone: "gold" }, { from: [5, 101], to: [13, 108], tone: "gold" }, { from: [13, 108], to: [25, 113], tone: "gold" }], marks: [{ at: 28, text: t("Out, in profit", "Bahar, profit mein"), below: true }] }),
    "uptrend-and-downtrend": () => ({
      kind: "pair",
      charts: [
        { name: "Uptrend", chart: { candles: walkThrough([100, 108, 104, 114, 109, 120], 5, 70), alt: t("Rising steps.", "Upar jaati seedhi."), tag } },
        { name: "Downtrend", chart: { candles: walkThrough([120, 110, 114, 104, 108, 98], 5, 71), alt: t("Falling steps.", "Neeche jaati seedhi."), tag } },
      ],
    }),
    volatility: () => ({
      kind: "pair",
      charts: [
        { name: t("Quiet", "Shaant"), chart: { candles: walkThrough([100, 101, 99.5, 100.7, 100], 6, 72), levels: [{ price: 112, label: " ", tone: "plain" }, { price: 88, label: " ", tone: "plain" }], alt: t("Small candles.", "Chhoti candles."), tag } },
        { name: t("Wild", "Tez"), chart: { candles: walkThrough([100, 111, 90, 109, 96], 6, 73), levels: [{ price: 112, label: " ", tone: "plain" }, { price: 88, label: " ", tone: "plain" }], alt: t("Huge candles at the same scale.", "Usi scale par badi candles."), tag } },
      ],
    }),
    vwap: () => chart(t("The average price of the day, weighted by volume.", "Din ka average price, volume ke hisaab se."), { candles: walkThrough([100, 106, 101, 108, 103], 6, 74), lines: [{ from: [0, 100], to: [10, 103], tone: "gold" }, { from: [10, 103], to: [23, 104.4], tone: "gold" }], marks: [{ at: 20, text: "VWAP" }] }),
  };
  return own[slug]?.() ?? { kind: "chart", chart: shapeChart("bull-flag", "Bull flag", locale) };
}
