import type { Locale } from "@/lib/contracts";

export type DiaryTrade = { made: number; r: string; plan: boolean; mood: string };

/** Lesson 30: ten trades in a notebook, and one word in it twice. */
export function diaryWords(locale: Locale) {
  const hi = locale === "hinglish";
  const t = (e: string, h: string) => (hi ? h : e);
  const [calm, angry, tired] = hi ? ["Shaant", "Gussa", "Thaka hua"] : ["Calm", "Angry", "Tired"];
  const who = t("Divya", "Arjun");
  const trades: DiaryTrade[] = [
    { made: 450, r: "+1.5", plan: true, mood: calm }, { made: -300, r: "−1.0", plan: true, mood: calm },
    { made: -320, r: "−1.1", plan: false, mood: angry }, { made: 540, r: "+1.8", plan: true, mood: calm },
    { made: 270, r: "+0.9", plan: true, mood: calm }, { made: -300, r: "−1.0", plan: true, mood: calm },
    { made: -620, r: "−2.1", plan: false, mood: angry }, { made: -300, r: "−1.0", plan: true, mood: tired },
    { made: 550, r: "+1.8", plan: true, mood: calm }, { made: -300, r: "−1.0", plan: true, mood: calm },
  ];
  return {
    trades,
    words: t("Read this part in words", "Yeh hissa shabdon mein padho"),
    wordsFirst: t("Read the start in words", "Shuruaat shabdon mein padho"),
    open: {
      set: t(`${who}'s last ten trades: −\u2060₹330. "My strategy is broken." Is it?`, `${who} ke pichhle das trade: −\u2060₹330. "Strategy hi kharab hai." Sach mein?`),
      hand: t("Show the word written next to each", "Har trade ke saath likha shabd dikhao"),
      later: t("Look at 3 and 7. The same word, twice.", "3 aur 7 dekho. Ek hi shabd, do baar."),
      ask: t("What did that word cost?", "Us shabd ki keemat?"),
      go: t("Open the notebook", "Copy kholo"),
      tag: t("Example, costs included", "Example, kharcha juda hua"),
      alt: t("Ten trades as bars, four up and six down, −₹330 together. Trades 3 and 7 were made in anger.", "Das trade, chaar upar, chhe neeche, kul −₹330. Trade 3 aur 7 gusse mein liye."),
    },
    slip: { a: t("Ten trades", "Das trade"), b: t("What the notebook remembers", "Copy kya yaad rakhti hai"), bs: t("everything", "sab kuch"), rest: t("A trading journal is a short note for every trade: why, how much at risk, and what happened.", "Trading journal matlab har trade par chhota note: kyun liya, kitna risk, kya hua.") },
    six: {
      set: t("Six things per trade. Three of them must be written before you click. Fill in the page.", "Har trade ki chhe baatein. Teen click se pehle likhni hain. Panna bharo."),
      hand: t("Write the next line", "Agli line likho"),
      again: t("New page", "Naya panna"),
      before: t("Before", "Pehle"),
      after: t("After", "Baad mein"),
      of: [[t("Plan", "Plan"), t("Entry, stop, target", "Entry, stop, target")], [t("Reason, one sentence", "Wajah, ek line"), t("\"Closed above the level.\"", "\"Level ke upar band hua.\"")], [t("Risk in rupees", "Risk, rupaye mein"), "₹300"], [t("Result in R (explained next)", "Result, R mein (agle hisse mein)"), "+1.5R"], [t("Followed the plan?", "Plan follow kiya?"), t("Yes", "Haan")], [t("Felt, one word", "Mood, ek shabd"), calm]],
      end: t("The first three, before. Always.", "Pehli teen, pehle. Hamesha."),
      why: t("Afterwards, everyone's reason was brilliant. And \"mostly followed\" means no.", "Baad mein sabki wajah shaandaar hoti hai. Aur \"lagbhag follow kiya\" matlab nahi."),
      tag: t("Example", "Example"),
      alt: t("A journal page with six lines. Three are written before the trade, three after it.", "Journal ka panna, chhe line. Teen trade se pehle, teen baad mein."),
    },
    r: {
      set: t("What is R? You make ₹450 both times. Change only what you had at risk.", "R kya hai? Dono baar ₹450 bane. Sirf risk badlo."),
      hand: t("You risked", "Risk tha"),
      made: t("You made", "Bane"),
      in: t("In R", "R mein"),
      end: t("R is the amount you planned to lose.", "R matlab jitna gawaane ka plan tha."),
      why: t("It puts a small trade and a big one on the same scale. A loss much worse than −1R means something broke. The price jumped, or you did.", "Chhota aur bada trade ek hi taraazu par. Koi loss −1R se kaafi bada? To kuch toota hai. Ya price kooda, ya tum."),
      tag: t("Example", "Example"),
      alt: t("₹450 made with ₹300 at risk is +1.5R. With ₹1,000 at risk it is +0.45R.", "₹300 ke risk par ₹450 matlab +1.5R. ₹1,000 ke risk par +0.45R."),
    },
    ten: {
      set: t("Now the whole page. Take some trades out and watch the total.", "Ab poora panna. Kuch trade hatao, total dekho."),
      picks: [t("All ten", "Saare das"), t("Without the two off the plan", "Plan ke bahar wale do hatao"), t("Without every loss", "Saare loss hatao")],
      total: t("Total", "Total"),
      says: [t("Both red ones were opened right after a loss.", "Dono laal wale loss ke turant baad liye."), t("Together they cost ₹940.", "Dono mila ke ₹940 gaye."), t("That is a game anybody can play. It proves nothing.", "Yeh khel sab khel sakte hain. Isse kuch sabit nahi.")],
      cols: ["#", t("Result", "Result"), "R", t("Plan?", "Plan?"), t("Felt", "Mood")],
      yes: t("Yes", "Haan"),
      no: t("No", "Nahi"),
      end: t("Only remove a trade that broke a rule written down before.", "Sirf wahi trade hatao jisne pehle se likha rule toda."),
      why: t("Take out every loss, and anybody looks like a genius.", "Saare loss hata do, to har koi genius hai."),
      tag: t("Example, costs included", "Example, kharcha juda hua"),
    },
    fix: {
      set: t("What should change? Tap one and see what it would have done to this page.", "Badalna kya hai? Dabao, dekho is panne par kya hota."),
      picks: [t("A new indicator", "Naya indicator"), t("A new strategy", "Nayi strategy"), t("One line", "Ek line")],
      big: [t("Both still there", "Dono wahin"), t("Both still there", "Dono wahin"), t("Both gone", "Dono gayab")],
      says: [t("The two angry trades did not come from the chart.", "Gusse wale do trade chart se nahi aaye the."), t("The setup may be fine. You would throw out the wrong thing.", "Setup shayad theek hai. Galat cheez phenk doge."), t("\"After a loss, no new trade until tomorrow.\"", "\"Loss ke baad kal tak naya trade nahi.\"")],
      end: t("Notice how small that is.", "Kitni chhoti si baat."),
      why: t("That is why it might actually happen.", "Isiliye ho bhi sakti hai."),
      alt: t("The ten trades again. Only the rule \"after a loss, no new trade until tomorrow\" removes trades 3 and 7.", "Wahi das trade. Sirf \"loss ke baad kal tak naya trade nahi\" se 3 aur 7 hatte hain."),
    },
    luck: {
      set: t("Four wins in ten trades. Same skill, other luck: how many could it have been?", "Das mein chaar jeet. Hunar wahi, kismat alag: kitni ho sakti thi?"),
      hand: t("Wins", "Jeet"),
      of: t("{n} of 10", "10 mein {n}"),
      says: [t("The same skill, on an unlucky stretch.", "Wahi hunar, kharab kismat."), t("This page.", "Yeh wala panna."), t("The same skill, on a lucky stretch.", "Wahi hunar, achhi kismat.")],
      habit: t("What stays the same", "Jo nahi badalta"),
      word: t("angry ×2", "gussa ×2"),
      end: t("Ten trades can show you a habit. They cannot prove a strategy.", "Das trade aadat dikhate hain. Strategy sabit nahi karte."),
      why: t("So only remove a trade that broke a rule you had written down before.", "Isliye sirf wahi trade hatao jisne pehle se likha rule toda ho."),
      tag: t("Example", "Example"),
      alt: t("Ten marks. Four of them are wins. It could as well have been two or six.", "Das nishaan. Chaar jeet. Do ya chhe bhi ho sakti thi."),
    },
    lies: {
      set: t("When does a notebook lie? Three ways, and all three are you.", "Copy jhooth kab bolti hai? Teen tareeke, teeno mein haath tumhara."),
      picks: [t("The missing one", "Gayab trade"), t("The Sunday page", "Sunday wala panna"), t("The lucky yes", "Paise wala haan")],
      says: [t("You skipped the embarrassing trade. That was the important one.", "Sharam wala trade likha hi nahi. Wahi sabse kaam ka tha."), t("Filled in from memory, days later. Every reason turns out noble.", "Yaad karke bhara. Yaad mein sab hero hote hain."), t("It made money, so you wrote \"yes\". A win off the plan is still a no.", "Paisa bana to \"haan\" likh diya. Plan ke bahar ki jeet bhi \"nahi\".")],
      end: t("The page is only as honest as the hand.", "Panna utna hi sachcha, jitna haath."),
      alt: t("A notebook page with one line missing, all lines written by the same hand at once, or one answer that should be no.", "Copy ka panna: ek line gayab, sab ek saath likhe, ya ek jawaab jo \"nahi\" hona chahiye tha."),
      note: t("Followed the plan?", "Plan follow kiya?"),
    },
    answer: { line: t("What did the word cost? ₹940, and almost a good strategy.", "Us shabd ki keemat? ₹940, aur shayad ek achhi strategy bhi."), a: t("All ten", "Saare das"), b: t("Without the two angry ones", "Gusse wale do hata ke"), rest: t("The market was not the problem. The hour after a loss was.", "Dikkat market mein nahi thi. Loss ke baad wale ek ghante mein thi.") },
    keep: t("Keep this one sentence", "Bas yeh ek baat yaad rakho"),
    task: { look: t("My last three trades. The last word:", "Mere pichhle teen trade. Aakhri shabd:"), circle: t("The same word twice?", "Ek shabd do baar?") },
    next: {
      lines: [t("11 pm. The trade is going wrong. The phone is in your hand.", "Raat ke gyarah. Trade ulta ja raha. Phone haath mein."), t("You have to decide now.", "Faisla abhi lena hai.")],
      big: t("You are the worst person for it.", "Iske liye sabse galat aadmi tum ho."),
      ask: t("Then who decides?", "To faisla kaun lega?"),
      go: t("Go to lesson 31", "Lesson 31 kholo"),
      alt: t("A price that falls and falls, late in the evening.", "Der raat, price girta ja raha hai."),
    },
  };
}
export type DiaryWords = ReturnType<typeof diaryWords>;
