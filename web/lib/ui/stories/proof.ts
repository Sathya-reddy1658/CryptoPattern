import type { Locale } from "@/lib/contracts";

/** Lesson 29: an old chart lies by hiding the failures. */
export function proofWords(locale: Locale) {
  const hi = locale === "hinglish";
  const t = (e: string, h: string) => (hi ? h : e);
  return {
    words: t("Read this part in words", "Yeh hissa shabdon mein padho"),
    wordsFirst: t("Read the start in words", "Shuruaat shabdon mein padho"),
    /** Costs per trade, wins and losses of the lesson's own sum. */
    cost: hi ? 15 : 12,
    cases: hi
      ? [{ day: "3 March", entry: 200, stop: 192, target: 212 }, { day: "9 March", entry: 225, stop: 216, target: 238.5 }]
      : [{ day: "3 March", entry: 100, stop: 95, target: 107.5 }, { day: "9 March", entry: 112, stop: 106.4, target: 120.4 }],
    open: {
      set: t("An old chart. Your setup worked here, and here, and here.", "Purana chart. Setup yahan chala, yahan bhi, yahan bhi."),
      hand: t("Show the ones I skipped", "Jo chhoot gaye, woh dikhao"),
      later: t("Three worked. Five failed. Your eyes only showed you the three.", "Teen chale. Paanch fail. Aankh ne sirf teen dikhaye."),
      ask: t("Then how do I know?", "To pata kaise chale?"),
      go: t("Test it honestly", "Imaandaari se test karo"),
      tag: t("Example, not real prices", "Example, asli price nahi"),
      alt: t("An old chart with three rises marked in gold. Then five failures appear in red.", "Purana chart, teen chadhai mark hain. Phir paanch fail laal mein dikhte hain."),
    },
    slip: { a: t("You already know", "Tumhe pehle se pata hai"), as: t("the ending", "ending"), rest: t("Hide it, and write the rules first. That is a backtest: counting every case on old charts, the failed ones too.", "Use chhupao, aur rule pehle likho. Yahi backtest hai: purane chart par har case gino, fail wale bhi.") },
    hide: {
      set: t("The future is covered. Your rule: buy when a candle closes above the line. Go one candle at a time.", "Aage ka chart dhaka hai. Rule: candle line ke upar band ho to lo. Ek ek candle chalo."),
      picks: [t("Case 1", "Case 1"), t("Case 2", "Case 2")],
      hand: t("Next candles", "Agli candle"),
      wait: t("Nothing to write yet.", "Abhi likhne ko kuch nahi."),
      write: t("The rule fits. Written down before the next candle.", "Rule fit. Agli candle se pehle likh liya."),
      won: t("Target. Write it down.", "Target. Likho."),
      lost: t("Stop. Write it down, too.", "Stop. Yeh bhi likho."),
      cols: [t("Date", "Date"), "Entry", "Stop", "Target", t("Result", "Result")],
      results: [t("Target", "Target"), t("Stop", "Stop")],
      end: t("The ugly ones go in, too.", "Gande wale bhi likhne hain."),
      why: t("\"Looks strong\" is not a rule. And skipping a case is how fake winners are made.", "\"Strong lag raha hai\" rule nahi. Ek case chhoda, aur test jhootha."),
      tag: t("Example, not real prices", "Example, asli price nahi"),
      alt: t("A chart whose right side is covered. It opens candle by candle, and each case goes into the tally sheet.", "Chart ka right side dhaka hai. Ek ek candle khulti hai, aur har case copy mein jaata hai."),
    },
    tally: {
      set: t("Your tally sheet. It is tempting to leave one row out. Try it.", "Hisaab ki copy. Ek line chhodne ka mann karta hai. Karke dekho."),
      picks: [t("Every case", "Har case"), t("Without the loser", "Haara hua hata ke")],
      big: [t("1 of 2 worked", "2 mein 1 chala"), t("1 of 1 worked", "1 mein 1 chala")],
      says: [t("Not pretty, but true.", "Sundar nahi, par sach."), t("Perfect. And false.", "Ekdum perfect. Aur jhooth.")],
      end: t("The only rule: losers go in, too.", "Shart ek hi: haare hue bhi likhne hain."),
      why: t("A notebook is fine.", "School wali copy chalegi."),
      tag: t("Example", "Example"),
    },
    sum: {
      set: t("30 trades done. 13 wins of ₹300, 17 losses of ₹200. Time to celebrate? Take off the costs first.", "30 trade ho gaye. 13 jeet ₹300 ki, 17 haar ₹200 ki. Party? Pehle kharcha kaato."),
      hand: t("Wins out of 30", "30 mein jeet"),
      before: t("Before costs", "Kharche se pehle"),
      cost: t("Costs, 30 trades", "Kharcha, 30 trade"),
      left: t("What is left", "Haath mein"),
      show: t("Take off the costs", "Kharcha kaato"),
      hide: t("Forget the costs", "Kharcha bhool jao"),
      end: t("Now move one single win.", "Ab bas ek jeet idhar udhar karo."),
      why: t("One win fewer, and the whole month is a loss. This is the sum most people skip.", "Ek jeet kam, aur sab kuch loss. Yahi hisaab sab bhool jaate hain."),
      tag: t("Example", "Example"),
      alt: t("13 wins and 17 losses make ₹500 before costs. After ₹360 of costs ₹140 is left.", "13 jeet aur 17 haar se kharche se pehle ₹500. ₹450 kharche ke baad ₹50."),
    },
    luck: {
      set: t("Is 30 enough? Ask a coin. Toss it 30 times.", "30 kaafi hain? Sikke se poochho. 30 baar uchhalo."),
      hand: t("Toss 30 times", "30 baar uchhalo"),
      last: t("Heads", "Heads"),
      of: t("{n} of 30", "30 mein {n}"),
      rounds: t("Rounds", "Kitni baar"),
      none: t("Each round leaves a mark below.", "Har baar neeche ek nishaan."),
      say: t("Same coin every time. Look how far the marks spread.", "Har baar wahi sikka. Nishaan kitne phaile hain, dekho."),
      end: t("From 10 to 20 heads is ordinary luck.", "10 se 20 heads, normal kismat."),
      why: t("So 30 cases are enough to throw out a bad idea. Too few to crown a good one.", "30 case kharab idea phenkne ke liye kaafi. Champion banane ke liye nahi."),
      alt: t("A scale from 0 to 30 heads. The marks of the rounds pile up between 10 and 20.", "0 se 30 heads ka scale. Nishaan 10 aur 20 ke beech jama hote hain."),
    },
    pretty: {
      set: t("You test five versions of the rule and keep the prettiest. Tap to move it to a new stretch of chart.", "Paanch version test kiye, sabse sundar rakha. Ab use naye chart par le jao."),
      picks: [t("Where you tested", "Jahan test kiya"), t("On a new stretch", "Naye chart par")],
      says: [t("Version 3 looks like a champion.", "Version 3 champion lag raha hai."), t("Version 3 is ordinary. It had been lucky.", "Version 3 aam nikla. Kismat thi.")],
      end: t("Changed a rule? Start again on a different stretch.", "Rule badla? Alag chart par zero se."),
      why: t("In our own study the rules were written before the first run. The results we did not like stayed in.", "Hamari study mein rule pehle likhe gaye. Jo result pasand nahi aaye, woh bhi chhape."),
      tag: t("Example: five versions made of pure chance", "Example: paanchon version sirf kismat se bane"),
      alt: t("Five lines. Version 3 is far above the others where it was tested, and in the middle on a new stretch.", "Paanch line. Jahan test kiya wahan version 3 sabse upar, naye chart par beech mein."),
    },
    forward: {
      set: t("The past is tested. Now test yourself. Tap through the weeks.", "Idea test hua. Ab khud ka test. Hafte dabao."),
      picks: [t("Old charts", "Purana chart"), t("Weeks 1 and 2", "Pehle do hafte"), t("After that", "Uske baad")],
      says: [t("This shows whether the idea is alive.", "Yeh batata hai idea zinda hai ya nahi."), t("On paper only. Same rules, same clock times. This shows whether you can follow it.", "Sirf kaagaz par. Wahi rule, wahi time. Yeh batata hai tum follow kar sakte ho ya nahi."), t("If you go real: an amount you would not mind losing entirely.", "Asli paisa lagana hi hai to itna, jo poora jaaye to bhi neend aa jaaye.")],
      marks: [t("The idea", "Idea"), t("You", "Tum"), t("Fear", "Darr")],
      end: t("Paper does not teach fear. Let the first real loss be ₹50 to ₹100.", "Kaagaz darr nahi sikhata. Pehla asli loss ₹50 se ₹100 ka hi rakho."),
      why: t("Bigger size comes from a record, not from a good mood.", "Size record dekh ke badhta hai, mood dekh ke nahi."),
      alt: t("Three stations on a line: old charts test the idea, paper trades test you, a tiny real trade shows you fear.", "Ek line par teen station: purana chart idea ko, paper trade tumhe, aur chhota asli trade darr ko dikhata hai."),
    },
    answer: { line: t("How do you know? You count the ones you would rather not see.", "Pata kaise chale? Unhe gino jinhe dekhna nahi chahte."), a: t("Left after 30 trades", "30 trade ke baad haath mein"), as: hi ? "₹50" : "₹140", b: t("If you forget the costs", "Kharcha bhoole to"), bs: "₹500", rest: t("Rules first. Every case. Costs off. Then judge.", "Pehle rule. Har case. Kharcha kaato. Phir faisla.") },
    keep: t("Keep this one sentence", "Bas yeh ek baat yaad rakho"),
    task: { look: t("My setup, in three yes-or-no rules:", "Mera setup, teen haan ya na wale rule:"), ten: t("Ten cases tonight", "Aaj raat das case") },
    next: {
      lines: [t("Ask a trader why they lose: whales, the exchange, bad luck.", "Trader se poochho loss kyun: whale, exchange, kismat."), t("Ask their notebook.", "Uski copy se poochho.")],
      big: t("Ten trades. One word, twice.", "Das trade. Ek shabd, do baar."),
      ask: t("Which word is yours?", "Tumhara shabd kaunsa?"),
      go: t("Go to lesson 30", "Lesson 30 kholo"),
      alt: t("Ten trades as bars. Two of the losses stand out in red.", "Das trade. Do loss laal mein alag dikhte hain."),
    },
  };
}
export type ProofWords = ReturnType<typeof proofWords>;
