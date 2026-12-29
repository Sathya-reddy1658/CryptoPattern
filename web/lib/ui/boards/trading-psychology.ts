import type { Board } from "../board-types";
import { walkThrough } from "../walk";

const board = (t: (en: string, hi: string) => string): Board => ({
  hook: {
    alt: t("Entry at ₹100, stop at ₹94. Price comes close, the stop is moved to ₹92, and price falls through that too. A planned loss of ₹6 a coin became ₹8.", "Entry ₹100, stop ₹94. Price paas aaya, stop ₹92 par khiska diya, aur price use bhi tod gaya. ₹6 ka tay loss har coin par ₹8 ban gaya."),
    tag: "Example",
    art: {
      kit: "chart",
      upto: [30],
      chart: {
        candles: walkThrough([98, 101.5, 100, 97, 98.4, 94.5, 91.4], 5, 21),
        levels: [{ price: 100, label: "Entry ₹100", tone: "gold", from: 14 }, { price: 94, label: t("The plan ₹94", "Plan ₹94"), tone: "up", from: 14 }, { price: 92, label: t("Moved to ₹92", "Khiska ₹92"), tone: "down", from: 24 }],
        marks: [{ at: 24, text: t("Just a little more", "Bas thoda aur") }],
        alt: "",
      },
    },
  },
  panels: [
    {
      part: 0,
      flood: "red",
      kind: "mistake",
      term: ["FOMO", t("fear of missing out", "chhoot jaane ka darr")],
      beats: [t("FOMO: it is up 30%, so you buy. The rule: wait one day.", "FOMO: coin 30% upar, tum khareed lete ho. Rule: jis din suna, us din nahi."), t("Revenge: ₹500 lost, ₹10,000 thrown after it. The rule: two losses, app closed.", "Badla: ₹500 gaye, ₹10,000 aur daal diye. Rule: do loss, app band."), t("Moved stop: your exit slides from ₹94 to ₹92. The rule: only towards less loss.", "Khisakta stop: exit ₹94 se ₹92. Rule: sirf udhar jahan loss kam ho.")],
      alt: t("Three columns: what happens, what you do, and the rule. FOMO: up 30%, you buy, wait a day instead. Revenge: ₹500 lost, ₹10,000 more, close the app after two losses instead. Moved stop: ₹94 becomes ₹92, leave it alone instead.", "Teen column: kya hua, tumne kya kiya, aur rule. FOMO: 30% upar, khareeda, rule ek din ruko. Badla: ₹500 gaye, ₹10,000 aur, rule do loss ke baad app band. Khisakta stop: ₹94 se ₹92, rule hilao mat."),
      tag: "Example",
      art: {
        kit: "bins",
        bins: [{ name: "FOMO", ink: "gold" }, { name: t("Revenge", "Badla"), ink: "down" }, { name: t("Moved stop", "Stop hila"), ink: "room" }],
        items: [
          { name: t("Up 30%", "30% upar"), bin: 0, beat: 0 },
          { name: t("You buy", "Khareeda"), bin: 0, beat: 0 },
          { name: t("Wait a day", "Kal dekho"), bin: 0, beat: 0 },
          { name: t("₹500 lost", "₹500 gaye"), bin: 1, beat: 1 },
          { name: t("₹10,000 in", "₹10,000 aur"), bin: 1, beat: 1 },
          { name: t("Close app", "App band"), bin: 1, beat: 1 },
          { name: "₹94", bin: 2, beat: 2 },
          { name: "₹92", bin: 2, beat: 2 },
          { name: t("Leave it", "Hilao mat"), bin: 2, beat: 2 },
        ],
      },
    },
    {
      part: 1,
      flood: "night",
      kind: "try",
      words: "right",
      beats: [t("100 fair coin tosses. About six in a row is normal, so a run proves nothing.", "100 baar sahi sikka. Lagataar lagbhag chhe normal hai, isse kuch saabit nahi hota.")],
      alt: t("100 results made by pure luck, wins and losses, with the longest run of one side marked. Expect about six in a row. In our study, patterns close to a coin toss failed up to 11 times in a row.", "Sirf kismat se bane 100 result, jeet aur haar, sabse lambi line par nishaan. Lagataar lagbhag chhe ki umeed rakho. Hamari study mein sikke jaise patterns lagataar 11 baar tak fail hue."),
      hand: t("Run it again and watch the longest run", "Phir chalao, sabse lambi line dekho"),
      tag: t("Pure chance", "Sirf kismat"),
      art: { kit: "toss", words: { run: t("Longest run: {n}", "Sabse lambi: {n}"), again: t("100 again", "100 phir se"), heads: t("wins", "jeet"), tails: t("losses", "haar") } },
    },
    {
      part: 2,
      flood: "gold",
      beats: [t("The market is quiet, and the buy button is right there.", "Market shaant hai, aur buy button saamne hai."), t("Mark the last high and low. Then close the app. That costs ₹0.", "Pichhla high aur low mark karo. App band. Kharcha ₹0.")],
      alt: t("Price moves sideways near ₹100 between an old high at ₹106 and an old low at ₹94. Nothing happens in the middle. Marking the two lines and doing nothing costs ₹0.", "Price ₹100 ke paas seedha chal raha hai, purana high ₹106 aur purana low ₹94 ke beech. Beech mein kuch nahi ho raha. Do line lagao aur kuch mat karo, kharcha ₹0."),
      tag: "Example",
      art: {
        kit: "chart",
        upto: [40],
        chart: {
          candles: walkThrough([100, 99.4, 106, 94, 100.6, 99.7, 100.4, 99.8, 100.3], 5, 22),
          levels: [{ price: 106, label: "High ₹106", tone: "plain", from: 9 }, { price: 94, label: "Low ₹94", tone: "plain", from: 14 }],
          marks: [{ at: 30, text: t("Nothing happens", "Kuch nahi ho raha") }],
          alt: "",
        },
        showAt: { levels: [1, 1], marks: [0] },
      },
    },
    {
      part: 3,
      flood: "room",
      words: "right",
      beats: [t("Four signs that trading is taking more than money.", "Chaar nishaniyan ki trading paise se zyada le rahi hai."), t("Two are true? Stop for a while and talk to someone you trust.", "Do bhi sach hain? Thode din ruko, kisi apne se baat karo.")],
      alt: t("A list of four warning signs: prices before getting up or at meals, hiding losses, using borrowed money, feeling calm only in an open trade. If two are true, stop for a while. The free helpline Tele-MANAS is on 14416.", "Chaar nishaniyan: uthne se pehle ya khaane par price dekhna, loss chhupana, udhaar ka paisa, tabhi chain jab trade khula ho. Do sach hain to thode din ruko. Free helpline Tele-MANAS: 14416."),
      art: {
        kit: "sheet",
        title: t("Honest answers", "Sach batao"),
        rows: [{ left: t("Prices before you get up, or at meals", "Uthne se pehle ya khaane par price") }, { left: t("Losses hidden from family", "Ghar walon se loss chhupaya") }, { left: t("Borrowed money, or money for something else", "Udhaar ya kisi aur kaam ka paisa") }, { left: t("Calm only when a trade is open", "Trade khula ho tabhi chain") }, { left: t("Free helpline, Tele-MANAS", "Free helpline, Tele-MANAS"), right: "14416", ink: "room", beat: 1 }],
        mark: [{ beat: 1, rows: [4], as: "ring" }],
        total: { name: t("Two are true?", "Do sach hain?"), at: ["", t("Stop for now", "Abhi ruko")], ink: ["plain", "down"] },
      },
    },
  ],
});
export default board;
