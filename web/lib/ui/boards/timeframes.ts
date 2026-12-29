import facts from "@/study/lesson-facts.json";
import type { Board } from "../board-types";
import { days, real } from "./pieces";

const board = (t: (en: string, hi: string) => string): Board => {
  const eaten = (time: "4h" | "1d") => Math.round((facts.settings.costs / facts.BTCUSDT.medianRange[time]) * 100);
  const bite = (time: "4h" | "1d") => [{ n: eaten(time), ink: "down" as const, word: t("eaten by costs", "kharcha kha gaya") }, { n: 100 - eaten(time), ink: "up" as const, word: t("left over", "bacha") }];
  // 7 to 20 August 2026: 84 candles of 4 hours are the same prices as 14 candles of a day.
  const small = real("rounding-bottom", "worked", 5, 88);
  return {
    hook: {
      alt: t("₹30,000 traded three times a day for 20 days costs ₹5,400. That is 18% of the ₹30,000, before one decision was right or wrong.", "₹30,000 ka trade, din mein teen baar, 20 din: kharcha ₹5,400. Yaani ₹30,000 ka 18%, sahi galat se pehle hi."),
      tag: "Example",
      art: {
        kit: "stacks",
        top: 30_000,
        stacks: [
          { name: t("Your trade, three times a day", "Tumhara trade, din mein teen baar"), ink: "plain", at: [30_000] },
          { name: t("Paid in costs after 20 days", "20 din mein sirf kharcha"), ink: "down", at: [5_400], note: [t("18% of it", "18%")] },
        ],
      },
    },
    panels: [
      {
        part: 0,
        flood: "room",
        kind: "try",
        words: "right",
        beats: [t("Small candles move less. Your cost stays the same, so it takes a bigger share.", "Chhoti candle kam hilti hai. Kharcha wahi rehta hai, to bada hissa le jaata hai.")],
        term: [t("Costs", "Kharcha"), t("fees and small losses on buying and selling, here 0.30%", "khareedne aur bechne ka kharcha, yahan 0.30%")],
        alt: t(`A normal Bitcoin candle split into 100 parts. On the 4-hour chart, costs of 0.30% take about ${eaten("4h")} of them. On the 1-day chart they take about ${eaten("1d")}.`, `Ek aam Bitcoin candle, 100 hisson mein. 4-hour chart par 0.30% kharcha lagbhag ${eaten("4h")} hisse le jaata hai. 1-day chart par lagbhag ${eaten("1d")}.`),
        hand: t("Tap to switch the timeframe", "Timeframe badalne ke liye tap karo"),
        tag: t("Bitcoin, Aug 2017 to Sep 2026", "Bitcoin, Aug 2017 se Sep 2026"),
        art: { kit: "count", total: 100, unit: t("parts of a normal candle", "hisse, ek aam candle ke"), sets: [{ name: t("4 hours", "4 ghante"), parts: bite("4h") }, { name: t("1 day", "1 din"), parts: bite("1d") }] },
      },
      {
        part: 1,
        flood: "gold",
        beats: [t("Little free time? The 1-day chart, once, at a fixed hour.", "Time kam hai? 1-day chart, din mein ek baar, fix time par."), t("Some free evenings? 4 hours, with 1 day for the big picture.", "Shaam ko thoda time? 4 hour, badi tasveer ke liye 1 day."), t("Tired or upset? No chart today.", "Thake ho ya mood kharab? Aaj chart nahi.")],
        term: ["Timeframe", t("how much time one candle covers", "ek candle kitne waqt ki")],
        alt: t("A small table. Job, college or family: the 1-day chart, once a day. Some free evenings: the 4-hour chart, two or three times. Tired or upset: close the app.", "Ek chhoti table. Job, college, ghar: 1-day chart, din mein ek baar. Shaam ko thoda time: 4-hour chart, do teen baar. Thake ho ya mood kharab: app band."),
        art: {
          kit: "sheet",
          title: t("Your day, your chart", "Tumhara din, tumhara chart"),
          rows: [
            { left: t("Job, college, family", "Job, college, ghar"), right: t("1 day, once", "1 day, ek baar") },
            { left: t("Some free evenings", "Shaam ko thoda time"), right: t("4 hours, 2-3 times", "4 hour, 2-3 baar"), beat: 1 },
            { left: t("Tired or upset", "Thake ho, mood kharab"), right: t("Close the app", "App band"), ink: "down", beat: 2 },
          ],
        },
      },
      {
        part: 2,
        flood: "night",
        words: "right",
        beats: [t("Start with the big chart. Which way is it going?", "Bade chart se shuru karo. Trend kidhar?"), t("Then the smaller one. Is there an entry that agrees?", "Phir chhota chart. Kya koi entry sehmat hai?")],
        term: ["Entry", t("the price at which you get into a trade", "woh price jahan trade mein ghuste ho")],
        alt: t("Two steps. First the 1-day chart: direction and zones. Then the 4-hour chart: an entry. If both agree, you plan the trade. If they disagree, you wait.", "Do step. Pehle 1-day chart: trend aur zone. Phir 4-hour chart: entry. Dono sehmat to trade plan karo. Dono alag to wait."),
        art: {
          kit: "road",
          stops: [
            { name: t("Big chart: 1 day", "Bada chart: 1 day"), say: t("Which way? Where are the zones?", "Trend kidhar? Zone kahan?") },
            { name: t("Small chart: 4 hours", "Chhota chart: 4 hour"), say: t("Is there an entry that agrees?", "Kya koi entry sehmat hai?") },
          ],
          ends: [
            { name: t("Both agree", "Dono sehmat"), value: "Plan", ink: "up" },
            { name: t("They disagree", "Dono alag"), value: "Wait", ink: "gold" },
          ],
        },
      },
      {
        part: 3,
        flood: "red",
        kind: "mistake",
        beats: [t("Planning to hold for weeks, but reading tiny candles. Same prices, six times the noise.", "Plan hafton ka, nazar chhoti candle par. Price wahi, shor chhe guna.")],
        alt: t("The same 14 days of Bitcoin twice. On the 4-hour chart they are 84 candles, on the 1-day chart 14. On a 5-minute chart they would be 4,032.", "Bitcoin ke wahi 14 din, do baar. 4-hour chart par 84 candle, 1-day chart par 14. 5-minute chart par 4,032 hoti."),
        hand: t("Drag: 84 candles or 14", "Kheencho: 84 candle ya 14"),
        tag: t("Bitcoin, 7 to 20 August 2026", "Bitcoin, 7 se 20 August 2026"),
        art: { kit: "swipe", left: { name: t("4 hours: 84", "4 ghante: 84"), chart: { candles: small, alt: "" } }, right: { name: t("1 day: 14", "1 din: 14"), chart: { candles: days(small), alt: "" } }, drag: t("Compare the two timeframes", "Dono timeframe milao") },
      },
    ],
  };
};
export default board;
