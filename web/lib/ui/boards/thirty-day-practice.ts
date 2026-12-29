import type { Board } from "../board-types";

const board = (t: (en: string, hi: string) => string): Board => {
  const [lucky, steady] = [t("Kiran", "Rohan"), t("Fatima", "Sana")];
  return {
    hook: {
      alt: t("Two people after a month of paper trading. Kiran made ₹900 but followed the plan in 4 of 11 trades. Fatima lost ₹350 and followed it in 10 of 11. Fatima passed.", "Paper trading ke ek mahine baad do log. Rohan ne ₹900 banaye, par 11 mein sirf 4 trade plan par. Sana ke ₹350 gaye, par 11 mein 10 plan par. Pass Sana hui."),
      tag: t("Example, pretend money", "Example, nakli paisa"),
      art: { kit: "stacks", top: 900, stacks: [{ name: t("Kiran: not passed", "Rohan: pass nahi"), ink: "grey", at: [900], note: [t("4 of 11 on plan", "11 mein 4 plan par")] }, { name: t("Fatima: passed", "Sana: pass"), ink: "gold", at: [-350], note: [t("10 of 11 on plan", "11 mein 10 plan par")] }] },
    },
    panels: [
      {
        part: 0,
        flood: "room",
        beats: [t("Five days: watch only, ten minutes a day.", "Paanch din: sirf dekho, roz das minute."), t("Twenty days: paper trades, only when your plan fits.", "Bees din: paper trade, sirf jab plan fit ho."), t("Five days: read your notes and choose one change.", "Paanch din: apna likha padho, ek badlaav chuno.")],
        alt: t("The month in three columns. Days 1 to 5: watch and mark one level. Days 6 to 25: paper trades with six notes each. Days 26 to 30: read, count and choose one change.", "Mahina teen column mein. Din 1 se 5: dekho, ek level lagao. Din 6 se 25: paper trade, har ek par chhe baatein. Din 26 se 30: padho, gino, ek badlaav chuno."),
        term: ["Paper trade", t("a practice trade without real money", "practice wala trade, asli paise ke bina")],
        art: {
          kit: "bins",
          bins: [{ name: t("Days 1–5", "Din 1–5"), ink: "room", say: t("watch", "dekho") }, { name: t("Days 6–25", "Din 6–25"), ink: "gold", say: t("paper trade", "paper trade") }, { name: t("Days 26–30", "Din 26–30"), ink: "up", say: t("read", "padho") }],
          items: [{ name: "Trend", bin: 0, beat: 0 }, { name: t("One level", "Ek level"), bin: 0, beat: 0 }, { name: t("Plan fits?", "Plan fit?"), bin: 1, beat: 1 }, { name: t("Six notes", "6 baatein"), bin: 1, beat: 1 }, { name: t("Count", "Gino"), bin: 2, beat: 2 }, { name: t("One change", "Ek badlaav"), bin: 2, beat: 2 }],
        },
      },
      {
        part: 2,
        flood: "night",
        kind: "try",
        words: "right",
        beats: [t("Count the trades that followed the plan from start to finish. Profit is not counted.", "Woh trade gino jo shuru se aakhir tak plan par the. Profit nahi ginte.")],
        alt: t("Eleven trades scored three ways. 10 on plan is 91%, a pass. 8 on plan is 73%, close, so practise two more weeks. 4 on plan is 36%, so make the plan shorter.", "Gyarah trade, teen score. 10 plan par, 91%, pass. 8 plan par, 73%, kareeb, do hafte aur. 4 plan par, 36%, plan chhota karo."),
        hand: t("Tap: three different months", "Tap karo: teen alag mahine"),
        tag: "Example",
        art: {
          kit: "count",
          total: 11,
          unit: t("paper trades", "paper trade"),
          sets: ([[8, "73%", t("on plan: 73%, two more weeks", "plan par: 73%, do hafte aur")], [10, "91%", t("on plan: 91%, passed", "plan par: 91%, pass")], [4, "36%", t("on plan: 36%, shorten the plan", "plan par: 36%, plan chhota karo")]] as const).map(([n, name, word]) => ({ name, parts: [{ n, ink: "gold" as const, word }, { n: 11 - n, ink: "grey" as const, word: t("off plan", "plan ke bahar") }] })),
        },
      },
      {
        part: 3,
        flood: "red",
        kind: "mistake",
        beats: [t(`Judging the month by profit. ${lucky} looks like the winner.`, `Mahine ko profit se naapna. ${lucky} jeeta hua lagta hai.`), t("Take the money away. It was mostly boredom, tips and luck.", "Paisa hata do. Zyada tar boriyat, tips aur kismat thi."), t(`Look at the plan instead. ${steady} knows what to repeat.`, `Plan dekho. ${steady} ko pata hai kya dohrana hai.`)],
        alt: t("Two results side by side: Kiran +₹900 and 4 of 11 on plan, Fatima −₹350 and 10 of 11 on plan. The money lines are crossed out. Fatima's plan line is ticked: she passed.", "Do result saath mein: Rohan +₹900, 11 mein 4 plan par. Sana −₹350, 11 mein 10 plan par. Paise wali line kati hui hain. Sana ki plan wali line par tick: woh pass hui."),
        tag: "Example",
        art: {
          kit: "sheet",
          title: t("Same month, 11 trades each", "Wahi mahina, dono ke 11 trade"),
          rows: [{ left: `${lucky}, result`, right: "+₹900", ink: "up" }, { left: `${steady}, result`, right: "−₹350", ink: "down" }, { left: t(`${lucky}, on plan`, `${lucky}, plan par`), right: t("4 of 11", "11 mein 4"), beat: 1 }, { left: t(`${steady}, on plan`, `${steady}, plan par`), right: t("10 of 11", "11 mein 10"), beat: 1 }],
          mark: [{ beat: 1, rows: [0, 1], as: "strike" }, { beat: 2, rows: [3], as: "tick" }],
        },
      },
      {
        part: 4,
        flood: "gold",
        words: "right",
        beats: [t("Passed on paper? Real money feels different, so start tiny.", "Paper par pass? Asli paisa alag lagta hai, isliye bahut chhota shuru."), t("Twenty real trades with only ₹50 to ₹100 at risk.", "Bees asli trade, risk sirf ₹50 se ₹100."), t("Then count again. The score decides the next step.", "Phir dobara gino. Agla kadam score tay karega.")],
        alt: t("Three steps: pass on paper, make 20 real trades risking ₹50 to ₹100 each, count again. Still at 90%, move slowly towards 1% risk. Down at 60%, go back to paper.", "Teen kadam: paper par pass, 20 asli trade jinme risk ₹50 se ₹100, phir gino. 90% par ho to dheere dheere 1% risk ki taraf. 60% par aaye to paper par wapas."),
        term: [t("1% risk", "1% risk"), t("one trade may cost at most 1% of your account", "ek trade mein account ka zyada se zyada 1% jaaye")],
        art: { kit: "road", stops: [{ name: t("Paper", "Paper"), say: t("90% or more on plan", "90% ya zyada plan par") }, { name: t("20 real trades", "20 asli trade"), say: t("₹50 to ₹100 risk", "risk ₹50 se ₹100") }, { name: t("Count again", "Phir gino") }], ends: [{ name: t("slowly to 1%", "dheere 1% tak"), value: "90%", ink: "up" }, { name: t("back to paper", "paper par wapas"), value: "60%", ink: "down" }] },
      },
    ],
  };
};
export default board;
