import facts from "@/study/lesson-facts.json";
import type { Board } from "../board-types";
import { walkThrough } from "../walk";

const { days, dayFellFromOpenBy: fell } = facts.BTCUSDT;
const n = (v: number) => v.toLocaleString("en-IN");

const board = (t: (en: string, hi: string) => string): Board => ({
  hook: {
    alt: t("A price chart with a red liquidation line below it. At 20x the line is 5% away. At 5x it is 20% away, at 50x only 2%. More leverage pulls the line up to the price.", "Price chart, neeche liquidation ki laal line. 20x par line 5% door hai. 5x par 20%, 50x par sirf 2%. Leverage badhao, line price ke paas aati hai."),
    hand: t("Drag the leverage", "Leverage kheencho"),
    tag: "Example",
    art: { kit: "wall", price: 100, grip: { label: "Leverage", min: 2, max: 50, start: 20, show: "{n}x" }, words: { price: t("You buy here", "Yahan khareeda"), wall: t("Your money is gone", "Paisa khatam"), gap: t("fall, and you are out", "gira, aur tum bahar") } },
  },
  panels: [
    {
      part: 0,
      flood: "gold",
      kind: "try",
      term: ["Liquidation", t("the exchange closes your trade and keeps your deposit", "exchange trade band karta hai aur deposit rakh leta hai")],
      beats: [t("Leverage is trading with borrowed money. Divide 100 by it: that move ends the trade.", "Leverage yaani udhaar ka bada trade. 100 bhaag leverage: itni chaal, aur trade khatam.")],
      alt: t("100 divided by the leverage gives the move that wipes you out: about 20% at 5x, 10% at 10x, 5% at 20x and 2% at 50x. In reality it happens a little earlier.", "100 bhaag leverage, itni ulti chaal aur khatam: 5x par lagbhag 20%, 10x par 10%, 20x par 5%, 50x par 2%. Asal mein thoda pehle hi."),
      hand: t("Change the leverage", "Leverage badlo"),
      tag: "Example",
      art: { kit: "machine", sum: "wipe", inputs: [{ label: "Leverage", min: 2, max: 50, start: 20, show: "{n}x" }], out: { name: t("against you, and the money is gone", "ulta gaya, aur paisa khatam"), show: "{n}%" } },
    },
    {
      part: 1,
      flood: "night",
      words: "right",
      beats: [t(`${n(days)} real Bitcoin days. The red ones would have ended a trade opened that morning.`, `Bitcoin ke ${n(days)} asli din. Laal wale din subah khola trade khatam kar dete.`)],
      alt: t(`Every square is one day of Bitcoin. On ${n(fell["5pct"].days)} of ${n(days)} days price fell at least 5% below its opening price, enough to end a 20x buy trade: about one day in eight. At 50x it was ${n(fell["2pct"].days)} days, at 10x ${fell["10pct"].days}, at 5x ${fell["20pct"].days}.`, `Har khaana Bitcoin ka ek din. ${n(days)} mein se ${n(fell["5pct"].days)} din price apne open se 5% ya zyada gira, 20x ka buy trade khatam karne layak: lagbhag aath mein ek din. 50x par ${n(fell["2pct"].days)} din, 10x par ${fell["10pct"].days}, 5x par ${fell["20pct"].days}.`),
      hand: t("Tap a leverage", "Leverage chuno"),
      tag: t("Bitcoin, Aug 2017 to Sep 2026", "Bitcoin, Aug 2017 se Sep 2026"),
      art: {
        kit: "count",
        total: days,
        unit: t("days", "din"),
        sets: ([["20x", "5pct"], ["50x", "2pct"], ["10x", "10pct"], ["5x", "20pct"]] as const).map(([name, key]) => ({ name, parts: [{ n: fell[key].days, ink: "down", word: t("days that end the trade", "din trade khatam") }, { n: days - fell[key].days, ink: "grey", word: t("days it survives", "din bacha") }] })),
      },
    },
    {
      part: 2,
      flood: "red",
      kind: "mistake",
      beats: [t("You buy at ₹100 with 20x. You expect a rise.", "₹100 par 20x ke saath khareeda. Umeed: price chadhega."), t("Price dips 5%. The trade is closed and your deposit is gone.", "Price 5% gira. Trade band, deposit gaya."), t("Then it climbs 10%. You were right, but no longer in the trade.", "Phir 10% chadha. Tum sahi the, par trade mein nahi the.")],
      alt: t("Entry at ₹100. Price dips to ₹95 and the 20x trade is closed there. Then price climbs 10% to about ₹104, without you. Being right was not enough.", "Entry ₹100 par. Price ₹95 tak gira aur 20x wala trade wahin band. Phir price 10% chadhkar lagbhag ₹104, tumhare bina. Sirf sahi hona kaafi nahi tha."),
      tag: "Example",
      art: {
        kit: "chart",
        upto: [8, 12, 24],
        chart: {
          candles: walkThrough([97, 97.8, 100, 94.9, 98, 101, 104.4], 4, 20),
          levels: [{ price: 100, label: "Entry ₹100", tone: "gold", from: 7 }, { price: 95, label: t("Closed ₹95", "Band ₹95"), tone: "down", from: 7 }],
          marks: [{ at: 11, text: t("Money gone", "Paisa gaya"), below: true }, { at: 23, text: t("You were right", "Tum sahi the") }],
          alt: "",
        },
        showAt: { levels: [0, 1], marks: [1, 2] },
      },
    },
    {
      part: 3,
      flood: "room",
      words: "right",
      beats: [t("₹5,000 at 20x controls a trade of ₹1,00,000.", "₹5,000 par 20x, yaani ₹1,00,000 ka trade."), t("Costs count on the whole trade: ₹300, or 6% of your money.", "Kharcha poore trade par: ₹300, yaani tumhare paise ka 6%.")],
      alt: t("Three amounts compared: your ₹5,000, the ₹1,00,000 trade it controls at 20x, and ₹300 of costs at 0.30% both ways. ₹300 is 6% of your own money, gone before the market moves.", "Teen rakam: tumhare ₹5,000, 20x par ₹1,00,000 ka trade, aur aane jaane ka 0.30% kharcha, ₹300. Yeh tumhare paise ka 6% hai, market hilne se pehle."),
      tag: "Example",
      art: { kit: "stacks", top: 100_000, stacks: [{ name: t("Your money", "Tumhara"), ink: "room", at: [5_000] }, { name: t("The trade", "Trade"), ink: "gold", at: [100_000] }, { name: t("Costs", "Kharcha"), ink: "down", at: [0, 300] }] },
    },
  ],
});
export default board;
