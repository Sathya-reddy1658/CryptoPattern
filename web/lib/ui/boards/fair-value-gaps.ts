import gaps from "@/study/gap-facts.json";
import type { Locale } from "@/lib/contracts";
import type { Board } from "../board-types";
import { realCase } from "../cases";
import type { Ohlc } from "../chart";
import { walkThrough } from "../walk";
import { period } from "./tested";

const filled = Math.round(gaps.gaps * gaps.fullyFilled["100"]);

const board = (t: (en: string, hi: string) => string, locale: Locale): Board => {
  // The Hinglish lesson uses the same gap at twice the prices.
  const k = locale === "en" ? 1 : 2;
  const candle = (open: number, high: number, low: number, close: number): Ohlc => ({ open: open * k, high: high * k, low: low * k, close: close * k });
  const walk = (points: number[], perLeg: number, seed: number) => walkThrough(points.map((p) => p * k), perLeg, seed);
  const [low, high] = [100 * k, 103 * k];
  const three = [candle(97, 100, 96, 99), candle(99, 106, 98.6, 105.4), candle(105.4, 108, 103, 107)];
  const run = [...walk([95, 98, 95.5, 97], 3, 5), ...three];
  const hole = (label?: string) => ({ low, high, from: 9, tone: "room" as const, label });
  const lost = realCase("fair-value-gap", "failed", locale)!.chart;
  const side = (points: number[], perLeg: number) => ({ candles: [...run, ...walk(points, perLeg, 18)], zones: [hole("Gap")], levels: [{ price: 94 * k, label: `₹${94 * k}`, tone: "plain" as const }, { price: 117 * k, label: `₹${117 * k}`, tone: "plain" as const }], alt: "" });
  return {
    hook: {
      alt: t(`Every square is one of ${gaps.gaps.toLocaleString("en-IN")} gaps. Within 100 candles 75.7% were filled completely. About one in four was not. Usually is not always.`, `Har khaana ek gap, kul ${gaps.gaps.toLocaleString("en-IN")}. 100 candle ke andar 75.7% poore bhare. Lagbhag har chautha nahi. Aksar aur hamesha ek baat nahi.`),
      tag: period(t),
      art: { kit: "count", total: gaps.gaps, unit: "gaps", sets: [{ name: "100", parts: [{ n: filled, ink: "room", word: t("filled within 100 candles", "100 candle mein bhare") }, { n: gaps.gaps - filled, ink: "down", word: t("not filled", "nahi bhare") }] }] },
    },
    panels: [
      {
        part: 0,
        flood: "night",
        term: ["Fair value gap", t("a price range the market crossed only once, in a hurry", "price ki jagah jahan se market bas ek baar, bhaagte hue guzra")],
        beats: [t(`Candle 1. Note its high: ₹${low}.`, `Candle 1. Iska high note karo: ₹${low}.`), t("Candle 2 runs away.", "Candle 2 bhaag jaati hai."), t(`Candle 3. Its low stays above, at ₹${high}. The space between is the gap.`, `Candle 3. Iska low upar hi raha, ₹${high}. Beech ki khaali jagah gap hai.`)],
        alt: t("Three candles in a row. The high of the first is ₹100, the low of the third is ₹103. The space between them, ₹100 to ₹103, is the gap.", "Lagataar teen candle. Pehli ka high ₹200, teesri ka low ₹206. Beech ki jagah, ₹200 se ₹206, gap hai."),
        tag: "Example",
        art: { kit: "chart", upto: [1, 2, 3], chart: { candles: three, zones: [{ low, high, from: 0, tone: "room", label: "Gap" }], marks: [{ at: 0, text: `High ₹${low}` }, { at: 2, text: `Low ₹${high}`, below: true }], alt: "" }, showAt: { zones: [2], marks: [0, 2] } },
      },
      {
        part: 2,
        flood: "gold",
        kind: "try",
        words: "right",
        beats: [t("Three in four were filled within 100 candles. The fourth is the one you remember.", "100 candle mein chaar mein se teen bhare. Yaad chautha hi rehta hai.")],
        alt: t("Two example charts with the same gap. In one, price returns and passes through the whole gap. In the other it runs on and never returns. In our count 75.7% were completely filled within 100 candles, 41.1% within 10.", "Ek hi gap ke do example chart. Ek mein price lautkar poora gap bharta hai. Doosre mein aage nikal jaata hai aur lautta nahi. Hamari ginti mein 100 candle ke andar 75.7% poore bhare, 10 ke andar 41.1%."),
        hand: t("Drag the line: filled or not", "Line kheencho: bhara ya nahi"),
        tag: "Example",
        art: { kit: "swipe", left: { name: t("Filled", "Bhara"), chart: side([107, 110, 104, 99, 105], 4) }, right: { name: t("Not filled", "Nahi bhara"), chart: side([107, 111, 107.5, 115, 112.5], 4) }, drag: t("Compare filled and not filled", "Bhare aur na bhare gap ka farak") },
      },
      {
        part: 3,
        flood: "green",
        beats: [t("Wait until price comes back into the gap.", "Ruko, jab tak price gap mein na laute."), t("Entry at the top of the gap, stop a little below its bottom.", "Entry gap ke upar wale sire par, stop neeche wale se zara neeche."), t("Target the same distance up. Cancel if a candle closes below the gap.", "Target utni hi doori upar. Candle gap ke neeche band hui to cancel.")],
        alt: t("Price returns to the gap of ₹100 to ₹103. Entry ₹103, stop ₹98.50, target ₹107.50: ₹4.50 per coin either way, about 4.4%. A close below ₹100 cancels the idea.", "Price ₹200 se ₹206 ke gap tak lauta. Entry ₹206, stop ₹197, target ₹215: dono taraf har coin par ₹9, lagbhag 4.4%. ₹200 ke neeche close to cancel."),
        tag: "Example",
        art: {
          kit: "chart",
          upto: [21],
          chart: {
            candles: [...run, ...walk([107, 110.5, 107, 102.9], 3, 7)],
            zones: [hole()],
            levels: [{ price: high, label: `Entry ₹${high}`, tone: "gold", from: 18 }, { price: 98.5 * k, label: `Stop ₹${98.5 * k}`, tone: "down", from: 18 }, { price: 107.5 * k, label: `Target ₹${107.5 * k}`, tone: "up", from: 18 }],
            alt: "",
          },
          showAt: { levels: [1, 1, 2] },
        },
      },
      {
        part: 4,
        flood: "red",
        kind: "mistake",
        words: "right",
        term: ["Short", t("a trade that earns when price falls", "trade jo price girne par kamaata hai")],
        beats: [t("Price came back to the gap, as expected.", "Price gap tak lauta, jaisi umeed thi."), t("It did not bounce. Coming back is common, bouncing is what pays.", "Par palta nahi. Lautna aam hai, paisa palatne mein hai.")],
        alt: t("Real Bitcoin candles, September 2026. Short at $76,186 from a bearish gap, stop at $78,196, hit within three days: about ₹587 on ₹20,000. In 1,330 tested returns 44.4% worked, random entries 45.5%.", "Asli Bitcoin candles, September 2026. Bearish gap se short $76,186 par, stop $78,196, teen din ke andar laga: ₹20,000 par lagbhag ₹587. Test ki 1,330 waapsi mein 44.4% chali, tukka 45.5%."),
        tag: lost.tag,
        art: { kit: "chart", upto: [25, 44], chart: lost },
      },
    ],
  };
};
export default board;
