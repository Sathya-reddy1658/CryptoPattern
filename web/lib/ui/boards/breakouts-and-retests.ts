import type { Locale } from "@/lib/contracts";
import type { Board } from "../board-types";
import { realCase } from "../cases";
import type { Ohlc } from "../chart";
import { walkThrough } from "../walk";
import { period, tested } from "./tested";

const board = (t: (en: string, hi: string) => string, locale: Locale): Board => {
  // The Hinglish lesson uses the same trade at twice the prices.
  const k = locale === "en" ? 1 : 2;
  const walk = (points: number[], perLeg: number, seed: number) => walkThrough(points.map((p) => p * k), perLeg, seed);
  const candle = (open: number, high: number, low: number, close: number): Ohlc => ({ open: open * k, high: high * k, low: low * k, close: close * k });
  const [chase, back, stop] = [104 * k, 100.5 * k, 97 * k];
  const story = walk([95, 99.4, 96.5, 99.5, 98, 104, 100.5, 109], 5, 25);
  const buy = (at: number, from: number) => ({
    candles: story,
    zones: [{ low: stop, high: at, from, tone: "down" as const, label: `−₹${at - stop}` }],
    levels: [{ price: at, label: `Entry ₹${at}`, tone: "gold" as const, from }, { price: stop, label: `Stop ₹${stop}`, tone: "down" as const, from }],
    alt: "",
  });
  const lost = realCase("breakout-retest", "failed", locale)!.chart;
  return {
    hook: {
      alt: t("Price is stuck under ₹100, then jumps to ₹104. Later it comes back to ₹100.50. Chase or wait: the stop is at ₹97 either way, so the later entry risks half as much per coin.", "Price ₹200 ke neeche atka tha, phir ₹208. Baad mein ₹201 tak lauta. Bhaago ya ruko: stop dono mein ₹194, to baad wali entry mein har coin ka risk aadha."),
      tag: "Example",
      art: {
        kit: "chart",
        upto: [35],
        chart: {
          candles: story,
          zones: [{ low: 99.4 * k, high: 100.4 * k, from: 4, tone: "gold" }],
          levels: [{ price: stop, label: `Stop ₹${stop}`, tone: "down", from: 24 }],
          marks: [{ at: 24, text: t(`Chase ₹${chase}`, `Bhaago ₹${chase}`) }, { at: 29, text: t(`Wait ₹${back}`, `Ruko ₹${back}`), below: true }],
          alt: "",
        },
      },
    },
    panels: [
      {
        part: 0,
        flood: "night",
        term: ["Breakout", t("a candle that closes beyond the zone", "candle jo zone ke bahar band ho")],
        beats: [t("A thin wick goes above the zone and comes back. That is only a poke.", "Patli wick zone ke upar gayi aur laut aayi. Usne bas jhaanka."), t("This candle closes above it. That is a breakout.", "Yeh candle upar band hui. Yeh breakout hai.")],
        alt: t("A zone from ₹99.40 to ₹101. One candle reaches ₹103 but closes back at ₹98.60: a poke. A later candle closes at ₹104, beyond the zone: a breakout.", "₹198.80 se ₹202 ka zone. Ek candle ₹206 tak gayi par ₹197.20 par band: bas jhaanka. Baad ki candle ₹208 par band, zone ke bahar: breakout."),
        tag: "Example",
        art: {
          kit: "chart",
          upto: [15, 16],
          chart: {
            candles: [...walk([92, 99, 95, 98], 4, 24), candle(98, 103, 97.5, 98.6), candle(98.6, 99.6, 97, 98), candle(98, 99.5, 97.6, 99.2), candle(99.2, 104.4, 99, 104)],
            zones: [{ low: 99.4 * k, high: 101 * k, from: 3, tone: "gold" }],
            marks: [{ at: 12, text: t("Poke", "Jhaanka") }, { at: 15, text: t("Close above", "Upar band") }],
            alt: "",
          },
          showAt: { marks: [0, 1] },
        },
      },
      {
        part: 1,
        flood: "gold",
        kind: "try",
        words: "right",
        term: ["Retest", t("price comes back to touch the old level", "price purane level ko chhoone lautta hai")],
        beats: [t(`Same coin, same stop. Chasing risks ₹${chase - stop} per coin, waiting ₹${(back - stop).toFixed(2)}.`, `Coin wahi, stop wahi. Bhaage to har coin par ₹${chase - stop} ka risk, ruke to ₹${back - stop}.`)],
        alt: t("Entry at ₹104 with a stop at ₹97 risks ₹7 per coin, 6.7%. Entry at ₹100.50 with the same stop risks ₹3.50, 3.5%. The catch: some breakouts never come back.", "Entry ₹208, stop ₹194: har coin par ₹14, 6.7%. Entry ₹201, wahi stop: ₹7, 3.5%. Dikkat yeh ki kuch breakout kabhi nahi laut-te."),
        hand: t("Drag the line: chase or wait", "Line kheencho: bhaago ya ruko"),
        tag: "Example",
        art: { kit: "swipe", left: { name: t(`Chase, ₹${chase}`, `Bhaage, ₹${chase}`), chart: buy(chase, 24) }, right: { name: `Retest, ₹${back}`, chart: buy(back, 24) }, drag: t("Compare chasing and waiting", "Bhaagne aur rukne ka farak") },
      },
      {
        part: 2,
        flood: "red",
        kind: "mistake",
        beats: [t("Buying the breakout with no stop. At first it looks real.", "Breakout khareeda, stop nahi lagaya. Shuru mein asli hi lagta hai."), t("Then price walks back inside. Your reason to buy is gone.", "Phir price wapas andar. Khareedne ki wajah khatam."), t(`A stop at ₹${stop}, placed at entry, would have ended it there.`, `Entry ke saath ₹${stop} ka stop hota, to baat wahin khatam.`)],
        alt: t("Price closes above the zone, turns, falls back through it and drops below ₹94. A stop at ₹97, on the other side of the zone, limits the damage.", "Price zone ke upar band hota hai, palat-ta hai, zone se wapas neeche aur ₹188 ke bhi neeche. Zone ke doosri taraf ₹194 ka stop nuksaan rok deta hai."),
        tag: "Example",
        art: {
          kit: "chart",
          upto: [17, 21, 28],
          chart: {
            candles: walk([94.5, 99.2, 96.5, 99.3, 102.8, 100.2, 96, 93.5], 4, 17),
            zones: [{ low: 99.4 * k, high: 101 * k, from: 3, tone: "gold" }],
            levels: [{ price: stop, label: `Stop ₹${stop}`, tone: "down", from: 15 }],
            marks: [{ at: 15, text: t("Closes above", "Upar band") }, { at: 20, text: t("Back inside", "Wapas andar"), below: true }],
            alt: "",
          },
          showAt: { levels: [2], marks: [0, 1] },
        },
      },
      {
        part: 3,
        flood: "room",
        words: "right",
        term: ["Short", t("a trade that earns when price falls", "trade jo price girne par kamaata hai")],
        beats: [t("Bitcoin fell below a level, came back up to it, and closed below again.", "Bitcoin level ke neeche toota, wapas wahin aaya, phir neeche band hua."), t("A short here looked perfect. The stop was hit within eight hours.", "Short yahan perfect lagta tha. Aath ghante mein stop lag gaya.")],
        alt: t("Real Bitcoin candles, 28 September 2026. Short at $83,083, stop at $84,272. Price rose and hit the stop within eight hours. On a ₹20,000 trade that is about ₹346 lost, costs included.", "Asli Bitcoin candles, 28 September 2026. Short $83,083 par, stop $84,272. Price chadha aur aath ghante mein stop laga. ₹20,000 ke trade par kharche ke saath lagbhag ₹346 gaye."),
        tag: lost.tag,
        art: { kit: "chart", upto: [38, 43], chart: lost },
      },
      {
        part: 4,
        flood: "night",
        beats: [t("953 retests. A tidy place for a stop, but no edge on its own.", "953 retest. Stop ki saaf jagah milti hai, akele jeet nahi.")],
        alt: t("953 retests on Bitcoin and Ethereum since 2017. 44.1% worked, 48.1% failed, the rest did neither in time. Random entries worked 45.5% of the time, so there is no clear difference.", "2017 se Bitcoin aur Ethereum ke 953 retest. 44.1% chale, 48.1% fail, baaki ka time khatam. Tukka 45.5% chala, yaani koi saaf fark nahi."),
        tag: period(t),
        art: tested("breakout-retest-4h", t),
      },
    ],
  };
};
export default board;
