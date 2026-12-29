import facts from "@/study/lesson-facts.json";
import type { Board } from "../board-types";

const board = (t: (en: string, hi: string) => string): Board => {
  const share = facts.BTCUSDT.tradedValueShareByUtcSlot;
  const slices = ([["0", 5.5, "5:30 - 9:30 am"], ["4", 9.5, "9:30 am - 1:30 pm"], ["8", 13.5, "1:30 - 5:30 pm"], ["12", 17.5, "5:30 - 9:30 pm"], ["16", 21.5, "9:30 pm - 1:30 am"], ["20", 1.5, "1:30 - 5:30 am"]] as const).map(([slot, from, time]) => ({
    from,
    to: (from + 4) % 24,
    share: share[slot],
    name: `${time}: ${(share[slot] * 100).toFixed(1)}%`,
  }));
  return {
    hook: {
      alt: t("The same breakout with two different crowds. Behind the first, ₹90,00,000 was traded. Behind the second, only ₹4,00,000.", "Wahi breakout, do alag bheed. Pehle ke peechhe ₹90,00,000 ka trade. Doosre ke peechhe sirf ₹4,00,000."),
      tag: "Example",
      art: {
        kit: "stacks",
        top: 9_000_000,
        stacks: [
          { name: t("A breakout with a crowd", "Bheed wala breakout"), ink: "gold", at: [9_000_000] },
          { name: t("The same breakout, empty room", "Wahi breakout, sannata"), ink: "grey", at: [400_000] },
        ],
      },
    },
    panels: [
      {
        part: 0,
        flood: "room",
        kind: "try",
        words: "right",
        beats: [t("The longer the slice, the more was traded. Evening in India is the busiest.", "Hissa jitna lamba, trade utna zyada. Hamari shaam sabse busy.")],
        term: ["Volume", t("how much was traded in that time", "us waqt mein kitna trade hua")],
        alt: t("A 24-hour dial in India time. Each slice is one four-hour block of Bitcoin trading. 5:30 pm to 9:30 pm is the largest with 23.1%, 9:30 am to 1:30 pm the smallest with 13.5%. Equal blocks would have 16.7% each.", "India time ki 24 ghante ki dial. Har hissa chaar ghante ki Bitcoin trading. Shaam 5:30 se 9:30 sabse bada, 23.1%. Subah 9:30 se 1:30 sabse chhota, 13.5%. Barabar hota to har ek 16.7%."),
        hand: t("Move the hour", "Time ghumao"),
        tag: t("Bitcoin, one large exchange, since Aug 2017", "Bitcoin, ek bada exchange, Aug 2017 se"),
        art: { kit: "clock", slices, words: { now: "Time", india: "India" } },
      },
      {
        part: 1,
        flood: "gold",
        beats: [t("A breakout with a tall bar: many took part. Traders take it more seriously.", "Breakout aur lambi bar: bahut log shaamil. Trader ise serious lete hain."), t("A tiny bar, shrinking bars or one giant last bar: they get careful.", "Chhoti bar, sikudti bars, ya aakhri raakshas bar: yahan sambhalte hain.")],
        term: ["Breakout", t("price leaves an area where it was stuck", "price us ilaake se bahar nikle jahan atka tha")],
        alt: t("Two lists of reading habits. Taken seriously: a breakout with a tall volume bar. Careful: a breakout with a tiny bar, a long trend with shrinking bars, one giant bar after a long run. These are habits, we have not tested them.", "Padhne ki aadaton ki do list. Serious: lambi bar wala breakout. Sambhal ke: chhoti bar wala breakout, sikudti bars wala trend, lambi daud ke baad ek raakshas bar. Yeh aadatein hain, humne test nahi ki."),
        tag: t("Reading habits, not tested by us", "Aadatein, humne test nahi ki"),
        art: {
          kit: "bins",
          bins: [{ name: t("Serious", "Serious"), ink: "up", say: t("many took part", "bahut log shaamil") }, { name: t("Careful", "Sambhal ke"), ink: "gold", say: t("few, or the last ones", "kam log, ya aakhri") }],
          items: [{ name: t("Breakout, tall bar", "Breakout, lambi bar"), bin: 0, beat: 0 }, { name: t("Breakout, tiny bar", "Breakout, chhoti bar"), bin: 1, beat: 1 }, { name: t("Trend, bars shrink", "Trend, sikudti bars"), bin: 1, beat: 1 }, { name: t("One giant last bar", "Aakhri raakshas bar"), bin: 1, beat: 1 }],
        },
      },
      {
        part: 2,
        flood: "red",
        kind: "mistake",
        words: "right",
        beats: [t("Two apps, two numbers. Each counts only its own trades.", "Do app, do number. Har ek sirf apne trade ginta hai."), t("A coin nobody knows, with huge volume. People can trade with themselves.", "Anjaan coin, volume aasmaan par. Log khud se hi khareed bech lete hain."), t("The last bar looks tiny. Its candle isn't finished.", "Aakhri bar chhoti dikhti hai. Uski candle abhi adhoori hai.")],
        alt: t("Three things you may see, and what they mean. Two apps show different volume: both can be right. An unknown coin shows huge volume: it may be fake. The last bar is tiny: it is unfinished.", "Teen cheezein aur unka matlab. Do app mein alag volume: dono sahi ho sakte hain. Anjaan coin, bada volume: nakli ho sakta hai. Aakhri bar chhoti: adhoori hai."),
        art: {
          kit: "sheet",
          title: t("What you see, what it means", "Kya dikha, kya matlab"),
          rows: [
            { left: t("Two apps disagree", "Do app, alag number"), right: t("Both can be right", "Dono sahi ho sakte") },
            { left: t("Unknown coin, huge volume", "Anjaan coin, bada volume"), right: t("May be fake", "Nakli ho sakta"), ink: "down", beat: 1 },
            { left: t("Last bar is tiny", "Aakhri bar chhoti"), right: t("Not finished", "Abhi adhoori"), ink: "gold", beat: 2 },
          ],
        },
      },
      {
        part: 3,
        flood: "green",
        kind: "try",
        beats: [t("In a small coin, your own ₹40,000 order moves the price against you.", "Chhote coin mein tumhara apna ₹40,000 ka order price upar bhaga deta hai.")],
        alt: t("Sellers of a small coin: 100 coins at ₹100, 100 at ₹104, 250 at ₹112. An order for 375 coins costs ₹40,000. The price ends at ₹112 and you paid ₹106.67 each, not ₹100.", "Chhote coin ke seller: 100 coin ₹100 par, 100 coin ₹104 par, 250 coin ₹112 par. 375 coin ka order ₹40,000 ka padta hai. Price ₹112 par pahunchta hai, aur ek coin ₹106.67 ka pada, ₹100 ka nahi."),
        hand: t("Drag your order smaller", "Apna order chhota karo"),
        tag: "Example",
        art: {
          kit: "book",
          rows: [{ price: 100, coins: 100 }, { price: 104, coins: 100 }, { price: 112, coins: 250 }],
          grip: { label: t("You want", "Tumhe chahiye"), min: 5, max: 450, step: 5, start: 375, show: t("{n} coins", "{n} coin") },
          words: { last: "Last price", pay: t("You pay", "Tum dete ho"), each: t("₹{n} each", "₹{n} ek ka"), left: t("{n} left", "{n} bache") },
        },
      },
    ],
  };
};
export default board;
