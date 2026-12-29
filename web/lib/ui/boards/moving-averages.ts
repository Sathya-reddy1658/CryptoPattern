import course from "@/study/course-facts.json";
import type { Board } from "../board-types";
import { walkThrough } from "../walk";
import { average, real } from "./pieces";

const board = (t: (en: string, hi: string) => string): Board => {
  // 24 June to 6 July 2026. The candles before it only feed the average.
  const noisy = real("cup-and-handle", "failed");
  const calm = average(noisy, 20, "gold").map((l) => ({ ...l, from: [l.from[0] - 19, l.from[1]] as [number, number], to: [l.to[0] - 19, l.to[1]] as [number, number] }));
  const turn = walkThrough([100, 112, 124, 118, 108, 98], 8, 47);
  const slow = average(turn, 10, "gold");
  // The candle where the average stands highest.
  const late = slow.reduce((best, l) => (l.to[1] > best[1] ? l.to : best), slow[0].from)[0];
  const top = turn.reduce((best, c, i) => (c.close > turn[best].close ? i : best), 0);
  const share = (a: { crossedBack: number; checked: number }) => Math.round((a.crossedBack / a.checked) * 100);
  const [short, long] = [course.averages["BTC 4h, 20"], course.averages["BTC 1d, 200"]];
  const sides = (n: number) => [{ n, ink: "down" as const, word: t("back within 5 candles", "5 candle mein wapas") }, { n: 100 - n, ink: "up" as const, word: t("still holding", "tike rahe") }];
  // 12 to 18 August 2026: the 50 crosses under the 200 at candle 11, the stop is hit at candle 29.
  const death = real("ma-cross-50-200", "failed", 9);
  return {
    hook: {
      alt: t("Bitcoin's restless 4-hour candles from 24 June to 6 July 2026, with one gold line through them. The line is the average of the last 20 closes. It ignores the small swings and turns later than the price.", "24 June se 6 July 2026 ki Bitcoin ki bechain 4-hour candles, aur unke beech ek sunehri line. Yeh aakhri 20 close ka average hai. Chhoti hichki par dhyan nahi deti, aur price ke baad mudti hai."),
      tag: t("Bitcoin, 24 June to 6 July 2026", "Bitcoin, 24 June se 6 July 2026"),
      art: { kit: "chart", upto: [noisy.length - 19], chart: { candles: noisy.slice(19), lines: calm, alt: "" } },
    },
    panels: [
      {
        part: 0,
        flood: "room",
        kind: "try",
        words: "right",
        beats: [t("Five closes, added up, divided by five. The next close replaces the oldest one.", "Paanch close, jodo, paanch se baanto. Naya close sabse purane ki jagah leta hai.")],
        term: ["Close", t("the last price of a candle", "candle ka aakhri price")],
        alt: t("Five closing prices, 100, 102, 104, 103 and 106, run into one number: 103. When a new close of 110 takes the place of the oldest, 100, the average moves to 105.", "Paanch close, 100, 102, 104, 103 aur 106, milkar ek number: 103. Naya close 110 sabse purane 100 ki jagah aaye to average 105."),
        hand: t("Drag the first number from 100 to 110", "Pehla number 100 se 110 karo"),
        tag: "Example",
        art: { kit: "machine", inputs: [100, 102, 104, 103, 106].map((start, i) => ({ label: `${t("Close", "Close")} ${i + 1}`, min: 90, max: 120, start, show: "{n}" })), sum: "average", out: { name: t("Average of the five", "Paanchon ka average"), show: "{n}" } },
      },
      {
        part: 1,
        flood: "night",
        beats: [t("Price turns down. The average is still climbing.", "Price neeche muda. Average abhi bhi upar ja raha hai."), t(`It turns ${late - top} candles later. It can only agree with you, afterwards.`, `Average ${late - top} candle baad muda. Woh sirf baad mein haan bolta hai.`)],
        alt: t(`Price peaks and turns down. The average of the last 10 closes keeps rising and turns ${late - top} candles later. The line is made of closed candles, so it is always late.`, `Price choti bana ke neeche muda. Aakhri 10 close ka average chadhta raha aur ${late - top} candle baad muda. Line band candles se bani hai, isliye hamesha late.`),
        tag: "Example",
        art: {
          kit: "chart",
          upto: [top + 3, turn.length],
          chart: { candles: turn, lines: slow, marks: [{ at: top, text: t("Price turns", "Price muda") }, { at: late, text: t("Average turns", "Average muda"), below: true }], alt: "" },
          showAt: { lines: slow.map((l) => (l.to[0] <= top + 2 ? 0 : 1)), marks: [0, 1] },
        },
      },
      {
        part: 2,
        flood: "gold",
        words: "right",
        beats: [t("Price above a rising line: look for longs.", "Price upar, line chadh rahi: long dhoondho."), t("Below a falling line: shorts, or stay out.", "Price neeche, line gir rahi: short, ya bahar baitho."), t("Line flat, price jumping over it: no side at all.", "Line seedhi, price kood raha: koi side nahi.")],
        term: [t("Long and short", "Long aur short"), t("long earns when price rises, short when it falls", "long price chadhne par kamata hai, short girne par")],
        alt: t("Three columns. Long: price above, line rising. Short or stay out: price below, line falling. No side: line flat, price crossing it again and again. Nowhere does it say to buy because of a cross.", "Teen column. Long: price upar, line chadhti. Short ya bahar: price neeche, line girti. Koi side nahi: line seedhi, price baar baar paar. Cross dekh ke khareedna kahin nahi likha."),
        art: {
          kit: "bins",
          bins: [{ name: "Long", ink: "up", say: t("look for it", "dhoondho") }, { name: "Short", ink: "down", say: t("or stay out", "ya bahar") }, { name: t("No side", "Side nahi"), ink: "grey", say: t("do nothing", "kuch mat karo") }],
          items: [
            { name: t("Price above", "Price upar"), bin: 0, beat: 0 },
            { name: t("Line rising", "Line chadhti"), bin: 0, beat: 0 },
            { name: t("Price below", "Price neeche"), bin: 1, beat: 1 },
            { name: t("Line falling", "Line girti"), bin: 1, beat: 1 },
            { name: t("Price jumps", "Price koodta"), bin: 2, beat: 2 },
            { name: t("Line flat", "Line seedhi"), bin: 2, beat: 2 },
          ],
        },
      },
      {
        part: 3,
        flood: "green",
        kind: "try",
        beats: [t(`Price crosses the line. ${share(short)} of 100 times it is back within five candles.`, `Price ne line paar ki. 100 mein se ${share(short)} baar paanch candle mein wapas.`)],
        term: ["Cross", t("price moves from one side of the line to the other", "price line ke ek taraf se doosri taraf jaaye")],
        alt: t(`100 squares for the crosses we counted. On 4-hour Bitcoin with the 20 average, ${share(short)} of 100 flipped back within five candles, out of ${short.checked.toLocaleString("en-IN")} crosses. On the daily chart with the 200 average it was ${long.crossedBack} of ${long.checked}, about ${share(long)} of 100.`, `Humne jo cross gine, 100 khaanon mein. 4-hour Bitcoin aur 20 average: 100 mein se ${share(short)} paanch candle mein wapas, kul ${short.checked.toLocaleString("en-IN")} cross. Daily chart aur 200 average: ${long.checked} mein se ${long.crossedBack}, yaani 100 mein lagbhag ${share(long)}.`),
        hand: t("Tap: short line or long line", "Tap karo: chhoti line ya lambi"),
        tag: t("Bitcoin, Aug 2017 to Sep 2026", "Bitcoin, Aug 2017 se Sep 2026"),
        art: {
          kit: "count",
          total: 100,
          unit: t("out of every 100 crosses", "har 100 cross mein se"),
          sets: [{ name: t("20, on 4 hours", "20, 4 ghante"), parts: sides(share(short)) }, { name: t("200, on 1 day", "200, 1 din"), parts: sides(share(long)) }],
        },
      },
      {
        part: 4,
        flood: "red",
        kind: "mistake",
        words: "right",
        beats: [t("14 August 2026: the 50 average falls under the 200. A short looks sensible.", "14 August 2026: 50 ka average 200 ke neeche. Short theek lag raha tha."), t("Three days later the stop is hit. ₹20,000 in the trade, ₹372 gone.", "Teen din baad stop lag gaya. ₹20,000 ka trade, ₹372 gaye.")],
        term: ["Death cross", t("the 50 average drops below the 200 average", "50 ka average 200 ke average ke neeche jaaye")],
        alt: t("Bitcoin's 4-hour chart, 12 to 18 August 2026. A death cross on 14 August, short at $62,991, stop at $63,974. Price drifts sideways, then rises, and on 17 August the stop is hit. On ₹20,000 that was ₹372 lost after costs.", "Bitcoin ka 4-hour chart, 12 se 18 August 2026. 14 August ko death cross, $62,991 par short, $63,974 par stop. Price sideways chala, phir chadha, aur 17 August ko stop laga. ₹20,000 par kharche ke baad ₹372 gaye."),
        tag: t("Bitcoin, 12 to 18 August 2026", "Bitcoin, 12 se 18 August 2026"),
        art: {
          kit: "chart",
          upto: [12, death.length],
          chart: {
            candles: death,
            levels: [{ price: 63_974, label: "Stop $63,974", tone: "down", from: 11 }, { price: 62_991, label: "Short $62,991", tone: "gold", from: 11 }],
            marks: [{ at: 11, text: "Death cross", below: true }, { at: 29, text: t("Stop hit", "Stop laga") }],
            alt: "",
          },
          showAt: { marks: [0, 1] },
        },
      },
    ],
  };
};
export default board;
