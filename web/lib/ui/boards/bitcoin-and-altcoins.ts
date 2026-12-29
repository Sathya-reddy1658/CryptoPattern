import course from "@/study/course-facts.json";
import type { Board } from "../board-types";

const { coins, btcAverageOnBadDays, btcFell5, allFiveFellOnBadDays, worstDay2026: day } = course.together;
/** Percent with one decimal, as the lesson writes it. */
const one = (v: number) => Math.round(-v * 1000) / 10;
const btc = one(btcAverageOnBadDays);
const pull = (id: "ETHUSDT" | "SOLUSDT" | "XRPUSDT" | "DOGEUSDT" | "ADAUSDT") => one(coins[id].averageOnBadDays) / btc;

const board = (t: (en: string, hi: string) => string): Board => ({
  hook: {
    alt: t("Bitcoin and five altcoins on the days when Bitcoin fell 5% or more. Bitcoin lost 7.3% on average, Ether 8.7%, Solana 8.3%, XRP 8.0%, Dogecoin 9.2% and Cardano 8.8%. Different names, the same direction.", "Bitcoin aur paanch altcoin, un dinon jab Bitcoin 5% ya zyada gira. Average: Bitcoin 7.3%, Ether 8.7%, Solana 8.3%, XRP 8.0%, Dogecoin 9.2%, Cardano 8.8%. Naam alag, raasta ek."),
    hand: t("Drag Bitcoin. The others follow at their average strength.", "Bitcoin ko kheencho. Baaki apni average taaqat se saath aate hain."),
    tag: t(`Average of Bitcoin's ${btcFell5} bad days, 2021 to 2026`, `Bitcoin ke ${btcFell5} kharab din ka average, 2021 se 2026`),
    art: { kit: "tether", big: "BTC", small: [{ name: "ETH", pull: pull("ETHUSDT") }, { name: "SOL", pull: pull("SOLUSDT") }, { name: "XRP", pull: pull("XRPUSDT") }, { name: "DOGE", pull: pull("DOGEUSDT") }, { name: "ADA", pull: pull("ADAUSDT") }], grip: { label: t("Bitcoin that day", "Us din Bitcoin"), min: -btc, max: 0, step: 0.1, start: -btc, show: "{n}%" } },
  },
  panels: [
    {
      part: 0,
      flood: "night",
      beats: [t(`Bitcoin had ${btcFell5} bad days. On ${allFiveFellOnBadDays} of them, all five altcoins fell too.`, `Bitcoin ke ${btcFell5} kharab din. Unme se ${allFiveFellOnBadDays} din paanchon altcoin bhi gire.`)],
      alt: t(`${btcFell5} squares, one for each day Bitcoin fell 5% or more between January 2021 and September 2026. On ${allFiveFellOnBadDays} of them Ether, Solana, XRP, Dogecoin and Cardano all fell together. On ${btcFell5 - allFiveFellOnBadDays} at least one did not.`, `${btcFell5} khaane, har ek woh din jab Bitcoin 5% ya zyada gira, January 2021 se September 2026. ${allFiveFellOnBadDays} din Ether, Solana, XRP, Dogecoin aur Cardano sab saath gire. ${btcFell5 - allFiveFellOnBadDays} din kam se kam ek bach gaya.`),
      term: ["Altcoin", t("any coin other than Bitcoin", "Bitcoin ke alawa koi bhi coin")],
      tag: t("Six coins, January 2021 to September 2026", "Chhe coin, January 2021 se September 2026"),
      art: { kit: "count", total: btcFell5, unit: t("bad Bitcoin days", "kharab Bitcoin din"), sets: [{ name: t("Bad days", "Kharab din"), parts: [{ n: allFiveFellOnBadDays, ink: "down", word: t("all five fell too", "paanchon saath gire") }, { n: btcFell5 - allFiveFellOnBadDays, ink: "grey", word: t("at least one held", "ek to bacha") }] }] },
    },
    {
      part: 1,
      flood: "room",
      words: "right",
      beats: [t("Big holders get nervous.", "Bade log ghabraate hain."), t("They sell what they can, not only what they'd like to.", "Woh bechte hain jo bik sakta hai, sirf wahi nahi jo bechna chahte hain."), t("A loss in one coin forces people to sell their others.", "Ek coin ka loss doosre coin bhi bikwa deta hai."), t("So everything falls together.", "Isliye sab saath girta hai.")],
      alt: t("A chain of four steps: big holders get nervous, they sell what they can, losses force other people to sell their other coins, and everything falls together.", "Chaar kadam ki kadi: bade log ghabraate hain, jo bik sake woh bechte hain, loss mein doosre coin bhi bikte hain, aur sab saath girta hai."),
      art: { kit: "road", stops: [{ name: t("Fear", "Dar"), say: t("among big holders", "bade logon mein") }, { name: t("Selling", "Bikwali"), say: t("whatever can be sold", "jo bhi bik sake") }, { name: t("Forced selling", "Majboori"), say: t("the other coins too", "doosre coin bhi") }, { name: t("All fall", "Sab gire"), ink: "down" }] },
    },
    {
      part: 2,
      flood: "gold",
      beats: [t("₹50,000 on one real day. Spread over five altcoins, it lost more than Bitcoin alone.", "₹50,000, ek asli din. Paanch altcoin mein baanta, to akele Bitcoin se zyada gaya.")],
      alt: t("5 February 2026. ₹50,000 split evenly over five altcoins lost about ₹7,860. The same ₹50,000 in Bitcoin alone lost about ₹7,010. More coins did not mean less risk.", "5 February 2026. ₹50,000 paanch altcoin mein barabar, gaye lagbhag ₹7,860. Wahi ₹50,000 sirf Bitcoin mein, gaye lagbhag ₹7,010. Zyada coin matlab kam risk nahi."),
      tag: t("5 February 2026, Binance daily prices", "5 February 2026, Binance ke daily price"),
      art: { kit: "stacks", top: 8000, stacks: [{ name: t("Five altcoins", "Paanch altcoin"), ink: "down", at: [-day.fiveEqualParts * 50_000], note: [t("lost, ₹10,000 in each", "gaye, har ek mein ₹10,000")] }, { name: t("Bitcoin alone", "Sirf Bitcoin"), ink: "gold", at: [-day.BTCUSDT * 50_000], note: [t("lost", "gaye")] }] },
    },
    {
      part: 3,
      flood: "red",
      kind: "mistake",
      words: "right",
      beats: [t("Thinking five trades at ₹500 risk ₹500. Fall together, and you lose the total.", "₹500 wale paanch trade ka risk ₹500 samajhna. Saath gire to poora total gaya.")],
      alt: t("Five open trades, each risking ₹500, add up to ₹2,500 when they fall together. Lower each risk to ₹200 and the total is ₹1,000, the example limit for a ₹50,000 account.", "Paanch khule trade, har ek ₹500 ka risk. Saath gire to ₹2,500. Har ek ₹200 karo to total ₹1,000, jo ₹50,000 ke account ki example hadd hai."),
      term: ["Long", t("a trade that earns when the price rises", "trade jo price chadhne par kamaata hai")],
      hand: t("Bring the total down to ₹1,000", "Total ₹1,000 tak laao"),
      tag: "Example",
      art: { kit: "machine", inputs: ["ETH", "SOL", "XRP", "DOGE", "ADA"].map((label) => ({ label, min: 0, max: 500, step: 50, start: 500, show: "₹{n}" })), sum: "total", out: { name: t("your real risk", "tumhara asli risk"), show: "₹{n}" } },
    },
    {
      part: 4,
      flood: "night",
      kind: "try",
      beats: [t("Altcoins swing wider, so the stop sits further away. Make the trade smaller, not the loss bigger.", "Altcoin zyada jhoolta hai, to stop door rakhna padta hai. Trade chhota, loss wahi.")],
      alt: t("A trade that may lose ₹500 including 0.3% costs. With the stop 3% away the size is ₹15,152. With the stop 6% away it is ₹7,937. The loss stays ₹500.", "Trade jisme zyada se zyada ₹500 jaaye, 0.3% kharche ke saath. Stop 3% door to size ₹15,152. Stop 6% door to ₹7,937. Loss ₹500 hi rehta hai."),
      term: ["Stop", t("the price where you get out with a small loss", "woh price jahan chhote loss par nikal jaate ho")],
      hand: t("Drag the stop further away", "Stop ko door le jao"),
      tag: "Example",
      art: { kit: "scale", risk: 500, costs: 0.3, grip: { label: t("Distance to the stop", "Stop kitni door"), min: 1, max: 10, step: 0.5, start: 3, show: "{n}%" }, words: { trade: t("Trade size", "Trade size"), loss: t("If you are wrong", "Galat nikle to") } },
    },
  ],
});
export default board;
