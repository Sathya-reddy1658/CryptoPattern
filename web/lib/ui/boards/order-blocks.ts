import type { Locale } from "@/lib/contracts";
import type { Board } from "../board-types";
import { realCase } from "../cases";
import { walkThrough } from "../walk";
import { period, tested } from "./tested";

const board = (t: (en: string, hi: string) => string, locale: Locale): Board => {
  // The Hinglish lesson uses the same trade at twice the prices.
  const k = locale === "en" ? 1 : 2;
  const walk = (points: number[], perLeg: number, seed: number) => walkThrough(points.map((p) => p * k), perLeg, seed);
  const red = { open: 96.8 * k, high: 97 * k, low: 94 * k, close: 94.6 * k };
  const push = [...walk([97, 101, 96.8], 4, 29), red, ...walk([94.6, 112], 5, 30)];
  const [low, high] = [94 * k, 97 * k];
  const box = { low, high, from: 8, tone: "gold" as const, label: `₹${low} - ₹${high}` };
  const lost = realCase("order-block", "failed", locale)!.chart;
  const side = (points: number[], text: string) => ({
    candles: walkThrough(points, 5, 31),
    zones: [{ low: 98, high: 100, from: 3, tone: "gold" as const }],
    levels: [{ price: 106, label: t("Last high", "Pichhla high"), tone: "plain" as const }],
    marks: [{ at: 14, text }],
    alt: "",
  });
  return {
    hook: {
      alt: t("Price falls, makes one last red candle, then shoots up through the last high. That one candle is marked. Some traders wait days for price to come back to it.", "Price girta hai, ek aakhri laal candle banti hai, phir price pichhle high ke paar udta hai. Wahi ek candle mark hai. Log dinon tak uske lautne ka wait karte hain."),
      tag: "Example",
      art: { kit: "chart", upto: [20], chart: { candles: [...push, ...walk([112, 110, 111], 3, 3)], zones: [{ low, high, from: 8, tone: "gold" }], marks: [{ at: 8, text: t("This one", "Yeh wali"), below: true }], alt: "" } },
    },
    panels: [
      {
        part: 1,
        flood: "night",
        term: ["Order block", t("the last opposite candle before a strong push", "tez move se pehle ki aakhri ulti candle")],
        beats: [t("Find a strong push up.", "Upar ka tez move dhoondho."), t("Check that it closed above the last high.", "Dekho ki woh pichhle high ke upar band hua."), t("Go back to the last red candle before it.", "Usse pehle ki aakhri laal candle tak jao."), t("Mark its high and low. That box is the zone.", "Uska high aur low mark karo. Yahi zone hai.")],
        alt: t("A strong push from ₹95 to ₹112 closes above the last high near ₹101. The last red candle before it runs from ₹94 to ₹97, and that range becomes the zone.", "₹190 se ₹225 ka tez move, ₹202 ke pichhle high ke upar band. Usse pehle ki aakhri laal candle ₹188 se ₹194 ki, wahi zone ban jaati hai."),
        tag: "Example",
        art: {
          kit: "chart",
          upto: [14],
          chart: { candles: push, zones: [box], levels: [{ price: 101.2 * k, label: t("Last high", "Pichhla high"), tone: "plain", from: 3 }], marks: [{ at: 11, text: t("Push", "Tez move") }, { at: 8, text: t("Last red", "Aakhri laal"), below: true }], alt: "" },
          showAt: { zones: [3], levels: [1], marks: [0, 2] },
        },
      },
      {
        part: 2,
        flood: "gold",
        kind: "try",
        words: "right",
        beats: [t("A strong zone sends price past the last high. A weak one breaks nothing.", "Strong zone se price pichhla high todta hai. Weak zone se kuch nahi toot-ta.")],
        alt: t("Two moves away from the same kind of zone. The strong one is fast and closes above the last high. The weak one drifts up slowly and never reaches it.", "Ek jaise zone se do move. Strong wala tez hai aur pichhle high ke upar band hota hai. Weak wala dheere chalta hai aur wahan tak pahunchta hi nahi."),
        hand: t("Drag the line: strong or weak", "Line kheencho: strong ya weak"),
        tag: "Example",
        art: { kit: "swipe", left: { name: "Strong", chart: side([101, 99, 105, 111, 110], t("High broken", "High toota")) }, right: { name: "Weak", chart: side([101, 99, 101.2, 100.6, 102], t("Nothing broken", "Kuch nahi toota")) }, drag: t("Compare strong and weak", "Strong aur weak ka farak") },
      },
      {
        part: 3,
        flood: "room",
        beats: [t(`Price ran to ₹${112 * k} and is falling back to the zone for the first time.`, "Price ₹225 tak gaya, ab pehli baar zone ki taraf laut raha hai."), t("The plan waits there: entry at the top of the zone, stop just under it.", "Plan wahin baitha hai: entry zone ke upar, stop zone ke neeche."), t(`First target the same distance up. A close below ₹${low} ends the idea.`, `Pehla target utni hi doori upar. ₹${low} ke neeche close, to baat khatam.`)],
        alt: t("Zone from ₹94 to ₹97. Entry ₹97, stop ₹93, first target ₹101: ₹4 per coin either way. If a candle closes below ₹94, the zone no longer counts.", "₹188 se ₹194 ka zone. Entry ₹194, stop ₹186, pehla target ₹202: dono taraf har coin par ₹8. Candle ₹188 ke neeche band hui to zone khatam."),
        tag: "Example",
        art: {
          kit: "chart",
          upto: [23, 26],
          chart: {
            candles: [...push, ...walk([112, 109, 110.5, 103.5, 97.1], 3, 11)],
            zones: [{ low, high, from: 8, tone: "gold" }],
            levels: [{ price: 101 * k, label: `Target ₹${101 * k}`, tone: "up", from: 20 }, { price: high, label: `Entry ₹${high}`, tone: "gold", from: 20 }, { price: 93 * k, label: `Stop ₹${93 * k}`, tone: "down", from: 20 }],
            alt: "",
          },
          showAt: { levels: [2, 1, 1] },
        },
      },
      {
        part: 4,
        flood: "red",
        kind: "mistake",
        words: "right",
        term: ["Short", t("a trade that earns when price falls", "trade jo price girne par kamaata hai")],
        beats: [t("Thinking a clean zone cannot fail. Bitcoin came back to this one.", "Yeh sochna ki saaf zone fail nahi hota. Bitcoin is zone tak lauta."), t("The short was stopped out in under two days. ₹409 lost on ₹20,000.", "Do din se kam mein short ka stop laga. ₹20,000 par ₹409 gaye.")],
        alt: t("Real Bitcoin candles, 28 September 2026. Short at $83,390 from a bearish order block, stop at $84,845. The stop was hit less than two days later: about ₹409 on a ₹20,000 trade.", "Asli Bitcoin candles, 28 September 2026. Bearish order block se short $83,390 par, stop $84,845. Do din se kam mein stop laga: ₹20,000 ke trade par lagbhag ₹409."),
        tag: lost.tag,
        art: { kit: "chart", upto: [27, 40], chart: lost },
      },
      {
        part: 5,
        flood: "night",
        beats: [t("560 first returns. Nothing here says order blocks are special.", "560 pehli waapsi. Order block khaas hai, iska koi saboot nahi mila.")],
        alt: t("560 first returns to an order block on Bitcoin and Ethereum since 2017. 40.2% worked, random entries 45.6%. The gap is not big enough to call them worse than chance, and nothing says they are better.", "2017 se Bitcoin aur Ethereum par order block ki 560 pehli waapsi. 40.2% chali, tukka 45.6%. Fark itna bada nahi ki kharab bolein, par behtar hone ka koi saboot nahi."),
        tag: period(t),
        art: tested("order-block-4h", t),
      },
    ],
  };
};
export default board;
