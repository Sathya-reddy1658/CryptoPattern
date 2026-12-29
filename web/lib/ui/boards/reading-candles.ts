import facts from "@/study/lesson-facts.json";
import type { Board } from "../board-types";
import { real } from "./pieces";

const board = (t: (en: string, hi: string) => string): Board => {
  // 31 May to 5 June 2026: 31 candles, 9 of them green, from 73,655 down to 60,300.
  const fall = real("hammer", "failed");
  const green = (coin: "BTCUSDT" | "ETHUSDT") => Math.round(facts[coin].green4h * 1000);
  const day = { open: 64143, high: 64540, low: 61384, close: 64363, money: "$" };
  const words = { path: t("path: example", "raasta: example"), open: "Open", high: "High", low: "Low", close: "Close", green: t("Closed above its open: green", "Close open se upar: hari"), red: t("Closed below its open: red", "Close open se neeche: laal"), drag: t("Move the price", "Price hilao") };
  const sides = (n: number) => [{ n, ink: "up" as const, word: t("closed green", "hari band") }, { n: 1000 - n, ink: "down" as const, word: t("closed red", "laal band") }];
  return {
    hook: {
      alt: t("One real 4-hour Bitcoin candle from 4 June 2026. It opened at $64,143, fell to $61,384, and closed at $64,363. The highest price was $64,540. A small body with a long wick below it.", "4 June 2026 ki ek asli 4-hour Bitcoin candle. $64,143 par khuli, $61,384 tak giri, $64,363 par band. Sabse upar $64,540. Chhoti body, neeche lambi wick."),
      tag: t("Bitcoin, 4 June 2026, 4 hours", "Bitcoin, 4 June 2026, 4 ghante"),
      art: { kit: "candle", ...day, words },
    },
    panels: [
      {
        part: 0,
        flood: "room",
        kind: "try",
        words: "right",
        beats: [t("The body runs from open to close. The wicks show how far price went and came back.", "Body open se close tak. Wick batati hai price kahan tak jaakar lauta.")],
        term: ["Wick", t("the thin line: prices that were reached but not kept", "patli line: jahan price gaya par ruka nahi")],
        alt: t("The same candle, ready to be rebuilt. Open $64,143. Move the price down to $61,384 and back up to $64,363, and a small green body with a long lower wick remains.", "Wahi candle, dobara banane ke liye. Open $64,143. Price $61,384 tak le jao, phir $64,363 par lao: chhoti hari body aur neeche lambi wick bachti hai."),
        hand: t("Drag the price down, then back up", "Price neeche kheencho, phir wapas upar"),
        tag: t("Bitcoin, 4 June 2026", "Bitcoin, 4 June 2026"),
        art: { kit: "candle", ...day, build: true, words },
      },
      {
        part: 1,
        flood: "gold",
        beats: [t("It can't tell you what comes next. Green or red is close to a coin toss.", "Aage kya hoga, candle nahi batati. Hari ya laal, lagbhag sikka uchhalne jaisa.")],
        term: [t("4-hour candle", "4-hour candle"), t("one candle for every four hours of trading", "har chaar ghante ki ek candle")],
        alt: t(`Out of every 1,000 Bitcoin 4-hour candles since August 2017, ${green("BTCUSDT")} closed green and ${1000 - green("BTCUSDT")} red. For Ethereum it was ${green("ETHUSDT")} and ${1000 - green("ETHUSDT")}. Both sit almost on the 50% line.`, `August 2017 se Bitcoin ki har 1,000 4-hour candle mein ${green("BTCUSDT")} hari aur ${1000 - green("BTCUSDT")} laal band hui. Ethereum mein ${green("ETHUSDT")} aur ${1000 - green("ETHUSDT")}. Dono 50% ki line ke bilkul paas.`),
        hand: t("Tap to switch the coin", "Coin badalne ke liye tap karo"),
        tag: t("4-hour candles, Aug 2017 to Sep 2026", "4-hour candles, Aug 2017 se Sep 2026"),
        art: {
          kit: "count",
          total: 1000,
          unit: t("out of every 1,000 candles", "har 1,000 candle mein se"),
          sets: [{ name: "Bitcoin", parts: sides(green("BTCUSDT")) }, { name: "Ethereum", parts: sides(green("ETHUSDT")) }],
          chance: { at: 0.5, word: t("Coin toss: 50%", "Sikka: 50%") },
        },
      },
      {
        part: 2,
        flood: "night",
        words: "right",
        beats: [t("Bitcoin loses 18% in under six days.", "Bitcoin chhe din se kam mein 18% gira."), t("Nine of these candles were green. The fall didn't care.", "Inmein se nau candle hari thi. Girawat phir bhi nahi ruki.")],
        alt: t("Bitcoin's 4-hour chart from 31 May to 5 June 2026. Price falls 18%, from $73,655 to $60,300. Nine of the 31 candles are green, three of them marked.", "Bitcoin ka 4-hour chart, 31 May se 5 June 2026. Price $73,655 se $60,300, yaani 18% neeche. 31 mein se nau candle hari, teen par nishaan hai."),
        tag: t("Bitcoin, 31 May to 5 June 2026", "Bitcoin, 31 May se 5 June 2026"),
        art: {
          kit: "chart",
          upto: [31],
          chart: { candles: fall, marks: [{ at: 6, text: t("Green", "Hari") }, { at: 15, text: t("Green", "Hari") }, { at: 23, text: t("Green", "Hari") }], alt: "" },
          showAt: { marks: [1, 1, 1] },
        },
      },
      {
        part: 3,
        flood: "red",
        kind: "mistake",
        beats: [t("A 4-hour candle opens. Nothing is decided.", "4-hour candle khuli. Abhi kuch tay nahi."), t("Two hours in, it is green. People start buying.", "Do ghante baad hari hai. Log khareedne lagte hain."), t("Ten minutes left and still green. It can still close red.", "Das minute bache, ab bhi hari. Phir bhi laal band ho sakti hai.")],
        alt: t("The life of one 4-hour candle. It opens at 0:00, is green after two hours, and still green at 3:50. At 4:00 it can close green or red. Until then there is nothing to decide on.", "Ek 4-hour candle ka safar. 0:00 par khuli, do ghante baad hari, 3:50 par bhi hari. 4:00 par hari bhi band ho sakti hai, laal bhi. Tab tak koi faisla nahi."),
        tag: "Example",
        art: {
          kit: "road",
          stops: [
            { name: "0:00", say: t("candle opens", "candle khuli"), ink: "plain" },
            { name: "2:00", say: t("green so far", "abhi tak hari"), ink: "up" },
            { name: "3:50", say: t("still green", "ab bhi hari"), ink: "up" },
          ],
          ends: [
            { name: t("closes above open", "open se upar band"), value: t("Green", "Hari"), ink: "up" },
            { name: t("closes below open", "open se neeche band"), value: t("Red", "Laal"), ink: "down" },
          ],
        },
      },
    ],
  };
};
export default board;
