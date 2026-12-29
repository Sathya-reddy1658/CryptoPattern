import type { Board } from "../board-types";
import { getShape } from "../cases";
import type { Ohlc } from "../chart";
import { getStudy } from "../study";
import { real } from "./pieces";

const shape = (slug: string) => getShape(slug)?.candles ?? [];
const candle = (open: number, high: number, low: number, close: number): Ohlc => ({ open, high, low, close });
const lift = (c: Ohlc, by: number) => candle(c.open + by, c.high + by, c.low + by, c.close + by);

const board = (t: (en: string, hi: string) => string): Board => {
  // A fall into the candle, a rise, and exactly the same candle again, seven higher.
  const fall = shape("hammer").slice(0, 8);
  const climb = [candle(100.6, 102.2, 100.2, 101.8), candle(101.8, 103, 101.4, 102.6), candle(102.6, 103.1, 101.7, 102.1), candle(102.1, 104.2, 101.9, 103.9), candle(103.9, 105.2, 103.5, 104.9), candle(104.9, 107.3, 104.6, 107)];
  const twice = [...fall, ...climb, lift(fall[7], 7)];
  // 14 to 28 July 2026. The hammer is the candle of 17 July, the hanging man the one of 27 July.
  const july = [...real("symmetrical-triangle", "failed", 6), ...real("double-top", "failed", 40, 43)];
  const study = getStudy("hammer-4h");
  if (!study) throw new Error("study/results/hammer-4h.json is missing");
  const [worked, failed] = [Math.round(study.sampleSize * study.successRate), Math.round(study.sampleSize * study.failureRate)];
  return {
    hook: {
      alt: t("One chart with the same candle in it twice: small body, long wick below. After the fall it is called a hammer. After the rise it is called a hanging man.", "Ek chart, wahi candle do baar: chhoti body, neeche lambi wick. Girawat ke baad naam hammer. Chadhai ke baad naam hanging man."),
      tag: "Example",
      art: {
        kit: "chart",
        upto: [twice.length],
        chart: {
          candles: twice,
          zones: [{ low: 95, high: 100.7, from: 7, to: 7, tone: "gold" }, { low: 102, high: 107.7, from: 14, to: 14, tone: "gold" }],
          marks: [{ at: 7, text: "Hammer", below: true }, { at: 14, text: "Hanging man", below: true }],
          alt: "",
        },
      },
    },
    panels: [
      {
        part: 0,
        flood: "night",
        words: "right",
        beats: [t("17 July. After a fall, buyers push the price back up. A hammer.", "17 July. Girawat ke baad buyers ne price wapas upar dhakela. Hammer."), t("27 July. After a rise, sellers get their first real grip. A hanging man.", "27 July. Chadhai ke baad sellers ki pehli asli pakad. Hanging man.")],
        term: ["Hammer", t("small body, long wick below, after a fall", "chhoti body, neeche lambi wick, girawat ke baad")],
        alt: t("Bitcoin's 4-hour chart, 15 to 28 July 2026. A hammer ends the fall on 17 July, near $62,500, and price rises. A hanging man stands near the top on 27 July, at $65,284, and price falls. Here both stories came true. Often they don't.", "Bitcoin ka 4-hour chart, 15 se 28 July 2026. 17 July ko $62,500 ke paas hammer, phir price upar. 27 July ko upar $65,284 par hanging man, phir price neeche. Yahan dono kahani sach nikli. Aksar nahi nikalti."),
        tag: t("Bitcoin, 4 hours, July 2026", "Bitcoin, 4 ghante, July 2026"),
        art: { kit: "chart", upto: [21, july.length], chart: { candles: july, marks: [{ at: 14, text: "Hammer", below: true }, { at: 71, text: "Hanging man" }], alt: "" }, showAt: { marks: [0, 1] } },
      },
      {
        part: 1,
        flood: "room",
        beats: [t("Long wick, small body: one side pushed and was pushed back.", "Lambi wick, chhoti body: ek side ne zor lagaya aur wapas dhakela gaya."), t("Almost no body: nobody won.", "Body na ke barabar: koi nahi jeeta."), t("All body, no wicks: one side ran the whole session.", "Poori body, wick nahi: ek side poore time haavi.")],
        alt: t("Four single candles side by side. Hammer: long wick below. Shooting star: long wick above. Doji: open and close almost equal. Marubozu: only body, no wicks.", "Chaar akeli candle. Hammer: neeche lambi wick. Shooting star: upar lambi wick. Doji: open aur close lagbhag barabar. Marubozu: sirf body, wick nahi."),
        tag: "Example",
        art: {
          kit: "chart",
          upto: [2, 3, 4],
          chart: {
            candles: [candle(103.6, 105, 97, 104.8), candle(98.2, 105, 97, 97.2), candle(101, 104, 98, 101.15), candle(97.4, 104.6, 97.4, 104.6)],
            marks: [{ at: 0, text: "Hammer" }, { at: 1, text: "Shooting star", below: true }, { at: 2, text: "Doji" }, { at: 3, text: "Marubozu", below: true }],
            alt: "",
          },
          showAt: { marks: [0, 0, 1, 2] },
        },
      },
      {
        part: 2,
        flood: "gold",
        kind: "try",
        words: "right",
        beats: [t("Engulfing: the second candle swallows the first. Harami: it stays inside.", "Engulfing: doosri candle pehli ko nigal gayi. Harami: uske andar hi rahi.")],
        term: ["Engulfing", t("the second body covers the whole first body", "doosri body poori pehli body ko dhak de")],
        alt: t("Two charts, one line to pull between them. Left, engulfing: a small red candle, then a green body that covers it completely. Right, harami: a big red candle, then a small green one inside it.", "Do chart, beech mein ek line. Left mein engulfing: chhoti laal candle, phir hari body jo use poora dhak de. Right mein harami: badi laal candle, phir uske andar chhoti hari."),
        hand: t("Drag the line to compare", "Line kheencho, dono milao"),
        tag: "Example",
        art: {
          kit: "swipe",
          left: { name: "Engulfing", chart: { candles: shape("bullish-engulfing").slice(5), marks: [{ at: 3, text: t("Swallowed", "Nigal gayi"), below: true }], alt: "" } },
          right: { name: "Harami", chart: { candles: shape("bullish-harami").slice(0, 10), marks: [{ at: 8, text: t("Stays inside", "Andar rahi"), below: true }], alt: "" } },
          drag: t("Compare engulfing and harami", "Engulfing aur harami milao"),
        },
      },
      {
        part: 4,
        flood: "green",
        beats: [t("Four questions before any trade.", "Har trade se pehle chaar sawaal."), t("One answer is \"not sure\". So there is no trade.", "Ek jawaab \"pata nahi\". To trade nahi.")],
        term: ["Exit", t("the price at which you admit the idea was wrong", "woh price jahan maan loge ki idea galat tha")],
        alt: t("A checklist for a hammer. Before: a clear fall. Place: not sure. Close: yes, it has closed. Exit: ₹96.50. Because one answer is not sure, the result is no trade.", "Hammer ki checklist. Pehle: saaf girawat. Jagah: pata nahi. Band: haan, ho gayi. Exit: ₹96.50. Ek jawaab pata nahi, isliye trade nahi."),
        tag: "Example",
        art: {
          kit: "sheet",
          title: t("Hammer at ₹101", "₹101 par hammer"),
          rows: [
            { left: t("What came before?", "Pehle kya tha?"), right: t("Clear fall", "Saaf girawat") },
            { left: t("Did price turn here before?", "Price yahan pehle muda tha?"), right: t("Not sure", "Pata nahi") },
            { left: t("Has it closed?", "Band hui?"), right: t("Yes", "Haan") },
            { left: t("Where am I wrong?", "Galat kahan?"), right: "₹96.50" },
          ],
          mark: [{ beat: 0, rows: [0, 2, 3], as: "tick" }, { beat: 1, rows: [1], as: "ring" }],
          total: { name: t("Trade?", "Trade?"), at: [t("4 of 4 needed", "4 mein se 4 chahiye"), t("No", "Nahi")], ink: ["grey", "down"] },
        },
      },
      {
        part: 6,
        flood: "red",
        kind: "mistake",
        words: "right",
        beats: [t("Buying because of one candle. The hammer did no better than random entries.", "Sirf ek candle dekh ke khareedna. Hammer tukke se behtar nahi nikla.")],
        alt: t(`${study.sampleSize} hammers tested on Bitcoin and Ethereum, 2017 to 2026. ${worked} worked, ${failed} failed, the rest were unclear. That is 44.1% against 46.0% for entries at random.`, `Bitcoin aur Ethereum par ${study.sampleSize} hammer test kiye, 2017 se 2026. ${worked} chale, ${failed} fail, baaki saaf nahi. Yaani 44.1%, jabki tukka 46.0%.`),
        tag: t("Bitcoin and Ethereum, 4h, 2017 to 2026", "Bitcoin aur Ethereum, 4h, 2017 se 2026"),
        art: {
          kit: "count",
          total: study.sampleSize,
          unit: t("hammers tested", "hammer test kiye"),
          sets: [{ name: "Hammer", parts: [{ n: worked, ink: "up", word: t("worked", "chale") }, { n: failed, ink: "down", word: t("failed", "fail") }, { n: study.sampleSize - worked - failed, ink: "grey", word: t("unclear", "saaf nahi") }] }],
          chance: { at: study.chanceRate ?? 0, word: t("Random entries: 46.0%", "Tukka: 46.0%") },
        },
      },
    ],
  };
};
export default board;
