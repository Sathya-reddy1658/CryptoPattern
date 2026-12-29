import type { Board } from "../board-types";
import type { Ohlc } from "../chart";
import { walkThrough } from "../walk";

/** The example signal: a range, a break above it, a return to the old top, then the run to 3,050. */
const story: Ohlc[] = walkThrough([2952, 2986, 2948, 2988, 2954, 3046, 2996, 3050], 4, 12);

const board = (t: (en: string, hi: string) => string): Board => {
  const plan = (at: number) => ({
    candles: story,
    zones: [
      { low: at, high: 3090, from: 20, tone: "up" as const, label: at === 3000 ? "+3%" : "+1.3%" },
      { low: 2910, high: at, from: 20, tone: "down" as const },
    ],
    levels: [
      { price: 3090, label: "TP1 3,090", tone: "up" as const, from: 20 },
      { price: at, label: `Entry ${at === 3000 ? "3,000" : "3,050"}`, tone: "gold" as const, from: 20 },
      { price: 2910, label: "Stop 2,910", tone: "down" as const, from: 20 },
    ],
    marks: [{ at: 24, text: at === 3000 ? "−3%" : "−4.6%", below: true }],
    alt: "",
  });
  return {
    hook: {
      alt: t("The signal says buy at 3,000, stop 2,910, first target 3,090. By the time you look, price is already at 3,050. The trade you were sent is not the trade on your screen.", "Signal bola 3,000 par khareedo, stop 2,910, pehla target 3,090. Tumne dekha tab tak price 3,050. Jo trade bheja gaya tha, screen par ab woh nahi hai."),
      tag: "Example",
      art: {
        kit: "chart",
        upto: [28],
        chart: {
          candles: story,
          levels: [{ price: 3090, label: t("Target 3,090", "Target 3,090"), tone: "up", from: 23 }, { price: 3000, label: "Entry 3,000", tone: "gold", from: 23 }, { price: 2910, label: "Stop 2,910", tone: "down", from: 23 }],
          marks: [{ at: 23, text: t("Signal 5:32", "Signal 5:32"), below: true }, { at: 27, text: t("You 6:05", "Tum 6:05") }],
          alt: "",
        },
      },
    },
    panels: [
      {
        part: 0,
        flood: "night",
        kind: "try",
        term: ["TP1", t("the first target, where you take part of the profit", "pehla target, jahan thoda profit lete ho")],
        beats: [t("Fifty points late: 4.6% to lose, 1.3% to win. That is another trade.", "Pachaas point late: 4.6% ja sakta, 1.3% mil sakta. Yeh doosra trade hai.")],
        alt: t("The same signal bought at two prices. At 3,000 you risk 3% down to the stop to reach TP1 3% above. At 3,050 the stop is 4.6% away and TP1 only 1.3%.", "Ek hi signal, do price par. 3,000 par stop 3% door aur TP1 bhi 3% door. 3,050 par stop 4.6% door aur TP1 sirf 1.3%."),
        hand: t("Drag the line: on time or late", "Line kheencho: time par ya late"),
        tag: "Example",
        art: { kit: "swipe", left: { name: t("On time, 3,000", "Time par, 3,000"), chart: plan(3000) }, right: { name: t("Late, 3,050", "Late, 3,050"), chart: plan(3050) }, drag: t("Compare on time and late", "Time par aur late ka farak") },
      },
      {
        part: 1,
        flood: "room",
        words: "right",
        beats: [t("Find the range. Price turned at the same top twice.", "Range dhoondho. Price ek hi chhat se do baar muda."), t("Then a break above that top.", "Phir us chhat ke upar nikla."), t("It came back and the old top held. That is the reason.", "Wapas aaya aur purani chhat ne sambhal liya. Yahi wajah hai.")],
        alt: t("A range with its top near 2,990. Price breaks above it, returns to it and stays above. If you can see these three steps, you can see the reason for the signal, and also when it stops being true.", "Ek range, chhat 2,990 ke paas. Price upar nikla, wapas aaya, aur upar hi tika. Yeh teen kadam dikhte hain to signal ki wajah dikhti hai, aur yeh bhi ki woh kab khatam hui."),
        tag: "Example",
        art: {
          kit: "chart",
          upto: [16, 20, 28],
          chart: { candles: story, zones: [{ low: 2982, high: 2994, from: 3, tone: "gold", label: t("Old top", "Purani chhat") }], marks: [{ at: 19, text: "Breakout" }, { at: 23, text: t("It holds", "Tik gaya"), below: true }], alt: "" },
          showAt: { zones: [0], marks: [1, 2] },
        },
      },
      {
        part: 2,
        flood: "gold",
        beats: [t("₹400 you can lose, 3% to the stop, 0.2% fees. The trade is ₹12,500.", "₹400 tak ka loss, stop 3% door, fees 0.2%. Trade ₹12,500 ka.")],
        alt: t("₹400 divided by 3.2%, which is 3% to the stop plus 0.2% in fees, gives a trade of ₹12,500. Move the stop further away and the trade gets smaller.", "₹400 bhaag 3.2%, yaani stop ka 3% aur fees ka 0.2%, to trade ₹12,500 ka. Stop door karo, trade chhota hoga."),
        hand: t("Change the three numbers", "Teeno number badlo"),
        tag: "Example",
        art: { kit: "machine", sum: "size", inputs: [{ label: t("Can lose", "Loss"), min: 100, max: 2000, step: 100, start: 400, show: "₹{n}" }, { label: "Stop", min: 1, max: 10, step: 0.5, start: 3, show: "{n}%" }, { label: "Fees", min: 0, max: 1, step: 0.1, start: 0.2, show: "{n}%" }], out: { name: t("your largest trade", "sabse bada trade"), show: "₹{n}" } },
      },
      {
        part: 3,
        flood: "green",
        words: "right",
        beats: [t("Entry first: buy at 3,000, not wherever price is now.", "Pehle entry: 3,000 par, jahan price abhi hai wahan nahi."), t("The stop goes in the same minute. Without it, there is no exit.", "Stop usi minute mein. Uske bina nikalne ka raasta nahi."), t("Then the three targets. Now you can put the phone away.", "Phir teeno target. Ab phone rakh sakte ho.")],
        alt: t("An order list for ₹12,500: buy at 3,000, stop at 2,910, sell half at 3,090, a quarter at 3,180 and the last quarter at 3,315. All of it is placed in one sitting.", "₹12,500 ke order ki list: 3,000 par khareedo, stop 2,910, aadha 3,090 par becho, chauthai 3,180 par, aakhri chauthai 3,315 par. Sab ek hi baithak mein."),
        tag: "Example",
        art: {
          kit: "sheet",
          title: "ETH/USDT, ₹12,500",
          rows: [{ left: t("Entry, buy", "Entry, khareedo"), right: "3,000", ink: "gold" }, { left: t("Stop, sell all", "Stop, sab becho"), right: "2,910", ink: "down", beat: 1 }, { left: t("TP1, sell 50%", "TP1, 50% becho"), right: "3,090", ink: "up", beat: 2 }, { left: t("TP2, sell 25%", "TP2, 25% becho"), right: "3,180", ink: "up", beat: 2 }, { left: t("TP3, sell 25%", "TP3, 25% becho"), right: "3,315", ink: "up", beat: 2 }],
          mark: [{ beat: 1, rows: [1], as: "ring" }],
        },
      },
      {
        part: 5,
        flood: "night",
        beats: [t("Your order waits at 3,000. Maybe price never comes back: ₹0.", "Order 3,000 par baitha hai. Shayad price lauta hi nahi: ₹0."), t("If it does, four endings are left, from −₹400 to +₹678.", "Lauta, to chaar ending bachi: −₹400 se +₹678 tak.")],
        alt: t("Five endings of one ₹12,500 trade after fees. Never filled: ₹0. Stop: ₹400 lost. TP1 then back to entry: ₹162. TP2 then back to TP1: ₹444. All three targets: ₹678.", "₹12,500 ke ek trade ki paanch ending, fees ke baad. Order laga hi nahi: ₹0. Stop: ₹400 gaye. TP1 phir entry: ₹162. TP2 phir TP1: ₹444. Teeno target: ₹678."),
        tag: "Example",
        art: { kit: "road", stops: [{ name: t("Order at 3,000", "Order 3,000 par") }, { name: t("₹12,500 trade", "₹12,500 ka trade"), say: t("stop and targets set", "stop aur target lage") }], ends: [{ name: t("No trade", "Laga nahi"), value: "₹0", ink: "plain" }, { name: "Stop", value: "−₹400", ink: "down" }, { name: "TP1", value: "+₹162", ink: "up" }, { name: "TP2", value: "+₹444", ink: "up" }, { name: "TP3", value: "+₹678", ink: "up" }] },
      },
      {
        part: 6,
        flood: "red",
        kind: "mistake",
        words: "right",
        beats: [t("The plan at 5:32 pm: out at 2,910, ₹400 lost.", "5:32 ka plan: 2,910 par bahar, ₹400 gaye."), t("At 11 pm you move the stop to 2,850. By morning ₹650 is gone.", "Raat 11 baje stop 2,850 par khiskaya. Subah tak ₹650 gaye.")],
        alt: t("Two losses on the same ₹12,500 trade. With the stop left at 2,910 it costs ₹400. With the stop moved to 2,850 it costs ₹650 with fees.", "Wahi ₹12,500 ka trade, do loss. Stop 2,910 par raha to ₹400. Stop 2,850 par khiskaya to fees ke saath ₹650."),
        tag: "Example",
        art: { kit: "stacks", top: 700, stacks: [{ name: t("Stop left alone", "Stop nahi hila"), ink: "gold", at: [400], note: [t("at 2,910", "2,910 par")] }, { name: t("Stop moved", "Stop khiskaya"), ink: "down", at: [0, 650], note: [t("later that night", "usi raat"), t("at 2,850", "2,850 par")] }] },
      },
    ],
  };
};
export default board;
