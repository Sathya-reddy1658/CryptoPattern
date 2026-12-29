import type { Locale } from "@/lib/contracts";
import type { Board } from "../board-types";
import { walkThrough } from "../walk";

const board = (t: (en: string, hi: string) => string, locale: Locale): Board => {
  // The Hinglish lesson trades 200 coins at ₹50, the English one 100 coins at ₹100. The rupees are the same.
  const k = locale === "en" ? 1 : 0.5;
  const [stop, entry, tp1, tp2, tp3] = [96, 100, 104, 108, 114].map((p) => p * k);
  const through = (points: number[], perLeg: number, seed: number) => walkThrough(points.map((p) => p * k), perLeg, seed);
  return {
    hook: {
      alt: t("You buy one trade of ₹10,000. It can end four ways after costs: ₹430 lost at the stop, ₹170 won with one target, ₹470 with two, ₹720 with all three.", "Tum ₹10,000 ka ek trade lete ho. Kharche ke baad chaar ending: stop par ₹430 gaye, ek target par ₹170 aaye, do par ₹470, teeno par ₹720."),
      tag: "Example",
      art: { kit: "road", stops: [{ name: t("Five prices written", "Paanch price likhe"), say: t("before you buy", "khareedne se pehle") }, { name: t("You buy for ₹10,000", "₹10,000 ka trade") }], ends: [{ name: t("Stop hit", "Stop laga"), value: "−₹430", ink: "down" }, { name: t("1 target", "1 target"), value: "+₹170", ink: "up" }, { name: t("2 targets", "2 target"), value: "+₹470", ink: "up" }, { name: t("3 targets", "3 target"), value: "+₹720", ink: "up" }] },
    },
    panels: [
      {
        part: 0,
        flood: "room",
        term: ["Stop", t("the price where you admit you were wrong and get out", "woh price jahan maan lete ho ki galat the, aur bahar")],
        beats: [t("First the stop, just under the last low.", "Pehle stop, pichhle low ke thoda neeche."), t("Then the entry, the price you buy at. Close to the stop.", "Phir entry, yaani khareedne ka price. Stop ke paas."), t("Last the three targets, where you take profit: TP1, TP2, TP3.", "Aakhir mein teen target, jahan profit lete ho: TP1, TP2, TP3.")],
        alt: t("A chart with two lows. The stop goes in first at ₹96, under the lows. Then the entry at ₹100. Then three targets at ₹104, ₹108 and ₹114. All five prices stand before the trade begins.", "Do low wala chart. Pehle stop ₹48 par, low ke neeche. Phir entry ₹50. Phir teen target: ₹52, ₹54, ₹57. Trade se pehle paanchon price tay."),
        tag: "Example",
        art: {
          kit: "chart",
          upto: [25],
          chart: {
            candles: through([111.4, 111, 97.6, 103.2, 97.4, 100], 5, 19),
            levels: [
              { price: stop, label: `1 Stop ₹${stop}`, tone: "down" },
              { price: entry, label: `2 Entry ₹${entry}`, tone: "gold" },
              { price: tp1, label: `3 TP1 ₹${tp1}`, tone: "up" },
              { price: tp2, label: `4 TP2 ₹${tp2}`, tone: "up" },
              { price: tp3, label: `5 TP3 ₹${tp3}`, tone: "up" },
            ],
            alt: "",
          },
          showAt: { levels: [0, 1, 2, 2, 2] },
        },
      },
      {
        part: 1,
        flood: "night",
        words: "right",
        beats: [t("You buy 100 coins. The stop waits below.", "200 coin liye. Stop neeche baitha hai."), t("TP1: sell half. The stop climbs to your entry.", "TP1: aadha becho. Stop chadhkar entry par."), t("TP2: sell a quarter. The stop climbs to TP1.", "TP2: chauthai becho. Stop chadhkar TP1 par."), t("TP3: sell the rest. The trade is over.", "TP3: baaki bhi becho. Trade khatam.")],
        alt: t("Price climbs and the stop line moves up behind it in steps: ₹96, then ₹100 after TP1, then ₹104 after TP2. 50 coins are sold at ₹104, 25 at ₹108 and the last 25 at ₹114.", "Price chadhta hai aur stop ki line peeche peeche upar aati hai: ₹48, TP1 ke baad ₹50, TP2 ke baad ₹52. 100 coin ₹52 par bike, 50 coin ₹54 par, aakhri 50 coin ₹57 par."),
        tag: "Example",
        art: {
          kit: "chart",
          upto: [4, 8, 16, 24],
          chart: {
            candles: through([99.4, 100, 104.2, 102.8, 108.2, 106.4, 114.2], 4, 8),
            zones: [
              { low: stop, high: stop, from: 0, to: 7, tone: "down", label: `Stop ₹${stop}` },
              { low: entry, high: entry, from: 8, to: 15, tone: "down", label: `Stop ₹${entry}` },
              { low: tp1, high: tp1, from: 16, to: 23, tone: "down", label: `Stop ₹${tp1}` },
            ],
            marks: [{ at: 2, text: t("Buy 100", "200 liye") }, { at: 7, text: t("Sell 50", "100 beche") }, { at: 15, text: t("Sell 25", "50 beche") }, { at: 23, text: t("Sell 25", "50 beche") }],
            alt: "",
          },
          showAt: { zones: [0, 1, 2, 3], marks: [0, 1, 2, 3] },
        },
      },
      {
        part: 2,
        flood: "green",
        kind: "try",
        beats: [t("One full stop costs more than two \"TP1, then back to entry\" endings bring in.", "Ek poora stop, do \"TP1 phir entry\" wali ending se bada hai.")],
        alt: t("Every square is one rupee, after ₹30 of costs. Stop first: ₹430 lost. TP1 and then back to entry: ₹170 won. TP2 and then back to TP1: ₹470. All three targets: ₹720. Two endings of ₹170 make ₹340, less than one stop.", "Har khaana ek rupaya, ₹30 kharcha kaat ke. Seedha stop: ₹430 gaye. TP1 phir entry: ₹170. TP2 phir TP1: ₹470. Teeno target: ₹720. ₹170 wali do ending ₹340 banti hain, ek stop se kam."),
        hand: t("Tap an ending", "Ek ending chuno"),
        tag: "Example",
        art: {
          kit: "count",
          total: 720,
          unit: t("squares, ₹1 each", "khaane, ek = ₹1"),
          sets: [
            { name: t("Stop hit", "Stop laga"), parts: [{ n: 430, ink: "down", word: t("rupees lost: straight to the stop", "rupaye gaye: seedha stop") }] },
            { name: t("1 target", "1 target"), parts: [{ n: 170, ink: "up", word: t("rupees won: TP1, then back to entry", "rupaye aaye: TP1, phir entry") }] },
            { name: t("2 targets", "2 target"), parts: [{ n: 470, ink: "up", word: t("rupees won: TP2, then back to TP1", "rupaye aaye: TP2, phir TP1") }] },
            { name: t("3 targets", "3 target"), parts: [{ n: 720, ink: "up", word: t("rupees won: all three targets", "rupaye aaye: teeno target") }] },
          ],
        },
      },
      {
        part: 3,
        flood: "red",
        kind: "mistake",
        words: "right",
        beats: [t("Closing at +₹1 because it is green. After costs, ₹70 is left.", "\"Hara hai, nikal lo.\" ₹50.50 par band, kharche ke baad ₹70 bache."), t("One stop still costs ₹430. Six of those small wins don't cover it.", "Ek stop phir bhi ₹430 ka. Aisi chhe chhoti jeet bhi kam padti hain.")],
        alt: t("Two results side by side. Closing 100 coins at ₹101 leaves ₹70 after ₹30 of costs. One full stop costs ₹430. Six such wins make ₹420, still less than one stop.", "Do result saath mein. 200 coin ₹50.50 par band karo to ₹30 kharche ke baad ₹70. Ek poora stop ₹430. Aisi chhe jeet ₹420, phir bhi ek stop se kam."),
        tag: "Example",
        art: { kit: "stacks", top: 460, stacks: [{ name: t("Closed too early", "Jaldi band kiya"), ink: "up", at: [70], note: [t("you keep", "bache")] }, { name: t("One full stop", "Ek poora stop"), ink: "down", at: [0, 430], note: [t("still to come", "abhi baaki"), t("you lose", "gaye")] }] },
      },
    ],
  };
};
export default board;
