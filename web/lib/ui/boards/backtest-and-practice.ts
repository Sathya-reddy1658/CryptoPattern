import type { Board } from "../board-types";
import { walkThrough } from "../walk";

const board = (t: (en: string, hi: string) => string): Board => {
  // The two versions of the lesson use different example prices and costs.
  const [scale, entry, stop, target] = t("en", "hi") === "en" ? [1, 100, 95, 107.5] : [2, 200, 192, 212];
  const cost = +t("360", "450");
  return {
    hook: {
      alt: t("30 cases of one setup on an old chart. Your eye remembers the 13 that worked. Look again, and 17 failed.", "Purane chart par ek setup ke 30 case. Aankh ko 13 yaad rehte hain jo chale. Dobara dekho, 17 fail hue the."),
      hand: t("Tap: see all thirty", "Tap karo: poore tees dekho"),
      tag: "Example",
      art: {
        kit: "count",
        total: 30,
        unit: t("cases on an old chart", "case, purane chart par"),
        sets: [
          { name: t("What you remember", "Jo yaad raha"), parts: [{ n: 13, ink: "up", word: t("worked", "chale") }, { n: 17, ink: "grey", word: t("not noticed", "nazar nahi aaye") }] },
          { name: t("What happened", "Jo hua tha"), parts: [{ n: 13, ink: "up", word: t("worked", "chale") }, { n: 17, ink: "down", word: t("failed", "fail hue") }] },
        ],
      },
    },
    panels: [
      {
        part: 0,
        flood: "night",
        beats: [t("Stop the chart at an old date. You don't know what comes next.", "Chart ko purani date par roko. Aage kya hai, pata nahi."), t("Your rules fit? Write entry, stop and target now.", "Rule fit hue? Entry, stop, target abhi likho."), t("Only then show the next candles, one at a time.", "Tab agli candle kholo, ek ek karke.")],
        alt: t("A chart that ends halfway. Entry ₹100, stop ₹95 and target ₹107.50 are written down while the right side is still hidden. Then the hidden candles appear and price reaches the target.", "Aadha chart. Entry ₹200, stop ₹192 aur target ₹212 tab likhe gaye jab daaya hissa chhupa tha. Phir chhupi candle khulti hain aur price target tak jaata hai."),
        term: ["Entry", t("the price where you buy", "woh price jahan khareedte ho")],
        tag: "Example",
        art: {
          kit: "chart",
          chart: {
            alt: "",
            candles: walkThrough([104, 101, 103, 98, 100, 103, 99, 105, 109].map((p) => p * scale), 5, 33),
            levels: [{ price: target, label: `Target ₹${t("107.50", "212")}`, tone: "up", from: 19 }, { price: entry, label: `Entry ₹${entry}`, tone: "gold", from: 19 }, { price: stop, label: `Stop ₹${stop}`, tone: "down", from: 19 }],
          },
          upto: [20, 20, 40],
          showAt: { levels: [1, 1, 1] },
        },
      },
      {
        part: 1,
        flood: "red",
        kind: "mistake",
        words: "right",
        beats: [t("A winner goes on the sheet. Easy.", "Jeeta hua case likh diya. Aasaan."), t("Leaving out the loser makes a bad setup look perfect. Write it too.", "Haara hua chhod diya to kharab setup bhi perfect lagega. Use bhi likho.")],
        alt: t("A tally sheet with two cases. 3 March reached the target, 9 March hit the stop. The losing line is marked, because a sheet without losers proves nothing.", "Hisaab ki copy mein do case. 3 March target tak gaya, 9 March ko stop laga. Haari hui line par nishaan hai, kyunki uske bina copy kuch saabit nahi karti."),
        tag: "Example",
        art: {
          kit: "sheet",
          title: t("Tally sheet", "Hisaab ki copy"),
          rows: [{ left: "3 March, entry", right: t("₹100", "₹200") }, { left: t("Result", "Result"), right: "Target", ink: "up" }, { left: "9 March, entry", right: t("₹112", "₹225"), beat: 1 }, { left: t("Result", "Result"), right: "Stop", ink: "down", beat: 1 }],
          mark: [{ beat: 1, rows: [3], as: "ring" }],
          total: { name: t("Written down", "Likha hua"), at: [t("1 win", "1 jeet"), t("1 win, 1 loss", "1 jeet, 1 haar")], ink: ["up", "plain"] },
        },
      },
      {
        part: 2,
        flood: "gold",
        kind: "try",
        beats: [t(`30 trades made ₹500. Costs took ₹${cost} of it.`, `30 trade se ₹500 bane. Usme se ₹${cost} kharche mein gaye.`)],
        alt: t("A sum over 30 example trades: ₹3,900 won, minus ₹3,400 lost, minus ₹360 of costs, leaves ₹140. Without the costs you would believe it was ₹500.", "30 example trade ka hisaab: ₹3,900 jeete, ₹3,400 haare, ₹450 kharcha, haath mein ₹50. Kharcha na gino to lagega ₹500 bane."),
        hand: t("Drag the costs", "Kharcha badlo"),
        tag: "Example",
        art: { kit: "machine", inputs: [{ label: t("13 wins", "13 jeet"), min: 3900, max: 4800, step: 300, start: 3900, show: "₹{n}" }, { label: t("17 losses", "17 haar"), min: 2400, max: 3400, step: 200, start: 3400, show: "₹{n}" }, { label: t("Costs", "Kharcha"), min: 0, max: 500, step: 10, start: cost, show: "₹{n}" }], sum: "left", out: { name: t("left after 30 trades", "30 trade ke baad bacha"), show: "₹{n}" } },
      },
      {
        part: 3,
        flood: "room",
        words: "right",
        beats: [t("This is a coin toss, nothing else. Luck also makes long winning runs.", "Yeh sirf sikka hai, aur kuch nahi. Kismat se bhi lagataar jeet aati hai.")],
        alt: t("100 wins and losses from pure chance, with the running balance and the longest run marked. In 30 tosses, anywhere from 10 to 20 wins is ordinary luck. Thirty cases can end a bad idea but cannot prove a good one.", "Sirf kismat se 100 jeet aur haar, balance ki line aur sabse lambi lagataar line par nishaan. 30 baar uchhalo to 10 se 20 jeet normal kismat hai. Tees case bura idea hata sakte hain, achha saabit nahi karte."),
        hand: t("Run it again and compare", "Phir se chalao aur dekho"),
        tag: t("Pure chance, not a strategy", "Sirf kismat, strategy nahi"),
        art: { kit: "toss", words: { run: t("Longest run: {n}", "Lagataar: {n}"), again: t("Run it again", "Phir se chalao"), heads: t("wins", "jeet"), tails: t("losses", "haar") } },
      },
      {
        part: 4,
        flood: "night",
        beats: [t("Old charts show whether the idea is alive.", "Purane chart batate hain idea zinda hai ya nahi."), t("Two weeks on paper show whether you can follow it.", "Do hafte paper par batate hain tum use follow karte ho ya nahi."), t("Only then real money, so little that losing it all is fine.", "Tab asli paisa, itna kam ki poora jaaye to bhi chale.")],
        alt: t("Three steps in order: old charts to test the idea, two weeks of paper trades to test yourself, then a very small amount of real money.", "Teen kadam, isi order mein: purane chart par idea ka test, do hafte paper trade mein apna test, phir bahut chhoti asli rakam."),
        term: ["Paper trade", t("a practice trade without real money", "practice wala trade, asli paise ke bina")],
        art: { kit: "road", stops: [{ name: t("Old charts", "Purane chart"), say: t("tests the idea", "idea ka test") }, { name: t("Paper, 2 weeks", "Paper, 2 hafte"), say: t("tests you", "tumhara test") }, { name: t("Tiny real money", "Thoda asli paisa"), say: t("tests your nerves", "dar ka test") }] },
      },
    ],
  };
};
export default board;
