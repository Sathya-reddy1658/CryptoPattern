import type { Locale } from "@/lib/contracts";
import type { Board } from "../board-types";
import type { Ohlc } from "../chart";
import { walkThrough } from "../walk";
import { period, tested } from "./tested";

const candle = (open: number, high: number, low: number, close: number): Ohlc => ({ open, high, low, close });

const board = (t: (en: string, hi: string) => string, locale: Locale): Board => {
  const en = locale === "en";
  // The Hinglish lesson works with a low of ₹500 instead of ₹200.
  const k = en ? 1 : 2.5;
  const old = 200 * k;
  const walk = (points: number[], perLeg: number, seed: number) => walkThrough(points.map((p) => p * k), perLeg, seed);
  const before = [...walk([212, 202], 5, 28), candle(202 * k, 202.6 * k, old, 201.5 * k), ...walk([201.5, 209, 201], 5, 28)];
  const sweep = en ? candle(201, 203, 196, 202) : candle(502.5, 507, 490, 504);
  const after = candle(201 * k, 201.6 * k, 196 * k, 196.8 * k);
  const oldLow = { price: old, label: t(`Old low ₹${old}`, `Purana low ₹${old}`), tone: "gold" as const, from: 5 };
  const three = walkThrough([106, 100, 107, 100.2, 106, 100.1, 104], 5, 27);
  return {
    hook: {
      alt: t("You buy and put the stop just under the last low. One candle dips below it, takes you out, and closes back above. Then price climbs without you.", "Tumne khareeda aur stop pichhle low ke theek neeche rakha. Ek candle neeche gayi, tumhe bahar kiya, aur wapas upar band hui. Phir price tumhare bina chadh gaya."),
      tag: "Example",
      art: {
        kit: "chart",
        upto: [27],
        chart: {
          candles: [...walkThrough([106, 100, 105.5, 101], 5, 28), candle(101, 101.4, 97.6, 100.8), ...walkThrough([100.8, 104, 103, 111], 4, 6)].slice(0, 27),
          levels: [{ price: 99, label: t("Your stop", "Tumhara stop"), tone: "down", from: 4 }],
          marks: [{ at: 15, text: t("You are out", "Tum bahar"), below: true }, { at: 26, text: t("Without you", "Tumhare bina") }],
          alt: "",
        },
      },
    },
    panels: [
      {
        part: 1,
        flood: "red",
        kind: "mistake",
        term: ["Liquidity", t("orders waiting to be filled", "order jo poore hone ka wait kar rahe hain")],
        beats: [t("Three lows at one price. Everyone can see them.", "Ek hi price par teen low. Sabko dikhte hain."), t("So everyone puts the stop in the same strip, just below. Yours too.", "To sab stop usi patti mein rakhte hain, theek neeche. Tum bhi.")],
        alt: t("Three lows near ₹100, and a red strip right under them where stops collect. Each stop on a buy trade is a sell order, so the strip is full of selling waiting for a trigger.", "₹100 ke paas teen low, aur unke theek neeche laal patti jahan stop jama hote hain. Buy trade ka har stop ek sell order hai, to patti bechne ke order se bhari hai."),
        tag: "Example",
        art: { kit: "chart", upto: [30], chart: { candles: three, zones: [{ low: 97.6, high: 99.4, from: 4, tone: "down", label: t("Stops collect here", "Stop yahan jama") }], marks: [{ at: 4, text: "1" }, { at: 14, text: "2" }, { at: 24, text: "3" }], alt: "" }, showAt: { zones: [1], marks: [0, 0, 0] } },
      },
      {
        part: 2,
        flood: "night",
        words: "right",
        term: ["Sweep", t("a dip under a low that closes back above it", "low ke neeche jaakar wapas upar band hona")],
        beats: [t("An old low that has not been broken yet.", "Ek purana low, jo abhi tak toota nahi."), t("One candle trades below it. The stops there are filled.", "Ek candle uske neeche jaati hai. Wahan ke stop lag jaate hain."), t("The same candle closes back above. Price could not stay down.", "Wahi candle wapas upar band. Price neeche tik nahi paaya.")],
        alt: t("Old low at ₹200. One candle drops to ₹196, so the stops below ₹200 are filled, and closes at ₹202, back above the old low. That is a liquidity sweep.", "Purana low ₹500. Ek candle ₹490 tak giri, ₹500 ke neeche ke stop lage, aur ₹504 par band hui, purane low ke upar. Yahi liquidity sweep hai."),
        tag: "Example",
        art: {
          kit: "chart",
          upto: [16, 17, 21],
          chart: { candles: [...before, sweep, ...walk([202, 206], 4, 4)], levels: [oldLow], marks: [{ at: 16, text: t("Low ₹196", "Low ₹490"), below: true }, { at: 16, text: t("Close ₹202", "Close ₹504") }], alt: "" },
          showAt: { levels: [0], marks: [1, 2] },
        },
      },
      {
        part: 3,
        flood: "gold",
        kind: "try",
        beats: [t("The same dip twice. Only the close tells you which one it is.", "Wahi girawat do baar. Kaunsi hai, yeh sirf close batata hai.")],
        alt: t("Two charts that are identical until one candle. In the first it closes back above the old low: a sweep. In the second it closes below: a real break. Before the close nobody can know.", "Do chart, ek candle tak bilkul same. Pehle mein woh purane low ke upar band: sweep. Doosre mein neeche band: sach mein toota. Close se pehle koi nahi jaanta."),
        hand: t("Drag the line: sweep or real break", "Line kheencho: sweep ya sach mein toota"),
        tag: "Example",
        art: {
          kit: "swipe",
          left: { name: "Sweep", chart: { candles: [...before, sweep, ...walk([202, 208], 5, 4)], levels: [oldLow, { price: 192 * k, label: `₹${192 * k}`, tone: "plain" }], marks: [{ at: 16, text: t("Closes above", "Upar band"), below: true }], alt: "" } },
          right: { name: t("Real break", "Sach mein toota"), chart: { candles: [...before, after, ...walk([196.8, 192], 5, 4)], levels: [oldLow, { price: 192 * k, label: `₹${192 * k}`, tone: "plain" }], marks: [{ at: 16, text: t("Closes below", "Neeche band") }], alt: "" } },
          drag: t("Compare sweep and break", "Sweep aur break ka farak"),
        },
      },
      {
        part: 5,
        flood: "room",
        words: "right",
        beats: [t("811 sweeps. Slightly above chance, too close to call.", "811 sweep. Tukke se zara upar, par fark saaf nahi.")],
        alt: t("811 sweeps on Bitcoin and Ethereum since 2017. 47.5% worked, random entries 45.4%. The difference is too small to call, and the average was slightly negative after costs.", "2017 se Bitcoin aur Ethereum ke 811 sweep. 47.5% chale, tukka 45.4%. Fark bahut chhota hai, aur kharche ke baad average thoda ghaate mein."),
        tag: period(t),
        art: tested("liquidity-sweep-4h", t),
      },
      {
        part: 6,
        flood: "green",
        beats: [t("Give the stop more room past the low. Then make the trade smaller.", "Stop ko low se thodi zyada jagah do. Phir trade chhota karo.")],
        alt: t("A chart with an entry line and a stop line. With a 2% stop the trade is ₹21,739, with 5% it is ₹9,434. The loss stays ₹500, costs of 0.30% included.", "Chart par entry aur stop ki line. 2% stop par trade ₹17,391, 5% par ₹7,547. Loss ₹400 hi rehta hai, 0.30% kharche ke saath."),
        hand: t("Drag the stop away from the low", "Stop ko low se door kheencho"),
        tag: "Example",
        art: { kit: "scale", risk: en ? 500 : 400, costs: 0.3, grip: { label: t("Stop distance", "Stop ki doori"), min: 2, max: 8, step: 0.5, start: 5, show: "{n}%" }, words: { trade: t("Your trade", "Tumhara trade"), loss: t("If you are wrong", "Galat nikle to") } },
      },
    ],
  };
};
export default board;
