import type { Board } from "../board-types";

/** ₹50,000 after eleven losses in a row, each a part of what is left. */
const after = (risk: number) => 50_000 * (1 - risk) ** 11;

const board = (t: (en: string, hi: string) => string): Board => ({
  hook: {
    alt: t("₹50,000 in three accounts, after the same 11 losses in a row. Risk 1% per trade and ₹44,767 is left. Risk 5%: ₹28,440. Risk 10%: ₹15,691.", "Teen account, har ek mein ₹50,000, wahi lagataar 11 loss. Har trade 1% risk: ₹44,767 bache. 5% risk: ₹28,440. 10% risk: ₹15,691."),
    hand: t("₹50,000 after 11 losses in a row", "Lagataar 11 loss ke baad ₹50,000"),
    tag: "Example",
    art: { kit: "stacks", top: 50_000, stacks: ([[0.01, "up"], [0.05, "gold"], [0.1, "down"]] as const).map(([r, ink]) => ({ name: t(`${r * 100}% a trade`, `${r * 100}% ka risk`), ink, at: [50_000, after(r)], note: [t("before", "pehle"), t("left", "bache")] })) },
  },
  panels: [
    {
      part: 0,
      flood: "room",
      kind: "try",
      term: ["Stop", t("the price where you give up and get out", "woh price jahan haar maan ke bahar")],
      beats: [t("Money you can lose, divided by stop distance plus costs. That is your trade size.", "Kitna kho sakte ho, bhaag stop ki doori plus kharcha. Yahi trade ka size.")],
      alt: t("Three numbers lead to one answer: ₹500 you can lose, a stop 2% away and 0.3% of costs give a trade of ₹21,739.", "Teen number, ek jawaab: ₹500 tak ka loss, stop 2% door aur kharcha 0.3%, to trade ₹21,739 ka."),
      hand: t("Change the three numbers", "Teeno number badlo"),
      tag: "Example",
      art: { kit: "machine", sum: "size", inputs: [{ label: t("Can lose", "Loss"), min: 100, max: 2000, step: 100, start: 500, show: "₹{n}" }, { label: "Stop", min: 1, max: 10, step: 0.5, start: 2, show: "{n}%" }, { label: t("Costs", "Kharcha"), min: 0, max: 1, step: 0.1, start: 0.3, show: "{n}%" }], out: { name: t("your largest trade", "sabse bada trade"), show: "₹{n}" } },
    },
    {
      part: 1,
      flood: "night",
      words: "right",
      beats: [t("Stop further away? Trade smaller. The loss stays ₹500.", "Stop door hai? Trade chhota. Loss ₹500 hi.")],
      alt: t("A chart with an entry line and a stop line below it. With a 2% stop the trade is ₹21,739, with 5% it is ₹9,434, with 10% it is ₹4,854. The loss if wrong is ₹500 every time.", "Chart par entry ki line aur neeche stop ki line. 2% stop par trade ₹21,739, 5% par ₹9,434, 10% par ₹4,854. Galat nikle to loss har baar ₹500."),
      hand: t("Drag the stop from 2% to 10%", "Stop ko 2% se 10% tak kheencho"),
      tag: "Example",
      art: { kit: "scale", risk: 500, costs: 0.3, grip: { label: t("Stop distance", "Stop ki doori"), min: 2, max: 10, step: 0.5, start: 5, show: "{n}%" }, words: { trade: t("Your trade", "Tumhara trade"), loss: t("If you are wrong", "Galat nikle to") } },
    },
    {
      part: 2,
      flood: "green",
      beats: [t("A pattern in our study failed 11 times in a row. Your risk decides what is left.", "Hamari study mein ek pattern lagataar 11 baar fail hua. Kismat wahi, ant alag.")],
      alt: t("₹50,000 as 500 squares of ₹100. After 11 losses in a row, about 448 squares are left at 1% risk per trade, 284 at 5% and only 157 at 10%.", "₹50,000, ₹100 ke 500 khaanon mein. Lagataar 11 loss ke baad 1% risk par lagbhag 448 khaane bache, 5% par 284, 10% par sirf 157."),
      hand: t("Tap: how much risk per trade?", "Dabao: har trade mein kitna risk?"),
      tag: "Example",
      art: { kit: "count", total: 500, unit: t("squares, ₹100 each", "khaane, ek = ₹100"), sets: [0.01, 0.05, 0.1].map((r) => ({ name: t(`${r * 100}% risk`, `${r * 100}% risk`), parts: [{ n: Math.round(after(r) / 100), ink: "up", word: t("left", "bache") }, { n: 500 - Math.round(after(r) / 100), ink: "down", word: t("gone after 11 losses", "gaye, 11 loss mein") }] })) },
    },
    {
      part: 3,
      flood: "gold",
      words: "right",
      beats: [t("Lose half, and you must double what is left just to get back.", "Aadha gaya? Wapas aane ke liye bacha hua paisa double karna padega.")],
      alt: t("A balance line falls, then needs a longer line to get back up. Lose 10% and you need 11%. Lose 25%: 33%. Lose 50%: 100%. Lose 80%: 400%.", "Balance ki line girti hai, aur wapas upar jaane ki line lambi hai. 10% gaya to 11% chahiye. 25% gaya: 33%. 50% gaya: 100%. 80% gaya: 400%."),
      hand: t("Drag the loss", "Loss kheencho"),
      tag: "Example",
      art: { kit: "climb", grip: { label: t("You lose", "Itna gaya"), min: 5, max: 80, step: 5, start: 50, show: "{n}%" }, words: { fall: t("You lose", "Itna gaya"), back: t("needed to get back", "wapas aane ko") } },
    },
    {
      part: 5,
      flood: "red",
      kind: "mistake",
      beats: [t("₹20,000 in every trade. With a 2% stop you lose ₹460.", "Har trade mein ₹20,000. 2% stop laga to ₹460 gaye."), t("With a 10% stop you lose ₹2,060. Luck decided, not you.", "10% stop laga to ₹2,060 gaye. Tay kismat ne kiya, tumne nahi.")],
      alt: t("Two losses on the same ₹20,000 trade. A 2% stop plus 0.3% costs loses ₹460. A 10% stop plus costs loses ₹2,060. The size was chosen first, so the loss was left to luck.", "Wahi ₹20,000 ka trade, do alag loss. 2% stop aur 0.3% kharcha: ₹460 gaye. 10% stop aur kharcha: ₹2,060 gaye. Size pehle soch liya, to loss kismat par chhoot gaya."),
      tag: "Example",
      art: { kit: "stacks", top: 2_200, stacks: [{ name: t("2% stop", "2% stop"), ink: "gold", at: [460], note: [t("lost", "gaye")] }, { name: t("10% stop", "10% stop"), ink: "down", at: [0, 2_060], note: [t("next trade", "agla trade"), t("lost", "gaye")] }] },
    },
  ],
});
export default board;
