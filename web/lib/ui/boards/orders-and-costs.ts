import type { Board } from "../board-types";
import { walkThrough } from "../walk";

const board = (t: (en: string, hi: string) => string): Board => ({
  hook: {
    alt: t("A price falls from ₹100 and jumps from ₹95.50 straight to ₹93, past a stop set at ₹95. One kind of stop sells near ₹93. The other finds no buyer at its limit and still holds at ₹85.", "Price ₹100 se girta hai aur ₹95.50 se seedha ₹93 par aata hai, ₹95 ke stop ke paar. Ek stop ₹93 ke paas bech deta hai. Doosre ko apne limit par buyer nahi milta, aur ₹85 par bhi coin pakde hai."),
    tag: "Example",
    flood: "red",
    art: {
      kit: "chart",
      chart: {
        alt: "",
        candles: [...walkThrough([100, 101, 98, 95.5], 5, 43), ...walkThrough([93, 91, 92, 85], 5, 44)],
        levels: [{ price: 95, label: t("Stop set at ₹95", "Stop ₹95 par"), tone: "gold" }],
        marks: [{ at: 15, text: t("One sold: ₹93", "Ek bika: ₹93") }, { at: 29, text: t("One didn't: ₹85", "Ek nahi: ₹85"), below: true }],
      },
      upto: [30],
    },
  },
  panels: [
    {
      part: 0,
      flood: "night",
      kind: "try",
      beats: [t("Buy ₹10,000 of a coin, sell one second later. The price never moved.", "₹10,000 ka coin lo, ek second baad bech do. Price hila tak nahi.")],
      alt: t("A sum: ₹10,000 minus ₹40 for the gap between the buying and selling price, minus ₹20 in fees, leaves ₹9,940. Every trade starts 0.6% behind.", "Hisaab: ₹10,000 mein se ₹40 do price ke gap mein, ₹20 fees mein, bache ₹9,940. Har trade 0.6% peeche se shuru hota hai."),
      term: ["Spread", t("the gap between the buying and the selling price", "khareedne aur bechne ke price ka gap")],
      hand: t("Drag the gap. Small coins have wide ones.", "Gap badhao. Chhote coin mein bada hota hai."),
      tag: "Example",
      art: { kit: "machine", inputs: [{ label: t("You put in", "Lagaya"), min: 1000, max: 20_000, step: 1000, start: 10_000, show: "₹{n}" }, { label: t("The gap", "Gap"), min: 0, max: 500, step: 10, start: 40, show: "₹{n}" }, { label: "Fees", min: 0, max: 100, step: 5, start: 20, show: "₹{n}" }], sum: "left", out: { name: t("left, one second later", "ek second baad bacha"), show: "₹{n}" } },
    },
    {
      part: 1,
      flood: "room",
      words: "right",
      beats: [t("Market: fill me now, at any price.", "Market: abhi do, jo rate ho."), t("Limit: ₹98 or better. I'll wait, even if it never comes.", "Limit: ₹98 ya sasta. Ruk jaunga, chahe na mile."), t("Stop: if price touches ₹95, get me out.", "Stop: ₹95 chhue to nikaalo mujhe.")],
      alt: t("One chart, three orders. A market order fills at once at ₹100. A limit order waits at ₹98 and fills when price dips there. A stop at ₹95 stays silent because price never touches it.", "Ek chart, teen order. Market order turant ₹100 par bharta hai. Limit ₹98 par rukta hai aur price wahan aate hi bharta hai. ₹95 ka stop chup rehta hai, kyunki price wahan pahuncha hi nahi."),
      term: ["Stop", t("the price where you admit you were wrong and get out", "woh price jahan maan lete ho ki galat the, aur nikalte ho")],
      tag: "Example",
      art: {
        kit: "chart",
        chart: {
          alt: "",
          candles: walkThrough([103, 101, 102.5, 100, 97.6, 101, 105], 5, 42),
          levels: [{ price: 100, label: "Market ₹100", tone: "plain", from: 14 }, { price: 98, label: "Limit ₹98", tone: "gold", from: 14 }, { price: 95, label: "Stop ₹95", tone: "down", from: 14 }],
        },
        upto: [15, 20, 30],
        showAt: { levels: [0, 1, 2] },
      },
    },
    {
      part: 2,
      flood: "red",
      kind: "mistake",
      beats: [t("Not knowing which stop you placed. At ₹93 both are down ₹700.", "Pata na hona ki kaunsa stop lagaya. ₹93 par dono ₹700 neeche."), t("Stop-market is out. Stop-limit found no buyer at ₹94.80 and falls on to ₹85.", "Stop-market bahar. Stop-limit ko ₹94.80 par buyer nahi mila, ₹85 tak gira.")],
      alt: t("100 coins bought at ₹100. The stop-market order sold near ₹93 and its loss stays at ₹700. The stop-limit order was not filled, and at ₹85 the loss is ₹1,500.", "₹100 par liye 100 coin. Stop-market ₹93 ke paas bik gaya, loss ₹700 par ruka. Stop-limit bika hi nahi, aur ₹85 par loss ₹1,500."),
      term: ["Stop-limit", t("a stop that sells only at your limit or better", "stop jo sirf tumhare limit ya behtar par bechta hai")],
      tag: "Example",
      art: { kit: "stacks", top: 1500, stacks: [{ name: "Stop-market", ink: "gold", at: [700], note: [t("sold near ₹93", "₹93 ke paas bika")] }, { name: "Stop-limit", ink: "down", at: [700, 1500], note: [t("not sold at ₹93", "₹93 par nahi bika"), t("still held at ₹85", "₹85 par bhi pakda hai")] }] },
    },
    {
      part: 4,
      flood: "gold",
      words: "right",
      beats: [t("Three trades a day at ₹30 each. In 20 days, ₹1,800 of ₹10,000 is gone.", "Din mein teen trade, har ek ₹30. 20 din mein ₹10,000 se ₹1,800 gaye.")],
      alt: t("₹10,000 drawn as 1,000 squares of ₹10. Costs take ₹90 after one day, ₹450 after five days and ₹1,800 after 20 days. That is 18%, before being right or wrong.", "₹10,000, yaani ₹10 ke 1,000 khaane. Kharcha ek din mein ₹90, paanch din mein ₹450, 20 din mein ₹1,800. Yeh 18% hai, sahi galat se pehle hi."),
      hand: t("Tap through the days", "Din par tap karo"),
      tag: "Example",
      art: {
        kit: "count",
        total: 1000,
        unit: t("squares of ₹10 each", "khaane, har ek ₹10"),
        sets: [1, 5, 20].reverse().map((d) => ({ name: d === 1 ? t("1 day", "1 din") : t(`${d} days`, `${d} din`), parts: [{ n: d * 9, ink: "down" as const, word: t(`gone: ₹${(d * 90).toLocaleString("en-IN")}`, `gaya: ₹${(d * 90).toLocaleString("en-IN")}`) }, { n: 1000 - d * 9, ink: "grey" as const, word: t(`left: ₹${(10_000 - d * 90).toLocaleString("en-IN")}`, `bacha: ₹${(10_000 - d * 90).toLocaleString("en-IN")}`) }] })),
      },
    },
  ],
});
export default board;
