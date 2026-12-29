import type { Board } from "../board-types";
import { walkThrough } from "../walk";

const board = (t: (en: string, hi: string) => string): Board => ({
  hook: {
    alt: t("A coin bought at ₹100 with a planned exit at ₹95. At 11 pm price is below ₹95 and the exit is ignored. Later it is at ₹86 and the trade is still open. A plan written while calm decides this in advance.", "₹100 par liya coin, ₹95 par nikalne ka plan. Raat 11 baje price ₹95 ke neeche hai, par nikle nahi. Baad mein ₹86, trade ab bhi khula. Shaant waqt mein likha plan yeh faisla pehle hi kar deta hai."),
    tag: "Example",
    flood: "red",
    art: {
      kit: "chart",
      chart: {
        alt: "",
        candles: walkThrough([99, 100, 102, 98, 93, 94.5, 90, 86], 5, 52),
        levels: [{ price: 100, label: t("Bought ₹100", "Liya ₹100"), tone: "plain", from: 4 }, { price: 95, label: t("Plan: out at ₹95", "Plan: ₹95 par bahar"), tone: "gold", from: 4 }],
        marks: [{ at: 24, text: t("11 pm: \"it'll recover\"", "Raat 11: \"wapas aayega\"") }, { at: 34, text: t("Still in: ₹86", "Ab bhi andar: ₹86"), below: true }],
      },
      upto: [35],
    },
  },
  panels: [
    {
      part: 0,
      flood: "night",
      beats: [t("What you trade, and when you look.", "Kya trade karoge, aur kab dekhoge."), t("What gets you in, and what takes you out.", "Andar kab jaoge, aur bahar kab aaoge."), t("What you risk, and when you stop.", "Kitna risk, aur kab band karoge.")],
      alt: t("One page with eight lines and an example answer for each: what, when, enter if, loss exit, other exit, risk, stop for the day, do nothing. It shows how to write a plan. It is not a strategy to copy.", "Ek panna, aath line, har ek ka example jawaab: kya, kab, entry kab, loss par exit, warna exit, risk, din kab band, kab kuch nahi. Yeh likhne ka tareeka hai, copy karne wali strategy nahi."),
      tag: t("Example, not a strategy to copy", "Example, copy karne wali strategy nahi"),
      art: {
        kit: "sheet",
        title: t("My plan", "Mera plan"),
        rows: [
          { left: t("1. What", "1. Kya"), right: "BTC, ETH, spot" },
          { left: t("2. When", "2. Kab"), right: t("4-hour chart, 9:35 pm", "4-hour chart, raat 9:35") },
          { left: t("3. Enter if", "3. Entry tab"), right: t("trend up, close above my zone", "trend upar, zone ke upar close"), beat: 1 },
          { left: t("4. Loss exit", "4. Loss par exit"), right: t("4-hour close below the zone", "zone ke neeche 4-hour close"), beat: 1 },
          { left: t("5. Other exit", "5. Warna exit"), right: t("after 30 candles", "30 candle ke baad"), beat: 1 },
          { left: t("6. Risk", "6. Risk"), right: t("₹400 per trade", "₹400 per trade"), beat: 2 },
          { left: t("7. Day over", "7. Din band"), right: t("2 losses", "2 loss"), beat: 2 },
          { left: t("8. Do nothing", "8. Kuch nahi"), right: t("slept badly, travelling", "neend kharab, safar"), beat: 2 },
        ],
      },
    },
    {
      part: 2,
      flood: "red",
      kind: "mistake",
      words: "right",
      beats: [t("Writing a line that needs your mood. A friend could not follow it.", "Aisi line likhna jise mood chahiye. Dost use follow nahi kar paayega."), t("A price, a time or an amount. Now anyone could follow it.", "Price, time ya rakam. Ab koi bhi follow kar lega.")],
      alt: t("Two columns. \"Looks strong\" and \"feels right\" are not rules, because they need your mood. \"Close above ₹90\", \"9:35 pm\" and \"₹400 risk\" are rules, because a friend could follow them without calling you.", "Do column. \"Strong lage\" aur \"sahi lage\" rule nahi hain, unhe mood chahiye. \"₹90 upar close\", \"raat 9:35\" aur \"₹400 risk\" rule hain, dost bina phone kiye follow kar lega."),
      art: {
        kit: "bins",
        bins: [{ name: t("Not a rule", "Rule nahi"), ink: "down", say: t("needs your mood", "mood chahiye") }, { name: t("A rule", "Rule"), ink: "up", say: t("a friend can follow", "dost bhi kar le") }],
        items: [{ name: t("Looks strong", "Strong lage"), bin: 0, beat: 0 }, { name: t("Feels right", "Sahi lage"), bin: 0, beat: 0 }, { name: t("Close over ₹90", "₹90 upar close"), bin: 1, beat: 1 }, { name: t("9:35 pm", "Raat 9:35"), bin: 1, beat: 1 }, { name: "₹400 risk", bin: 1, beat: 1 }],
      },
    },
    {
      part: 3,
      flood: "room",
      beats: [t("Neither target nor stop is hit. The trade just sits there.", "Na target aaya, na stop laga. Trade bas latka hai."), t("After 30 candles your time limit ends it.", "30 candle baad time limit ise band karti hai.")],
      alt: t("Price moves sideways between target and stop for 30 candles. Then the time limit closes the trade. In our pattern study, for some patterns about one case in seven was still undecided after 30 candles.", "Price 30 candle tak target aur stop ke beech sideways chalta hai. Phir time limit trade band karti hai. Hamari study ke kuch patterns mein lagbhag saat mein ek case 30 candle baad bhi latka tha."),
      term: ["Target", t("the price where you take your profit", "woh price jahan profit lete ho")],
      tag: "Example",
      art: {
        kit: "chart",
        chart: { alt: "", candles: walkThrough([100, 101.4, 99.4, 101, 99.8, 100.4], 6, 34), levels: [{ price: 106, label: "Target", tone: "up" }, { price: 94, label: "Stop", tone: "down" }], marks: [{ at: 29, text: t("Candle 30: out", "Candle 30: bahar") }] },
        upto: [18, 30],
        showAt: { marks: [1] },
      },
    },
    {
      part: 4,
      flood: "gold",
      kind: "try",
      words: "right",
      beats: [t("Skip a doubtful ₹20,000 trade. The costs are saved for certain.", "Doubt wala ₹20,000 ka trade chhodo. Kharcha pakka bacha.")],
      alt: t("A sum for a skipped ₹20,000 trade: ₹60 of costs saved for certain, plus the ₹400 it would have lost at the stop, makes ₹460.", "Chhode hue ₹20,000 ke trade ka hisaab: ₹60 kharcha pakka bacha, aur stop lagta to ₹400 aur jaate. Kul ₹460."),
      hand: t("Drag what the mistake would have cost", "Galti kitne ki padti, badlo"),
      tag: "Example",
      art: { kit: "machine", inputs: [{ label: t("Costs", "Kharcha"), min: 0, max: 120, step: 10, start: 60, show: "₹{n}" }, { label: t("Loss at the stop", "Stop par loss"), min: 0, max: 1000, step: 50, start: 400, show: "₹{n}" }], sum: "total", out: { name: t("not lost, by doing nothing", "bacha, kuch na karke"), show: "₹{n}" } },
    },
  ],
});
export default board;
