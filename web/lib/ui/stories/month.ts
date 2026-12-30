import type { Locale } from "@/lib/contracts";

/** Lesson 32: thirty days, no money, one question. */
export function monthWords(locale: Locale) {
  const t = (e: string, h: string) => (locale === "hinglish" ? h : e);
  const [lucky, steady] = [t("Kiran", "Rohan"), t("Fatima", "Sana")];
  return {
    words: t("Read this part in words", "Yeh hissa shabdon mein padho"),
    wordsFirst: t("Read the start in words", "Shuruaat shabdon mein padho"),
    open: {
      set: t("Thirty days with your plan. Pull through them.", "Plan ke saath tees din. Kheencho."),
      hand: t("Day", "Din"),
      say: [t("Day 1. Easy.", "Din 1. Aasaan."), t("Going well.", "Badhiya chal raha."), t("A quiet week.", "Shaant hafta."), t("Nothing for three days.", "Teen din se kuch nahi."), t("A friend sends a screenshot of a profit.", "Dost ne profit ka screenshot bheja.")],
      later: t("Day 17. No bad trade, no crash. Just a boring Tuesday, and somebody else's profit.", "Din 17. Na kharab trade, na crash. Bas ek boring Tuesday, aur kisi aur ka profit."),
      ask: t("Do you still follow it?", "Ab bhi maanoge?"),
      go: t("Find out for ₹0", "₹0 mein pata karo"),
      tag: t("Example", "Example"),
      alt: t("Thirty squares, one for each day. On day 17 the temptation comes.", "Tees khaane, har din ka ek. Din 17 par laalach aata hai."),
    },
    slip: { a: t("Cost of this month", "Is mahine ka kharcha"), b: t("The only question", "Sawaal sirf ek"), bs: t("can you follow it?", "tik paoge?"), rest: t("Pretend money, one setup, one page.", "Nakli paisa, ek setup, ek panna.") },
    days: {
      set: t("The month has three parts. Tap them.", "Mahine ke teen hisse. Dabao."),
      picks: [t("Days 1 to 5", "Din 1 se 5"), t("Days 6 to 25", "Din 6 se 25"), t("Days 26 to 30", "Din 26 se 30")],
      big: [t("Only watch", "Sirf dekho"), t("Trade on paper", "Paper trade"), t("Read and count", "Padho aur gino")],
      says: [t("Same two coins, same clock time. Say the trend out loud, mark one level. 10 minutes.", "Wahi do coin, wahi time. Trend zor se bolo, ek level lagao. 10 minute."), t("Only when your plan fits. Write all six things each time. 15 minutes.", "Sirf jab plan fit ho. Har baar chhe baatein likho. 15 minute."), t("No new trades. Read the journal and choose one change. 20 minutes.", "Naya trade nahi. Journal padho, ek badlaav chuno. 20 minute.")],
      end: t("Don't touch the page until day 26.", "Din 26 tak panna chhedna mat."),
      why: t("If you change the rules on day 9, you're testing nothing. Pretend you have ₹20,000 and risk ₹200 a trade. Pretend money that you'll never have teaches you nothing.", "Din 9 par rule badla to test kis cheez ka? Maan lo ₹20,000 hain, har trade par ₹200 ka risk. Jo paisa kabhi aayega hi nahi, usse kuch seekhne ko nahi milta."),
      alt: t("Thirty squares in three parts: 5 days of watching, 20 of paper trades, 5 of review.", "Tees khaane, teen hisse: 5 din dekhna, 20 din paper trade, 5 din hisaab."),
    },
    missed: {
      set: t("You were ten minutes late. The price has moved. What do you write down?", "Das minute late ho gaye. Price aage nikal gaya. Kya likhoge?"),
      picks: [t("The old price", "Purana price"), t("The price now", "Abhi ka price"), t("\"Missed\"", "\"Chhoota\"")],
      big: [t("Fake", "Jhooth"), t("Honest", "Sach"), t("Honest", "Sach")],
      says: [t("Nobody would have sold to you there. Your whole test is worth nothing.", "Us price par tumhe koi bechta nahi. Poora test bekaar."), t("Enter at the price that's really there, and take 0.30% off for costs.", "Entry jo abhi hai us par, aur 0.30% kharcha kaato."), t("Write it, move on. A day without a trade is a full day's work, too.", "Likho, aage badho. Bina trade ka din bhi poora din hai.")],
      end: t("One setup. Yes, only one.", "Ek setup. Haan, sirf ek."),
      tag: t("Example, not real prices", "Example, asli price nahi"),
      alt: t("The price ten minutes ago, and the higher price now.", "Das minute pehle ka price, aur ab ka ooncha price."),
    },
    score: {
      set: t("Day 30. 11 trades. How many followed the plan from start to finish?", "Din 30. 11 trade. Kitne shuru se aakhir tak plan par the?"),
      hand: t("On plan", "Plan par"),
      of: t("{n} of 11", "11 mein {n}"),
      big: [t("Make the plan shorter", "Plan chhota karo"), t("Close", "Kareeb"), t("You passed", "Pass")],
      says: [t("It's too complicated, or you don't believe in it. Useful news, and it cost ₹0.", "Ya bahut lamba hai, ya yakeen nahi. Kaam ki khabar, muft mein."), t("Find the one rule you keep breaking. Two more weeks.", "Jo ek rule baar baar toot raha, use pakdo. Do hafte aur."), t("90% or more.", "90% ya upar.")],
      end: t("Where is profit in this score? Nowhere.", "Is score mein profit kahan hai? Kahin nahi."),
      why: t("Eleven trades can't tell you whether a setup works. They can tell you whether you do.", "Gyarah trade yeh nahi bata sakte ki setup chalta hai. Yeh bata sakte hain ki tum chalte ho."),
      tag: t("Example", "Example"),
      alt: t("Eleven trades. 8 of 11 on plan is 73%.", "Gyarah trade. 11 mein 8 plan par matlab 73%."),
    },
    two: {
      set: t(`${lucky} and ${steady}, the same month, 11 paper trades each. Look at the money first. Then at the plan.`, `${lucky} aur ${steady}, wahi mahina, dono ke 11 paper trade. Pehle paisa dekho. Phir plan.`),
      picks: [t("The money", "Paisa"), t("The plan", "Plan")],
      names: [lucky, steady],
      money: ["+₹900", "−₹350"],
      plan: [t("4 of 11", "11 mein 4"), t("10 of 11", "11 mein 10")],
      says: [t(`${lucky} is planning a holiday.`, `${lucky} Goa ke ticket dekh raha hai.`), t(`Seven of ${lucky}'s trades came from boredom and tips. Nobody knows what to repeat.`, `${lucky} ke saat trade boriyat aur tips se aaye. Dohrana kya hai, pata hi nahi.`)],
      end: t(`${steady} passed.`, `Pass ${steady} hui.`),
      why: t(`${steady} knows what happened every single time, and can change one thing and try again.`, `${steady} ko har trade ka hisaab pata hai. Ek cheez badal ke phir test kar sakti hai.`),
      tag: t("Example, pretend money", "Example, nakli paisa"),
      alt: t(`${lucky}: +₹900, 4 of 11 trades on plan. ${steady}: −₹350, 10 of 11 on plan.`, `${lucky}: +₹900, 11 mein 4 plan par. ${steady}: −₹350, 11 mein 10 plan par.`),
    },
    heart: {
      set: t("What paper can't teach: your heart. If you passed and want to go on, how do you begin?", "Paper kya nahi sikhata: dil ki dhadkan. Pass hue aur aage jaana hai, to kaise?"),
      picks: [t("Next 20 trades", "Agle 20 trade"), t("Still at 90%", "Ab bhi 90%"), t("Fell to 60%", "60% par aaye")],
      big: [t("Risk ₹50 to ₹100", "Risk ₹50 se ₹100"), t("Slowly to 1%", "Dheere dheere 1%"), t("Back to paper", "Paper par wapas")],
      says: [t("Real money, tiny. To feel it, not to earn from it. Check your platform's smallest order and fees first.", "Asli paisa, chhota sa. Kamaane ko nahi, mehsoos karne ko. Pehle app ka sabse chhota order aur fees dekho."), t("Think about moving towards your normal size. No hurry.", "Apne normal size ki taraf badho. Jaldi nahi."), t("That's the feeling talking. Nobody's watching.", "Yeh dar bol raha hai. Koi dekh nahi raha.")],
      end: t("Decided that trading isn't for you? A pass, too.", "Laga ki yeh mere liye nahi? Yeh bhi pass hai."),
      why: t("A cheap one.", "Sabse sasta wala."),
      alt: t("Three steps: tiny real trades, slowly towards 1% per trade, or back to paper.", "Teen kadam: chhote asli trade, dheere dheere 1% tak, ya paper par wapas."),
    },
    done: {
      set: t("Thirty-two lessons. This is what you can do now.", "Battees lesson. Ab tum yeh kar sakte ho."),
      of: [t("Read a chart", "Chart padhna"), t("Size a trade", "Size nikaalna"), t("Place a stop", "Stop lagana"), t("Test an idea", "Idea test karna"), t("Write a plan", "Plan likhna")],
      end: t("For your own coins, with your own money, that's enough.", "Apne paise se coin lene bechne ke liye itna kaafi hai."),
      why: t("You don't need futures, and you don't need to pay anybody. PRO covers perpetual futures, fast markets and your own playbook. Go there if you're curious. There is no secret waiting.", "Na futures ki zaroorat, na kisi ko paise dene ki. PRO mein perpetual futures, tez market aur apni playbook hai. Jigyasa ho to jaana. Wahan koi raaz nahi chhupa."),
      alt: t("Thirty-two finished lessons as marks.", "Battees poore lesson, nishaan ki tarah."),
    },
    answer: { line: t("Do you still follow it on day 17? Only day 17 can tell you.", "Din 17 par bhi maanoge? Yeh sirf din 17 bata sakta hai."), a: t("Passed", "Pass"), as: t("90% on plan", "90% plan par"), b: t("Profit needed", "Kitna profit chahiye"), bs: t("none", "kuch nahi"), rest: t("Day 1 is ten minutes of watching.", "Din 1 sirf das minute dekhne ka hai.") },
    keep: t("Keep this one sentence", "Bas yeh ek baat yaad rakho"),
    task: { look: t("Write today's date in the first square:", "Pehle khaane mein aaj ki tareekh:"), alarm: t("Daily alarm", "Roz ka alarm") },
    next: {
      lines: [t("You are asleep. Your trade is open.", "Tum so rahe ho. Trade khula hai."), t("The price has not moved at all.", "Price hila bhi nahi.")],
      big: t("In the morning there is less money.", "Subah paisa kam hai."),
      ask: t("Who took it?", "Kisne liya?"),
      go: t("Go to lesson 33, in PRO", "Lesson 33 kholo, PRO mein"),
      alt: t("A flat price through the night, and below it an amount that shrinks in steps.", "Raat bhar seedha price, aur neeche rakam jo kadam kadam ghatti hai."),
    },
  };
}
export type MonthWords = ReturnType<typeof monthWords>;
