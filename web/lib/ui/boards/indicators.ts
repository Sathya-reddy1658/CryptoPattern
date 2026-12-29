import type { Locale } from "@/lib/contracts";
import type { ChartData } from "@/components/chart/live-chart";
import type { Board } from "../board-types";
import type { Ohlc } from "../chart";
import { walkThrough } from "../walk";
import { period, tested } from "./tested";

/** The average of the last n closes at a candle. */
const mean = (candles: Ohlc[], n: number, i: number) => candles.slice(i - n + 1, i + 1).reduce((sum, c) => sum + c.close, 0) / n;
const average = (candles: Ohlc[], n: number): NonNullable<ChartData["lines"]> => candles.slice(n).map((_, i) => ({ from: [i + n - 1, mean(candles, n, i + n - 1)], to: [i + n, mean(candles, n, i + n)], tone: "gold" }));

const late = walkThrough([100, 114, 97, 104], 9, 26);
const lag = 6;
/** The candle where the average itself is highest: some candles after the price. */
const turn = late.reduce((best, _, i) => (i >= lag - 1 && (best < 0 || mean(late, lag, i) > mean(late, lag, best)) ? i : best), -1);

const board = (t: (en: string, hi: string) => string, locale: Locale): Board => {
  const ex = locale === "en" ? { price: 500, atr: 12, stop: 482, start: 3.6 } : { price: 800, atr: 20, stop: 770, start: 3.75 };
  const calm = walkThrough([452, 470, 463, 484, 478, 500].map((p) => (p * ex.price) / 500), 6, 9);
  return {
    hook: {
      alt: t("A falling chart. Three times RSI comes back above 30 and says buy, and each time price falls further. Example. In our 993 real cases this signal worked 40.6% of the time, random entries 45.4%.", "Girta hua chart. Teen baar RSI 30 ke upar lautkar bolta hai khareedo, aur har baar price aur girta hai. Example. Hamare 993 asli case mein yeh signal 40.6% chala, tukka 45.4%."),
      tag: "Example",
      art: { kit: "chart", upto: [32], chart: { candles: walkThrough([120, 108, 111.5, 101, 104.5, 94, 97, 88, 86.5], 4, 13), marks: [{ at: 4, text: t("RSI: buy", "RSI: lo"), below: true }, { at: 12, text: t("RSI: buy", "RSI: lo"), below: true }, { at: 20, text: t("RSI: buy", "RSI: lo"), below: true }], alt: "" } },
    },
    panels: [
      {
        part: 0,
        flood: "night",
        term: ["Indicator", t("a line calculated from past candles", "purani candles se nikli hui line")],
        beats: [t("Price turns here.", "Price yahan mudta hai."), t("The average turns later. It is made from the same candles.", "Average baad mein mudta hai. Woh inhi candles se bana hai.")],
        alt: t(`Price reaches its top and turns down. The average of the last ${lag} closes keeps rising and turns only ${turn - 8} candles later. An indicator cannot know anything the candles do not.`, `Price choti par pahunchkar neeche mudta hai. Pichhle ${lag} close ka average chadhta rehta hai aur ${turn - 8} candle baad mudta hai. Indicator ko candles se zyada kuch pata nahi.`),
        tag: "Example",
        art: {
          kit: "chart",
          upto: [27],
          chart: { candles: late, lines: average(late, lag), marks: [{ at: 8, text: t("Price turns", "Price muda") }, { at: turn, text: t("Average turns", "Average muda"), below: true }], alt: "" },
          showAt: { marks: [0, 1], lines: Array<number>(late.length).fill(1) },
        },
      },
      {
        part: 1,
        flood: "gold",
        kind: "try",
        words: "right",
        term: ["RSI", t("recent gains against recent losses, from 0 to 100", "haal ki badhat aur girawat ka hisaab, 0 se 100")],
        beats: [t("75 means it has mostly gone up lately. Nothing more.", "40 matlab haal mein thodi zyada girawat rahi. Bas itna.")],
        alt: t("RSI is 100 times the average gain, divided by average gain plus average loss. ₹3 of gain and ₹1 of loss give 75: mostly up lately, no promise about what comes next.", "RSI yaani 100 guna average gain, bhaag average gain plus average loss. ₹2 gain aur ₹3 loss se 40: thodi zyada girawat, aage ka koi vaada nahi."),
        hand: t("Change the gain and the loss", "Gain aur loss badlo"),
        tag: "Example",
        art: { kit: "machine", sum: "rsi", inputs: [{ label: t("Avg gain", "Avg gain"), min: 0.5, max: 10, step: 0.5, start: locale === "en" ? 3 : 2, show: "₹{n}" }, { label: t("Avg loss", "Avg loss"), min: 0.5, max: 10, step: 0.5, start: locale === "en" ? 1 : 3, show: "₹{n}" }], out: { name: t("RSI, on a scale of 0 to 100", "RSI, 0 se 100 ke beech"), show: "{n}" } },
      },
      {
        part: 2,
        flood: "red",
        kind: "mistake",
        beats: [t("\"It fell a lot, so it must bounce.\" That did worse than random entries.", "\"Bahut gira, ab uchhlega.\" Yeh tukke se bhi kharab nikla.")],
        alt: t("993 RSI signals on Bitcoin and Ethereum: buy when RSI comes back above 30, sell when it comes back below 70. 40.6% worked. Random entries worked 45.4% of the time.", "Bitcoin aur Ethereum par 993 RSI signal: RSI 30 ke upar laute to khareedo, 70 ke neeche laute to becho. 40.6% chale. Tukka 45.4% chala."),
        tag: period(t),
        art: tested("rsi-30-70-4h", t),
      },
      {
        part: 3,
        flood: "room",
        words: "right",
        term: ["ATR", t("the size of an ordinary candle", "aam candle kitni badi hoti hai")],
        beats: [t("Job one: name the trend. Price is above its 20-candle average, so it points up.", "Pehla kaam: trend ka naam. Price 20 candle ke average ke upar, yaani upar."), t("Job two: measure normal. The stop stands outside one ordinary candle.", "Doosra kaam: normal naapo. Stop ek aam candle se bahar.")],
        alt: t("A rising chart with a 20-candle average below the price: the trend is up. A band shows one ATR, ₹12, below ₹500. The stop at ₹482 is 1.5 ATR away, outside that band. Neither says buy.", "Chadhta chart, 20 candle ka average price ke neeche: trend upar. ₹800 ke neeche ek ATR, ₹20, ki patti. Stop ₹770 par, 1.5 ATR door, patti ke bahar. Dono mein se kisi ne khareedo nahi bola."),
        tag: "Example",
        art: {
          kit: "chart",
          upto: [30],
          chart: {
            candles: calm,
            lines: average(calm, 20),
            zones: [{ low: ex.price - ex.atr, high: ex.price, from: 22, tone: "room", label: "1 ATR" }],
            levels: [{ price: ex.stop, label: `Stop ₹${ex.stop}`, tone: "down", from: 22 }],
            alt: "",
          },
          showAt: { zones: [1], levels: [1] },
        },
      },
      {
        part: 5,
        flood: "green",
        beats: [t("₹18 of room is 3.6%. With ₹400 to risk, the trade is ₹10,256.", "₹30 ki jagah, yaani 3.75%. ₹400 ke risk par trade ₹9,877.")],
        alt: t("Price ₹500, ATR ₹12, stop 1.5 ATR away at ₹482, or 3.6%. With 0.30% costs and ₹400 to lose, the largest trade is about ₹10,256. A wider stop makes the trade smaller, the loss stays ₹400.", "Price ₹800, ATR ₹20, stop 1.5 ATR door ₹770 par, yaani 3.75%. Kharcha 0.30%, loss ₹400 tak, to sabse bada trade lagbhag ₹9,877. Stop door karo to trade chhota, loss ₹400 hi."),
        hand: t("Drag the stop distance", "Stop ki doori kheencho"),
        tag: "Example",
        art: { kit: "scale", risk: 400, costs: 0.3, grip: { label: t("Stop distance", "Stop ki doori"), min: 1.5, max: 9, step: 0.15, start: ex.start, show: "{n}%" }, words: { trade: t("Your trade", "Tumhara trade"), loss: t("If you are wrong", "Galat nikle to") } },
      },
    ],
  };
};
export default board;
