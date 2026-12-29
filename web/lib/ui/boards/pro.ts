import "server-only";
import type { Locale } from "@/lib/contracts";
import type { Board } from "../board-types";
import { walkThrough } from "../walk";

/**
 * The first picture of each PRO lesson. Made only from what is public in course.json (title, promise, opening, list)
 * and from sums anybody can do. Nothing from the closed lesson text belongs in this file.
 */
const hooks: Record<string, (t: (en: string, hi: string) => string) => Board["hook"]> = {
  "perpetuals-and-funding": (t) => ({
    alt: t("Two amounts after one flat month. The coin is still worth ₹10,000. The money of the person who held a long on it is down 10%, to ₹9,000.", "Ek seedhe mahine ke baad do rakam. Coin ab bhi ₹10,000 ka hai. Jisne us par long rakha, uska paisa 10% gir ke ₹9,000 reh gaya."),
    tag: "Example",
    flood: "gold",
    art: { kit: "stacks", top: 10_000, stacks: [{ name: t("The coin", "Coin"), ink: "grey", at: [10_000], note: [t("didn't move", "hila hi nahi")] }, { name: t("Your money", "Tumhara paisa"), ink: "gold", at: [10_000, 9_700, 9_300, 9_000], note: [t("day 1", "din 1"), t("day 10", "din 10"), t("day 20", "din 20"), t("a month later", "mahine baad")] }] },
  }),
  "open-interest": (t) => {
    const candles = walkThrough([100, 98, 104, 103, 112, 110, 121], 4, 8);
    return {
      alt: t("The same rising chart twice, candle for candle. On one side new traders are coming in, on the other trapped sellers are buying their way out. The price alone cannot tell you which.", "Ek hi chart do baar, candle dar candle. Ek taraf naye log aa rahe hain, doosri taraf phanse seller nikal rahe hain. Sirf price se pata nahi chalta."),
      hand: t("Pull the line. Spot the difference?", "Line kheencho. Koi fark dikha?"),
      tag: "Example",
      flood: "gold",
      art: { kit: "swipe", left: { name: t("New traders", "Naye log"), chart: { candles, alt: "" } }, right: { name: t("Trapped sellers", "Phanse seller"), chart: { candles, alt: "" } }, drag: t("Compare the two rallies", "Dono rally milao") },
    };
  },
  "reading-the-order-book": (t) => ({
    alt: t("Four groups of sellers: 8 coins at ₹100, 4 at ₹102, 3 at ₹105 and 12 at ₹110. The bigger your order, the dearer the last coin you get.", "Seller ke chaar jhund: 8 coin ₹100 par, 4 coin ₹102 par, 3 coin ₹105 par, 12 coin ₹110 par. Order jitna bada, aakhri coin utna mehnga."),
    hand: t("Drag your order", "Apna order kheencho"),
    tag: "Example",
    flood: "gold",
    art: { kit: "book", rows: [{ price: 100, coins: 8 }, { price: 102, coins: 4 }, { price: 105, coins: 3 }, { price: 110, coins: 12 }], grip: { label: t("You want", "Tumhe chahiye"), min: 1, max: 27, start: 14, show: t("{n} coins", "{n} coin") }, words: { last: "Last price", pay: t("You pay", "Tum dete ho"), each: t("₹{n} each", "₹{n} ek ka"), left: t("{n} left", "{n} bache") } },
  }),
  "trading-volatile-days": (t) => {
    const calm = walkThrough([100, 101, 100, 101.5, 100.5, 101], 4, 5);
    const open = calm.at(-1)!.close;
    const wild = { open, high: open + 0.6, low: open - 11.4, close: open - 10.1 };
    return {
      alt: t("Twenty small calm candles, then one red candle that falls 10% and is taller than everything before it.", "Bees chhoti shaant candle, phir ek laal candle jo 10% girti hai, pehle ki sab se badi."),
      tag: "Example",
      flood: "gold",
      art: { kit: "chart", chart: { candles: [...calm, wild], alt: "" }, upto: [calm.length, calm.length + 1] },
    };
  },
  "three-timeframe-walkthrough": (t) => ({
    alt: t("Two charts of the same coin at the same moment. The daily chart climbs, the 15-minute chart falls. They disagree.", "Ek hi coin ke do chart, ek hi waqt. Daily upar ja raha hai, 15 minute wala neeche. Dono alag bol rahe hain."),
    hand: t("Pull the line", "Line kheencho"),
    tag: "Example",
    flood: "gold",
    art: { kit: "swipe", left: { name: "Daily", chart: { candles: walkThrough([80, 88, 85, 97, 94, 108], 4, 12), alt: "" } }, right: { name: "15 min", chart: { candles: walkThrough([108, 104, 106, 99, 101, 94], 4, 9), alt: "" } }, drag: t("Compare the two charts", "Dono chart milao") },
  }),
  "scaling-out": (t) => ({
    alt: t("Ten coins bought at ₹100, first target ₹110. If price runs to ₹130, holding all makes ₹300 and selling half at the target makes ₹200. If price falls back to ₹100 instead, holding all makes nothing and selling half still makes ₹50. Before costs.", "Das coin ₹100 par, pehla target ₹110. Price ₹130 gaya to sab pakadne par ₹300, aadha target par bechne par ₹200. Price wapas ₹100 aaya to sab pakadne par kuch nahi, aadha bechne par ₹50. Kharche se pehle."),
    tag: "Example",
    flood: "gold",
    art: { kit: "stacks", top: 300, stacks: [{ name: t("Kept it all", "Sab pakda"), ink: "gold", at: [300, 0], note: [t("price ran to ₹130", "price ₹130 gaya"), t("price fell back to ₹100", "price wapas ₹100")] }, { name: t("Sold half at ₹110", "Aadha ₹110 par"), ink: "up", at: [200, 50], note: [t("price ran to ₹130", "price ₹130 gaya"), t("price fell back to ₹100", "price wapas ₹100")] }] },
  }),
  "trade-breakdowns": (t) => ({
    alt: t("One finished trade, sorted into three columns: plan, hands and luck.", "Ek khatam trade, teen hisson mein: plan, haath aur kismat."),
    tag: "Example",
    flood: "gold",
    art: { kit: "bins", bins: [{ name: "Plan", ink: "gold" }, { name: t("Hands", "Haath"), ink: "up" }, { name: t("Luck", "Kismat"), ink: "grey" }], items: [{ name: t("Stop set", "Stop tha"), bin: 0, beat: 0 }, { name: t("Late entry", "Late entry"), bin: 1, beat: 1 }, { name: t("Big size", "Bada size"), bin: 1, beat: 1 }, { name: "News", bin: 2, beat: 2 }] },
  }),
  "build-your-playbook": (t) => ({
    alt: t("A page from a journal with three setups. Two made money, the third quietly lost ₹1,450. Together they still show a profit of ₹650, so nobody noticed.", "Journal ka panna, teen setup. Do ne kamaya, teesre ne chupke se ₹1,450 khaye. Kul mila ke ₹650 ka fayda, isliye kisi ne dekha nahi."),
    tag: "Example",
    flood: "gold",
    art: { kit: "sheet", title: t("My last 30 trades", "Mere pichhle 30 trade"), rows: [{ left: "Setup A", right: "+₹1,200", ink: "up" }, { left: "Setup B", right: "+₹900", ink: "up" }, { left: "Setup C", right: "−₹1,450", ink: "down" }], mark: [{ beat: 2, rows: [2], as: "ring" }], total: { name: t("Together", "Kul"), at: ["+₹650"], ink: ["up"] } },
  }),
};
export const proHook = (slug: string, locale: Locale): Board["hook"] | null => hooks[slug]?.((en, hi) => (locale === "en" ? en : hi)) ?? null;
