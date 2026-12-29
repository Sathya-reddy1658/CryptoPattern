import type { Board } from "../board-types";
import type { Ohlc } from "../chart";
import { walkThrough } from "../walk";
import { real } from "./pieces";

/** Peaks and valleys: a high above, or a low below, all `n` neighbours on each side. */
const swings = (candles: Ohlc[], n: number) =>
  candles.flatMap((c, i) => {
    const near = candles.slice(Math.max(0, i - n), i + n + 1).filter((k) => k !== c);
    if (near.length < n * 2) return [];
    return [...(near.every((k) => c.high > k.high) ? [{ at: i, below: false }] : []), ...(near.every((k) => c.low < k.low) ? [{ at: i, below: true }] : [])];
  });

const board = (t: (en: string, hi: string) => string): Board => {
  const stairs = walkThrough([100, 109, 104, 116, 110, 113, 103], 5, 16);
  const turns = [4, 9, 14, 19, 24, 29];
  const price = (i: number, k: number) => (k % 2 ? stairs[i].low : stairs[i].high);
  const july = real("symmetrical-triangle", "failed");
  // 16 to 27 July 2026: valleys at 5 and 22, peaks at 29 and 45, the close below at 51, the way back at 61.
  const squeeze = july.slice(15);
  const every = swings(july, 1);
  const five = swings(july, 5);
  return {
    hook: {
      alt: t("A price path with six marked turns. The first peak and valley, then a higher peak and a higher valley, then a lower peak and a lower valley. That is where it flips, without any indicator.", "Price ka raasta, chhe mod par nishaan. Pehle ek choti aur ek ghaati, phir oonchi choti aur oonchi ghaati, phir neechi choti aur neechi ghaati. Wahin khel palta, bina kisi indicator ke."),
      tag: "Example",
      art: {
        kit: "chart",
        upto: [stairs.length],
        chart: {
          candles: stairs,
          lines: turns.slice(1).map((at, k) => ({ from: [turns[k], price(turns[k], k)], to: [at, price(at, k + 1)], tone: "gold" as const })),
          marks: [t("Peak", "Choti"), t("Valley", "Ghaati"), t("Higher", "Oonchi"), t("Higher", "Oonchi"), t("Lower", "Neechi"), t("Lower", "Neechi")].map((text, k) => ({ at: turns[k], text, below: k % 2 === 1 })),
          alt: "",
        },
      },
    },
    panels: [
      {
        part: 0,
        flood: "room",
        words: "right",
        beats: [t("A peak is a candle whose high beats the five before it.", "Choti: aisi candle jiska high pehle ki paanch se ooncha ho."), t("And the five after it. Then it's a swing high.", "Aur baad ki paanch se bhi. Tab woh swing high hai.")],
        term: ["Swing high", t("a small peak, higher than its neighbours", "chhoti choti, apne padosiyon se oonchi")],
        alt: t("Bitcoin's 4-hour chart around 21 July 2026. The candle with the high of $66,956 stands above the five candles before it and the five after it. That makes it a swing high.", "21 July 2026 ke aas paas Bitcoin ka 4-hour chart. $66,956 high wali candle apne se pehle ki paanch aur baad ki paanch candle se oonchi hai. Isliye yeh swing high hai."),
        tag: t("Bitcoin, July 2026", "Bitcoin, July 2026"),
        art: {
          kit: "chart",
          upto: [11, 21],
          chart: {
            candles: july.slice(34, 55),
            zones: [{ low: 65041, high: 66421, from: 5, to: 9, tone: "room", label: t("5 before", "5 pehle") }, { low: 65701, high: 66764, from: 11, to: 15, tone: "gold", label: t("5 after", "5 baad") }],
            marks: [{ at: 10, text: "$66,956" }],
            alt: "",
          },
          showAt: { zones: [0, 1] },
        },
      },
      {
        part: 1,
        flood: "night",
        beats: [t("The highest candle closes. It looks like any other.", "Sabse oonchi candle band hui. Baaki jaisi hi dikhti hai."), t("Three lower candles later you still can't be sure.", "Teen neechi candle baad bhi pakka nahi."), t("After the fifth one you know. That is 20 hours later.", "Paanchvi ke baad pata chala. Yaani 20 ghante baad.")],
        alt: t("A timeline on the 4-hour chart. At hour 0 the peak candle closes and nobody knows it is a peak. After 12 hours, three of five lower candles are there. After 20 hours the fifth is closed, and only now it counts as a peak.", "4-hour chart ki timeline. 0 par choti wali candle band hoti hai, kisi ko pata nahi. 12 ghante baad paanch mein se teen neechi candle. 20 ghante baad paanchvi band, tab jaakar choti pakki."),
        art: {
          kit: "road",
          stops: [
            { name: t("Hour 0", "0 ghante"), say: t("the peak closes, nobody knows", "choti bani, kisi ko pata nahi"), ink: "grey" },
            { name: t("Hour 12", "12 ghante"), say: t("3 of 5 lower candles", "5 mein se 3 neechi candle"), ink: "grey" },
            { name: t("Hour 20", "20 ghante"), say: t("5 of 5: now it is a peak", "5 mein se 5: ab choti pakki"), ink: "gold" },
          ],
        },
      },
      {
        part: 2,
        flood: "gold",
        words: "right",
        beats: [t("The valleys rise: $62,538, then $63,100.", "Ghaatiyan upar: $62,538, phir $63,100."), t("The peaks fall: $66,956, then $65,809. Nobody is in charge.", "Chotiyan neeche: $66,956, phir $65,809. Kisi ka raaj nahi."), t("25 July: a close below. It looks like a decision.", "25 July: neeche band hua. Laga faisla ho gaya."), t("Within two days price was back.", "Do din ke andar price wapas.")],
        alt: t("Bitcoin's 4-hour chart, 16 to 27 July 2026. Valleys rise from $62,538 to $63,100 while peaks fall from $66,956 to $65,809. Two lines squeeze the price. On 25 July it closes below at $64,003, and within two days it is back above $65,000.", "Bitcoin ka 4-hour chart, 16 se 27 July 2026. Ghaatiyan $62,538 se $63,100 upar, chotiyan $66,956 se $65,809 neeche. Do line price ko daba rahi hain. 25 July ko $64,003 par neeche band, aur do din ke andar $65,000 ke upar wapas."),
        tag: t("Bitcoin, 4 hours, July 2026", "Bitcoin, 4 ghante, July 2026"),
        art: {
          kit: "chart",
          upto: [28, 50, 52, squeeze.length],
          chart: {
            candles: squeeze,
            lines: [{ from: [5, 62_538], to: [51, 62_538 + (562 / 17) * 46], tone: "up" }, { from: [29, 66_956], to: [51, 66_956 - (1147 / 16) * 22], tone: "down" }],
            marks: [{ at: 5, text: "$62,538", below: true }, { at: 22, text: "$63,100", below: true }, { at: 29, text: "$66,956" }, { at: 45, text: "$65,809" }, { at: 51, text: t("Closed below", "Neeche band"), below: true }, { at: 61, text: t("Back", "Wapas") }],
            alt: "",
          },
          showAt: { lines: [0, 1], marks: [0, 0, 1, 1, 2, 3] },
        },
      },
      {
        part: 3,
        flood: "green",
        kind: "try",
        beats: [t("The stop belongs under the last valley. Too much to lose? Buy less, don't move the stop.", "Stop aakhri ghaati ke neeche. Loss zyada lage to kam khareedo, stop mat khiskao.")],
        term: ["Stop", t("the price where you admit you were wrong and get out", "woh price jahan galti maan ke nikal jaate ho")],
        alt: t("You buy at ₹100, the last valley is ₹94, the stop ₹93.50. That is 6.5% away. With ₹15,000 in the trade, being wrong costs ₹1,020 including ₹45 of costs. A wider stop needs a smaller trade for the same loss.", "₹100 par khareeda, aakhri ghaati ₹94, stop ₹93.50. Yaani 6.5% door. ₹15,000 ke trade mein galat hue to ₹1,020 gaye, ₹45 kharcha milakar. Stop aur door ho to utne hi loss ke liye trade chhota."),
        hand: t("Drag the stop. The loss stays, the trade changes.", "Stop kheencho. Loss wahi, trade badalta hai."),
        tag: "Example",
        art: { kit: "scale", risk: 1020, costs: 0.3, grip: { label: t("Stop below entry", "Stop kitna neeche"), min: 2, max: 12, step: 0.5, start: 6.5, show: "{n}%" }, words: { trade: t("Trade size", "Trade size"), loss: t("If you are wrong", "Galat hue to") } },
      },
      {
        part: 4,
        flood: "red",
        kind: "mistake",
        words: "right",
        beats: [t(`Marking every wiggle gives ${every.length} dots. The rule of five leaves ${five.length}.`, `Har hichki mark karo to ${every.length} bindu. Paanch wale rule se bas ${five.length}.`)],
        alt: t(`The same Bitcoin chart from July 2026 twice. With one neighbour on each side there are ${every.length} peaks and valleys. With five on each side only ${five.length} are left, and the shape can be read.`, `July 2026 ka wahi Bitcoin chart, do baar. Dono taraf ek padosi lo to ${every.length} choti aur ghaati. Paanch lo to sirf ${five.length} bachti hain, aur shape saaf dikhti hai.`),
        hand: t("Drag: every wiggle or the rule of five", "Kheencho: har hichki ya paanch ka rule"),
        tag: t("Bitcoin, 14 to 27 July 2026", "Bitcoin, 14 se 27 July 2026"),
        art: {
          kit: "swipe",
          left: { name: t(`Every wiggle: ${every.length}`, `Har hichki: ${every.length}`), chart: { candles: july, marks: every.map((s) => ({ ...s, text: "" })), alt: "" } },
          right: { name: t(`Rule of five: ${five.length}`, `Paanch ka rule: ${five.length}`), chart: { candles: july, marks: five.map((s) => ({ ...s, text: "" })), alt: "" } },
          drag: t("Compare the two ways to mark", "Mark karne ke dono tareeke milao"),
        },
      },
    ],
  };
};
export default board;
