import type { Locale } from "@/lib/contracts";
import type { Board } from "../board-types";
import { shapeChart } from "../cases";
import { walkThrough } from "../walk";
import { period } from "./tested";

const board = (t: (en: string, hi: string) => string, locale: Locale): Board => {
  // The Hinglish lesson plans the same trade at twice the prices.
  const k = locale === "en" ? 1 : 2;
  const model = t("Clean model, not real prices", "Saaf model, asli prices nahi");
  const [entry, target] = [101 * k, 110 * k];
  const plan = (stop: number) => ({
    candles: walkThrough([104, 90, 100, 90.3, 101, 106].map((p) => p * k), 5, 23),
    zones: [{ low: entry, high: target, from: 19, tone: "up" as const, label: `+₹${target - entry}` }, { low: stop * k, high: entry, from: 19, tone: "down" as const }],
    levels: [{ price: target, label: `Target ₹${target}`, tone: "up" as const, from: 19 }, { price: entry, label: `Entry ₹${entry}`, tone: "gold" as const, from: 19 }, { price: stop * k, label: `Stop ₹${stop * k}`, tone: "down" as const, from: 19 }],
    marks: [{ at: 20, text: `−₹${entry - stop * k}`, below: true }],
    alt: "",
  });
  return {
    hook: {
      alt: t("One price path with three zones marked. First a rest after a sharp run. Then a squeeze, where the swings get smaller. Then a turn, where price fails twice at the same top and falls. Every chart pattern is one of these three.", "Ek hi price chart par teen zone. Pehle tez daud ke baad aaram. Phir dabaav, jahan chaal chhoti hoti jaati hai. Phir mod, jahan price ek hi choti par do baar atak kar girta hai. Har chart pattern inhi teen mein se ek hai."),
      tag: "Example",
      art: {
        kit: "chart",
        upto: [44],
        chart: {
          candles: walkThrough([100, 114, 110.5, 124, 116, 121.5, 118, 120.2, 132, 126, 131.8, 117], 4, 14),
          zones: [
            { low: 109.6, high: 115, from: 3, to: 8, tone: "up", label: t("1 Rest", "1 Aaram") },
            { low: 115, high: 125.2, from: 11, to: 27, tone: "gold", label: t("2 Squeeze", "2 Dabaav") },
            { low: 125, high: 133, from: 30, to: 40, tone: "down", label: t("3 Turn", "3 Mod") },
          ],
          alt: "",
        },
      },
    },
    panels: [
      {
        part: 0,
        flood: "night",
        beats: [t("Rest: the trend pauses, then may go on.", "Aaram: trend rukta hai, phir shayad aage badhta hai."), t("Turn: the trend tries once more and fails.", "Mod: trend ek baar aur koshish karta hai, aur atak jaata hai."), t("Squeeze: nobody is in charge until price breaks out.", "Dabaav: jab tak price bahar na nikle, kisi ka raaj nahi.")],
        alt: t("Eight pattern names sorted under three ideas. Rest: bull flag, bear flag, pennant. Turn: double bottom, head and shoulders, cup and handle. Squeeze: triangle, rectangle.", "Aath pattern teen idea ke neeche. Aaram: bull flag, bear flag, pennant. Mod: double bottom, head and shoulders, cup and handle. Dabaav: triangle, rectangle."),
        art: {
          kit: "bins",
          bins: [{ name: t("Rest", "Aaram"), ink: "up" }, { name: t("Turn", "Mod"), ink: "down" }, { name: t("Squeeze", "Dabaav"), ink: "gold" }],
          items: [
            { name: "Bull flag", bin: 0, beat: 0 },
            { name: "Bear flag", bin: 0, beat: 0 },
            { name: "Pennant", bin: 0, beat: 0 },
            { name: "Double bottom", bin: 1, beat: 1 },
            { name: "Head-shoulder", bin: 1, beat: 1 },
            { name: "Cup", bin: 1, beat: 1 },
            { name: "Triangle", bin: 2, beat: 2 },
            { name: "Rectangle", bin: 2, beat: 2 },
          ],
        },
      },
      {
        part: 1,
        flood: "room",
        words: "right",
        beats: [t("A sharp run up.", "Tez daud upar."), t("A short, tidy pause. It gives back less than half the run.", "Chhota saaf thehraav. Aadhi se kam daud wapas."), t("Price closes above the pause. Only now is it a bull flag.", "Price thehraav ke upar band. Ab yeh bull flag hai.")],
        alt: t("Model of a bull flag: a steep run up, called the pole, then a small drift down between two parallel lines, then a close above them.", "Bull flag ka model: tez daud, jise pole kehte hain, phir do parallel line ke beech halki girawat, phir unke upar close."),
        tag: model,
        art: { kit: "chart", upto: [13, 20, 26], chart: { ...shapeChart("bull-flag", "Bull flag", locale), levels: [] }, showAt: { marks: [0, 1, 2], lines: [1, 1] } },
      },
      {
        part: 2,
        flood: "gold",
        term: ["Neckline", t("the high between the two lows", "dono low ke beech ka high")],
        beats: [t("A clear fall first, then a low and a bounce.", "Pehle saaf girawat, phir low aur uchhaal."), t("Second try at about the same price. Sellers can't push lower.", "Lagbhag usi price par doosri koshish. Seller aur neeche nahi le ja paaye."), t("The close above the neckline completes the double bottom.", "Neckline ke upar close, tab double bottom poora.")],
        alt: t("Model of a double bottom: price falls, makes two lows at about the same level with a high between them, then closes above that high, the neckline.", "Double bottom ka model: price girta hai, lagbhag ek hi level par do low, beech mein ek high, phir us high yaani neckline ke upar close."),
        tag: model,
        art: { kit: "chart", upto: [23, 43, 50], chart: { ...shapeChart("double-bottom", "Double bottom", locale), levels: [] }, showAt: { marks: [0, 1, 2, 2], lines: [2] } },
      },
      {
        part: 3,
        flood: "night",
        words: "right",
        beats: [t("Highs come down, lows come up. The range gets tight.", "High neeche aa rahe, low upar. Jagah tang ho rahi hai."), t("Wait for the close outside. From the inside, direction is a guess.", "Bahar wale close ka wait karo. Andar se direction sirf tukka hai.")],
        alt: t("Model of a symmetrical triangle: falling highs and rising lows run between two lines that meet. The pattern says nothing about direction until a candle closes outside.", "Symmetrical triangle ka model: girte high aur chadhte low, do line paas aati hui. Jab tak candle bahar band na ho, direction pata nahi."),
        tag: model,
        art: { kit: "chart", upto: [41, 49], chart: { ...shapeChart("symmetrical-triangle", "Symmetrical triangle", locale), levels: [] }, showAt: { marks: [0, 0, 1], lines: [0, 0] } },
      },
      {
        part: 4,
        flood: "green",
        kind: "try",
        term: ["Stop", t("the price where you were wrong and get out", "woh price jahan tum galat the, aur bahar")],
        beats: [t(`Perfect shape, poor trade: ₹${12 * k} at risk to make ₹${9 * k}. A closer stop halves the risk.`, `Shape perfect, sauda kharab: ₹${9 * k} ke liye ₹${12 * k} ka risk. Paas ka stop, aadha risk.`)],
        alt: t("The same double bottom with two stops. Entry ₹101 and target ₹110, so ₹9 to gain per coin. A stop at ₹89 risks ₹12. A stop at ₹95 risks ₹6, but it will be hit more often.", "Wahi double bottom, do stop. Entry ₹202, target ₹220, yaani har coin par ₹18. Stop ₹178 par risk ₹24. Stop ₹190 par risk ₹12, par woh zyada baar lagega."),
        hand: t("Drag the line: far stop or close stop", "Line kheencho: door ka ya paas ka stop"),
        tag: "Example",
        art: { kit: "swipe", left: { name: `Stop ₹${89 * k}`, chart: plan(89) }, right: { name: `Stop ₹${95 * k}`, chart: plan(95) }, drag: t("Compare the two stops", "Dono stop ka farak") },
      },
      {
        part: 5,
        flood: "red",
        kind: "mistake",
        words: "right",
        beats: [t("Trusting the shape alone. None of the 45 clearly beat random entries.", "Sirf shape par bharosa. 45 mein se koi bhi tukke se saaf behtar nahi.")],
        alt: t("45 squares, one for each pattern we tested with fixed rules. 30 lost money after costs, 15 did not. None clearly beat random entries.", "45 khaane, har ek hamara test kiya hua pattern, pakke rules ke saath. 30 kharche ke baad ghaate mein, 15 nahi. Koi bhi tukke se saaf behtar nahi."),
        tag: period(t),
        art: { kit: "count", total: 45, unit: t("patterns tested", "pattern test kiye"), sets: [{ name: "4h", parts: [{ n: 30, ink: "down", word: t("lost money after costs", "kharche ke baad ghaata") }, { n: 15, ink: "grey", word: t("did not, but no clear edge", "ghaata nahi, par khaas bhi nahi") }] }] },
      },
    ],
  };
};
export default board;
