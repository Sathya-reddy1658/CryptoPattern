import type { ChartData, Tone } from "@/components/chart/live-chart";
import type { Locale } from "@/lib/contracts";
import type { Board } from "../board-types";
import type { Ohlc } from "../chart";
import { walkThrough } from "../walk";

type Line = NonNullable<ChartData["lines"]>[number];
type Point = [candle: number, price: number];
/** The line through two points, drawn on to a later candle. */
const through = (a: Point, b: Point, end: number, tone: Tone): Line => ({ from: a, to: [end, a[1] + ((b[1] - a[1]) / (b[0] - a[0])) * (end - a[0])], tone });
/** Example candles that touch the line with their lows where they should, and nowhere else. */
const resting = (candles: Ohlc[], line: Line, touches: number[], gap = 0.4) =>
  candles.map((c, i) => {
    const at = line.from[1] + ((line.to[1] - line.from[1]) / (line.to[0] - line.from[0])) * (i - line.from[0]);
    return { ...c, low: touches.includes(i) ? at : Math.max(c.low, Math.min(c.open, c.close, at + gap)) };
  });

const board = (t: (en: string, hi: string) => string, locale: Locale): Board => {
  const any = walkThrough([104, 100, 109, 104, 114, 108, 118], 5, 10);
  const [high, low] = [(i: number): Point => [i, any[i].high], (i: number): Point => [i, any[i].low]];
  const opinions = [through(low(4), low(24), 29, "gold"), through(high(9), high(19), 28, "up"), through(high(19), high(24), 28, "down"), through(high(9), high(24), 29, "plain"), through(low(14), low(17), 21, "room")];
  const third = through([4, 99.5], [14, 104.5], 29, "gold");
  const touched = resting(walkThrough([103, 100, 110, 105, 113, 110, 121], 5, 10), third, [4, 14, 24]);
  // Each language works with the numbers of its own lesson: ₹100 and ₹106, or ₹80 and ₹84, twelve days apart.
  const n = locale === "en" ? { a: 100, b: 106, last: 20, line: 110, price: 118, turns: [102, 106, 110, 106.8, 113, 118] } : { a: 80, b: 84, last: 24, line: 88, price: 95, turns: [82, 85, 88, 84.6, 89, 92, 95] };
  const slope = through([0, n.a], [12, n.b], n.last, "gold");
  const first: Ohlc = { open: n.a + 1.2, high: n.turns[0] + 0.3, low: n.a, close: n.turns[0] };
  const daily = resting([first, ...walkThrough(n.turns, 4, 13)], slope, [0, 12]);
  // One long wick at candle 9. The honest line respects it, the bent one runs over it.
  const wick = walkThrough([101, 108, 104.5, 112, 108, 117], 5, 31).map((c, i) => (i === 0 ? { ...c, low: 100.4 } : i === 9 ? { ...c, low: 101.2 } : c));
  return {
    hook: {
      alt: t("The same thirty candles with five straight lines drawn through them. Two point up, one is steep, one is flat and one points down. Every line joins two real highs or lows. A line alone proves nothing.", "Wahi tees candle, aur unpar paanch seedhi line. Do upar, ek bahut khadi, ek flat, ek neeche. Har line do asli high ya low ko jodti hai. Akeli line se kuch saabit nahi hota."),
      tag: "Example",
      art: { kit: "chart", upto: [any.length], chart: { candles: any, lines: opinions, alt: "" } },
    },
    panels: [
      {
        part: 0,
        flood: "room",
        words: "right",
        beats: [t("Two rising lows. You can join them, but it proves nothing yet.", "Do uthte low. Jod sakte ho, par abhi kuch saabit nahi."), t("Price comes back, touches the line and turns. Now others may be watching too.", "Price lauta, line chhoo ke muda. Ab shayad aur log bhi dekh rahe hain.")],
        term: ["Trendline", t("a line under rising lows, or above falling highs", "uthte low ke neeche, ya girte high ke upar ki line")],
        alt: t("A rising price with a straight line under it. It rests on two lows, marked 1 and 2, and then on a third one. Only the third touch tests the line.", "Chadhta price, neeche ek seedhi line. Do low par tiki, 1 aur 2, phir teesre par bhi. Line ki parakh teesri baar hoti hai."),
        tag: "Example",
        art: {
          kit: "chart",
          upto: [20, 30],
          chart: { candles: touched, lines: [{ ...third, to: [19, 107] }, { from: [19, 107], to: third.to, tone: "gold" }], marks: [{ at: 4, text: "1", below: true }, { at: 14, text: "2", below: true }, { at: 24, text: t("3: the test", "3: parakh"), below: true }], alt: "" },
          showAt: { lines: [0, 1], marks: [0, 0, 1] },
        },
      },
      {
        part: 1,
        flood: "gold",
        beats: [
          t("Day 1 low ₹100, day 13 low ₹106. The line climbs ₹0.50 a day.", "Din 1 low ₹80, din 13 low ₹84. Line 3 din mein ₹1 chadhti hai."),
          t("So on day 21 it will be at ₹110. You know that in advance.", "To din 25 par line ₹88 par hogi. Yeh pehle se pata hai."),
          t("Price is ₹118. A \"small dip to the line\" is a fall of nearly 7%.", "Price ₹95 par. \"Bas line tak ka dip\" bhi 7% se zyada ki girawat."),
        ],
        alt: t("Daily candles above a rising line. The line starts at ₹100 on day 1, touches the low of ₹106 on day 13 and reaches ₹110 on day 21. Price stands at ₹118, so the way down to the line is nearly 7%.", "Chadhti line ke upar daily candle. Line din 1 par ₹80, din 13 par ₹84 aur din 25 par ₹88. Price ₹95 par hai, yaani line tak 7% se zyada ki girawat."),
        tag: "Example",
        art: {
          kit: "chart",
          upto: [14, n.last + 1],
          chart: {
            candles: daily,
            lines: [{ from: slope.from, to: [12, n.b], tone: "gold" }, { from: [12, n.b], to: slope.to, tone: "gold" }],
            zones: [{ low: n.line, high: n.price, from: n.last - 2, to: n.last, tone: "down" }],
            marks: [{ at: 0, text: `₹${n.a}`, below: true }, { at: 12, text: `₹${n.b}`, below: true }, { at: n.last, text: t(`Line on day 21: ₹${n.line}`, `Din 25 par line: ₹${n.line}`), below: true }, { at: n.last, text: `₹${n.price}` }],
            alt: "",
          },
          showAt: { lines: [0, 1], zones: [2], marks: [0, 0, 1, 2] },
        },
      },
      {
        part: 3,
        flood: "red",
        kind: "mistake",
        words: "right",
        beats: [t("Skipping the ugly wick gives a nicer line. The chart never agreed to it.", "Gandi wick chhod do to line sundar banti hai. Chart ne kabhi haan nahi bola.")],
        alt: t("The same candles with two lines. The bent line cuts straight through a long lower wick and climbs steeply. The honest line starts at the same low, respects that wick and is much flatter.", "Wahi candle, do line. Modi hui line ek lambi neeche wali wick ko kaat ke tezi se chadhti hai. Imaandar line usi low se shuru hoti hai, wick ko maanti hai aur kaafi flat hai."),
        hand: t("Drag: bent line or honest line", "Kheencho: modi hui ya imaandar"),
        tag: "Example",
        art: {
          kit: "swipe",
          left: { name: t("Bent", "Modi hui"), chart: { candles: wick, lines: [through([0, 100.4], [19, 107.3], 24, "down")], marks: [{ at: 9, text: t("Skipped", "Chhoda"), below: true }], alt: "" } },
          right: { name: t("Honest", "Imaandar"), chart: { candles: wick, lines: [through([0, 100.4], [9, 101.2], 24, "gold")], marks: [{ at: 9, text: t("Counted", "Gina"), below: true }], alt: "" } },
          drag: t("Compare the two lines", "Dono line milao"),
        },
      },
      {
        part: 4,
        flood: "night",
        beats: [t("Price closes under the line. The old speed is gone.", "Price line ke neeche band. Purani speed khatam."), t("Add no new money. Look at the highs and lows.", "Naya paisa mat daalo. High aur low dekho."), t("Three things can follow. The line can't tell you which.", "Aage teen cheezein ho sakti hain. Kaunsi, line nahi batati.")],
        alt: t("What a broken trendline means, step by step. The price closes under the line, you stop adding, you look at the structure. After that price may fall, go sideways or come back.", "Tooti trendline ka matlab, step by step. Price line ke neeche band, naya paisa band, structure dekho. Uske baad price gir sakta hai, sideways ja sakta hai ya laut sakta hai."),
        art: {
          kit: "road",
          stops: [
            { name: t("The line breaks", "Line tooti"), say: t("a candle closed under it", "candle neeche band hui"), ink: "down" },
            { name: t("Stop adding", "Paisa mat daalo"), say: t("it's a warning light", "yeh peeli batti hai"), ink: "gold" },
            { name: t("Read the structure", "Structure dekho"), say: t("highs and lows", "high aur low") },
          ],
          ends: [
            { name: t("price drops", "neeche jaaye"), value: t("Falls", "Gire"), ink: "down" },
            { name: t("goes sideways", "sideways"), value: t("Rests", "Ruke"), ink: "grey" },
            { name: t("carries on", "wapas upar"), value: t("Returns", "Laute"), ink: "up" },
          ],
        },
      },
    ],
  };
};
export default board;
