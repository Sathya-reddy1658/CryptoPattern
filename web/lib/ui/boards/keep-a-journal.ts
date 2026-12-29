import type { Board } from "../board-types";

/** The ten example trades of the lesson, costs included. */
const trades = [450, -300, -320, 540, 270, -300, -620, -300, 550, -300];
const angry = [2, 6];

const board = (t: (en: string, hi: string) => string): Board => ({
  hook: {
    alt: t("Ten trades ended at −₹330. Without the two trades that broke the plan, the same ten end at +₹610. The setup was not the problem, one habit was.", "Das trade ka total −₹330. Plan todne wale do trade hatao to wahi panna +₹610 bolta hai. Gadbad setup mein nahi, ek aadat mein thi."),
    tag: "Example",
    art: { kit: "stacks", top: 610, stacks: [{ name: t("All ten trades", "Poore das trade"), ink: "down", at: [-330] }, { name: t("Without two", "Do ke bina"), ink: "up", at: [610], note: [t("the two angry ones", "jo gusse mein liye")] }] },
  },
  panels: [
    {
      part: 0,
      flood: "night",
      beats: [t("Three lines before you enter. Afterwards every reason sounds clever.", "Teen baatein andar jaane se pehle. Baad mein har wajah shaandaar lagti hai."), t("Three lines after you leave, while it is still fresh.", "Teen baatein bahar aate hi, jab tak yaad taaza hai.")],
      alt: t("Two columns of three. Before you enter: plan, reason, risk in rupees. After you leave: result in R, followed the plan or not, and how you felt in one word.", "Teen teen ke do column. Pehle: plan, wajah, risk rupaye mein. Baad mein: result R mein, plan follow kiya ya nahi, aur mood ek shabd mein."),
      art: {
        kit: "bins",
        bins: [{ name: t("Before", "Pehle"), ink: "gold" }, { name: t("After", "Baad"), ink: "room" }],
        items: [{ name: "Plan", bin: 0, beat: 0 }, { name: t("Reason", "Wajah"), bin: 0, beat: 0 }, { name: t("Risk in ₹", "Risk ₹ mein"), bin: 0, beat: 0 }, { name: t("Result in R", "Result R mein"), bin: 1, beat: 1 }, { name: t("On plan?", "Plan par?"), bin: 1, beat: 1 }, { name: t("How I felt", "Mood"), bin: 1, beat: 1 }],
      },
    },
    {
      part: 1,
      flood: "room",
      words: "right",
      beats: [t("One trade risks ₹300, the other ₹1,000.", "Ek trade mein ₹300 ka risk, doosre mein ₹1,000."), t("Both make ₹450. In R the first is three times better.", "Dono ne ₹450 banaye. R mein pehla teen guna se behtar.")],
      alt: t("Two trades that both made ₹450. The first risked ₹300, so the result is +1.5R. The second risked ₹1,000, so it is only +0.45R. R compares trades of different size.", "Do trade, dono ne ₹450 banaye. Pehle mein ₹300 ka risk tha, to +1.5R. Doosre mein ₹1,000 ka, to sirf +0.45R. R alag size ke trade ki tulna karta hai."),
      term: ["R", t("the amount you planned to lose on that trade", "jitna us trade mein gawaane ka plan tha")],
      tag: "Example",
      art: { kit: "stacks", top: 1000, stacks: [{ name: t("Trade A", "Trade A"), ink: "gold", at: [300, 450], note: [t("at risk", "risk"), t("made: +1.5R", "bana: +1.5R")] }, { name: t("Trade B", "Trade B"), ink: "room", at: [1000, 450], note: [t("at risk", "risk"), t("made: +0.45R", "bana: +0.45R")] }] },
    },
    {
      part: 2,
      flood: "red",
      kind: "mistake",
      beats: [t("Ten trades, −₹330. Most people now blame the strategy.", "Das trade, −₹330. Zyada log ab strategy ko dosh dete hain."), t("Look at 3 and 7: angry, off the plan, right after a loss. Together −₹940.", "3 aur 7 dekho: gussa, plan ke bahar, loss ke turant baad. Dono milke −₹940.")],
      alt: t("A journal page with ten trades and a total of −₹330. Trades 3 and 7 are marked. Both were opened in anger right after a loss, both broke the plan, and together they lost ₹940.", "Das trade ka panna, total −₹330. 3 aur 7 par nishaan. Dono loss ke turant baad gusse mein liye gaye, dono plan ke bahar, aur dono mila ke ₹940 gaye."),
      tag: "Example",
      art: {
        kit: "sheet",
        title: t("Ten trades", "Das trade"),
        rows: trades.map((v, i) => ({ left: `${i + 1}. ${angry.includes(i) ? t("Angry", "Gussa") : i === 7 ? t("Tired", "Thaka hua") : t("Calm", "Shaant")}`, right: `${v < 0 ? "−" : "+"}₹${Math.abs(v)}`, ink: v < 0 ? "down" : "up" })),
        mark: [{ beat: 1, rows: angry, as: "ring" }],
        total: { name: "Total", at: ["−₹330"], ink: ["down"] },
      },
    },
    {
      part: 3,
      flood: "gold",
      kind: "try",
      words: "right",
      beats: [t("One new line in the plan: after a loss, no new trade until tomorrow.", "Plan mein ek nayi line: loss ke baad kal tak naya trade nahi.")],
      alt: t("A sum: ₹1,810 won, minus ₹1,200 lost on plan, minus ₹940 lost in anger, makes −330. Take the angry trades to zero and the same page shows 610.", "Hisaab: ₹1,810 jeete, ₹1,200 plan par haare, ₹940 gusse mein haare, bana −330. Gusse wale trade zero karo to wahi panna 610 dikhata hai."),
      hand: t("Drag the angry trades down to ₹0", "Gusse wale trade ₹0 tak laao"),
      tag: "Example",
      art: { kit: "machine", inputs: [{ label: t("Won", "Jeete"), min: 0, max: 2000, step: 10, start: 1810, show: "₹{n}" }, { label: t("Lost on plan", "Plan par haare"), min: 0, max: 2000, step: 100, start: 1200, show: "₹{n}" }, { label: t("Lost in anger", "Gusse mein haare"), min: 0, max: 940, step: 10, start: 940, show: "₹{n}" }], sum: "left", out: { name: t("rupees after ten trades", "rupaye, das trade ke baad"), show: "{n}" } },
    },
    {
      part: 4,
      flood: "night",
      beats: [t("Four wins in ten. The same skill could have given two, or six.", "Das mein chaar jeet. Isi hunar se do bhi ho sakti thi, ya chhe.")],
      alt: t("Ten trades with four wins. The same skill could easily have produced two or six. Ten trades can show a habit, they cannot prove a strategy.", "Das trade, chaar jeet. Isi hunar se do ya chhe bhi aa sakti thi. Das trade aadat dikhate hain, strategy saabit nahi karte."),
      hand: t("Tap: same trader, other luck", "Tap karo: wahi trader, alag kismat"),
      tag: "Example",
      art: {
        kit: "count",
        total: 10,
        unit: t("trades, same skill", "trade, hunar wahi"),
        sets: [[t("These ten", "Yeh das"), 4], [t("Bad luck", "Kharab kismat"), 2], [t("Good luck", "Achhi kismat"), 6]].map(([name, n]) => ({ name: String(name), parts: [{ n: +n, ink: "up" as const, word: t("won", "jeete") }, { n: 10 - +n, ink: "down" as const, word: t("lost", "haare") }] })),
      },
    },
  ],
});
export default board;
