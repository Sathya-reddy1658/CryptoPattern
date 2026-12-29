import course from "@/study/course-facts.json";
import type { Board } from "../board-types";
import type { Ohlc } from "../chart";
import { walkThrough } from "../walk";

const { biggest100, biggestCandle: big } = course.news;
const candle = (open: number, high: number, low: number, close: number): Ohlc => ({ open, high, low, close });
const calm = walkThrough([100, 100.8, 100.1, 100.6], 5, 48);

const board = (t: (en: string, hi: string) => string): Board => ({
  hook: {
    alt: t("Bitcoin, 13 March 2020, 5:30 to 9:30 in the morning in India. One candle opened at $4,800, fell to $3,782, rose to $5,523 and closed at $5,167.", "Bitcoin, 13 March 2020, India mein subah 5:30 se 9:30. Ek hi candle: $4,800 par khuli, $3,782 tak giri, $5,523 tak chadhi, $5,167 par band hui."),
    tag: t("Bitcoin, 13 March 2020", "Bitcoin, 13 March 2020"),
    art: { kit: "candle", open: big.open, high: big.high, low: big.low, close: big.close, money: "$", words: { open: t("Open", "Khula"), path: t("path: example", "raasta: example"), high: t("High", "High"), low: t("Low", "Low"), close: t("Close", "Band"), green: t("One candle, four hours", "Ek candle, chaar ghante"), red: t("One candle, four hours", "Ek candle, chaar ghante"), drag: t("Price", "Price") } },
  },
  panels: [
    {
      part: 0,
      flood: "night",
      words: "right",
      beats: [t("Bitcoin's 100 biggest candles. 96 came after a day that was already restless.", "Bitcoin ki 100 sabse badi candle. 96 bechain din ke baad aayi.")],
      alt: t("100 squares for the 100 biggest 4-hour Bitcoin candles. 96 followed a restless day, 4 followed a quiet one. Before an ordinary candle, a restless day comes about 48% of the time. It is a warning, not a forecast.", "100 khaane, Bitcoin ki 100 sabse badi 4 ghante wali candle. 96 bechain din ke baad aayi, 4 shaant din ke baad. Aam candle se pehle bechain din lagbhag 48% baar hota hai. Yeh chetavani hai, bhavishyavani nahi."),
      tag: t("Bitcoin, August 2017 to September 2026", "Bitcoin, August 2017 se September 2026"),
      art: { kit: "count", total: 100, unit: t("biggest candles", "sabse badi candle"), sets: [{ name: t("Biggest", "Sabse badi"), parts: [{ n: 100 - biggest100.quietDayBefore, ink: "gold", word: t("after a restless day", "bechain din ke baad") }, { n: biggest100.quietDayBefore, ink: "grey", word: t("after a quiet day", "shaant din ke baad") }] }], chance: { at: 1 - biggest100.quietDayBeforeAnyCandle, word: t("Before an ordinary candle: 48%", "Aam candle se pehle: 48%") } },
    },
    {
      part: 1,
      flood: "room",
      kind: "try",
      beats: [t("Compare the last six candles with the ones before. Bigger? Today is restless.", "Pichhli chhe candle ko unse pehle wali se milao. Badi hain? Aaj bechain din hai.")],
      alt: t("Two charts on the same scale. On the quiet day the last six candles are as small as the ones before. On the restless day all six are clearly larger. Then trade half the size, or not at all.", "Do chart, ek hi scale par. Shaant din mein aakhri chhe candle pehle jaisi chhoti hain. Bechain din mein chhe ki chhe saaf badi hain. Tab size aadha karo, ya trade mat karo."),
      hand: t("Pull the line: quiet day, restless day", "Line kheencho: shaant din, bechain din"),
      tag: "Example",
      art: {
        kit: "swipe",
        left: { name: t("Quiet", "Shaant"), chart: { alt: "", candles: [...calm, ...walkThrough([100.6, 100.1, 100.7], 3, 51)], zones: [{ low: 96.6, high: 103, from: 15, to: 20, label: t("last six", "aakhri chhe"), tone: "gold" }] } },
        right: { name: t("Restless", "Bechain"), chart: { alt: "", candles: [...calm, candle(100.6, 102.4, 99.6, 101.8), candle(101.8, 102.6, 98.8, 99.4), candle(99.4, 102.2, 98.2, 101.4), candle(101.4, 102, 97.4, 98.2), candle(98.2, 101, 97, 100.2), candle(100.2, 101.6, 97.8, 98.6)], zones: [{ low: 96.6, high: 103, from: 15, to: 20, label: t("last six", "aakhri chhe"), tone: "gold" }] } },
        drag: t("Compare quiet and restless", "Shaant aur bechain milao"),
      },
    },
    {
      part: 2,
      flood: "red",
      kind: "mistake",
      words: "right",
      beats: [t("Treating the stop as a promise. The plan: out at ₹97.", "Stop ko vaada samajhna. Plan: ₹97 par bahar."), t("Price jumps past it. The first buyer waits at ₹95.", "Price uske paar kood gaya. Pehla buyer ₹95 par mila."), t("On ₹20,000 you planned to lose ₹660. You lost ₹1,060.", "₹20,000 par ₹660 jaane the. Gaye ₹1,060.")],
      alt: t("A coin bought at ₹100 with a stop at ₹97. Price jumps from ₹98 to ₹95 and the order fills there. On a ₹20,000 trade with ₹60 of costs, the loss is ₹1,060 instead of the planned ₹660.", "₹100 par liya coin, stop ₹97. Price ₹98 se seedha ₹95 par aaya aur wahin bika. ₹20,000 ke trade par, ₹60 kharche ke saath, ₹660 ki jagah ₹1,060 gaye."),
      term: ["Slippage", t("the gap between your price and the price you get", "tumhare price aur mile hue price ka fark")],
      tag: "Example",
      art: {
        kit: "chart",
        chart: {
          alt: "",
          candles: [...walkThrough([99, 101, 100, 98], 5, 49), ...walkThrough([95, 93.6, 94.6], 5, 50)],
          levels: [{ price: 100, label: t("Bought ₹100", "Liya ₹100"), tone: "plain" }, { price: 97, label: "Stop ₹97", tone: "gold" }, { price: 95, label: t("Sold ₹95", "Bika ₹95"), tone: "down", from: 15 }],
          marks: [{ at: 24, text: t("Loss: ₹1,060", "Loss: ₹1,060"), below: true }],
        },
        upto: [15, 20, 25],
        showAt: { levels: [0, 0, 1], marks: [2] },
      },
    },
    {
      part: 3,
      flood: "gold",
      beats: [t("A stop 3% below was hit on the way down.", "3% neeche wala stop girte waqt hi lag gaya."), t("Whoever sold in fear at the bottom watched price climb 46%.", "Jisne dar ke sabse neeche becha, usne 46% chadhaai bahar se dekhi."), t("With 5x leverage and no stop, the account was gone before the climb.", "5x leverage, bina stop: chadhaai se pehle account khatam.")],
      alt: t("Three people in the candle of 13 March 2020. One was stopped out near $4,656, one sold at $3,782 before a 46% climb, one with 5x leverage was wiped out. The candle still closed higher, at $5,167.", "13 March 2020 ki candle mein teen log. Ek stop par lagbhag $4,656 par bahar, ek ne $3,782 par becha aur phir 46% chadhaai dekhi, ek 5x leverage ke saath khatam. Candle phir bhi upar band hui, $5,167 par."),
      term: ["5x leverage", t("trading with five times your own money", "apne paise se paanch guna bada trade")],
      tag: t("Bitcoin, 13 March 2020", "Bitcoin, 13 March 2020"),
      art: {
        kit: "sheet",
        title: t("Bought at $4,800", "$4,800 par liya"),
        rows: [{ left: t("Stop 3% below", "Stop 3% neeche"), right: t("out near $4,656", "$4,656 ke paas bahar"), ink: "down" }, { left: t("Sold at the bottom", "Sabse neeche becha"), right: t("$3,782, then +46%", "$3,782, phir +46%"), ink: "down", beat: 1 }, { left: t("5x, no stop", "5x, stop nahi"), right: t("wiped out", "account khatam"), ink: "down", beat: 2 }],
        total: { name: t("The candle closed at", "Candle band hui"), at: ["$5,167"], ink: ["up"] },
      },
    },
    {
      part: 4,
      flood: "night",
      words: "right",
      beats: [t("US news arrives in your evening. Know the hour, and decide before it.", "US ki news tumhari shaam mein aati hai. Time jaano, faisla pehle karo.")],
      alt: t("A 24-hour dial in India time. US inflation and jobs numbers usually come at 6:00 pm, or 7:00 pm in their winter. The US rate decision comes at 11:30 pm, or 12:30 am in their winter.", "India time ki 24 ghante wali ghadi. US mehngai aur naukri ke number aksar shaam 6:00 par, unki sardi mein 7:00 par. US byaaj dar ka faisla raat 11:30 par, unki sardi mein 12:30 par."),
      hand: t("Turn the hour", "Time ghumao"),
      tag: t("Usual times", "Aam taur ke time"),
      art: { kit: "clock", marks: [{ at: 18, name: t("US inflation and jobs", "US mehngai, naukri") }, { at: 19, name: t("The same, in US winter", "Wahi, US ki sardi mein") }, { at: 23.5, name: t("US rate decision", "US byaaj ka faisla") }, { at: 0.5, name: t("Rate decision, US winter", "Byaaj, US ki sardi mein") }], words: { now: "Time", india: "India" } },
    },
  ],
});
export default board;
