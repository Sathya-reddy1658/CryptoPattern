import type { Locale } from "@/lib/contracts";

/** Lesson 22: the price leaves the box, and the reader chases or waits. */
export function leaveWords(locale: Locale) {
  const hi = locale === "hinglish";
  const t = (e: string, h: string) => (hi ? h : e);
  const k = hi ? 2 : 1;
  const r = (n: number) => `₹${n * k}`;
  return {
    k,
    words: t("Read this part in words", "Yeh hissa shabdon mein padho"),
    wordsFirst: t("Read the start in words", "Shuruaat shabdon mein padho"),
    open: {
      set: t(`Two weeks stuck under ${r(100)}. Then this. What does your finger do?`, `Do hafte se ${r(100)} ke neeche atka tha. Phir yeh. Ungli kya karegi?`),
      picks: [t("Buy now", "Abhi khareedo"), t("Wait", "Ruko")],
      later: [t(`You are in at ${r(104)}. It feels good.`, `${r(104)} par andar. Mazaa aa raha hai.`), t("You wait. It is still up there, and your hand itches.", "Tum ruke. Price wahin upar hai, haath mein khujli.")],
      ask: t("What does this cost you?", "Iski keemat kya hai?"),
      go: t("Work it out", "Hisaab lagao"),
      tag: t("Example, not real prices", "Example, asli price nahi"),
      alt: t(`A price stays under ${r(100)} for a long time and then closes at ${r(104)}.`, `Price lambe samay ${r(100)} ke neeche raha, phir ${r(104)} par band hua.`),
    },
    slip: { a: t("The old ceiling", "Purani chhat"), b: t("The price now", "Abhi price"), rest: t("The feeling has a price tag. Two of them, in fact: one for hurrying, one for waiting.", "Is feeling ki keemat hai. Do hain: ek jaldi ki, ek rukne ki.") },
    close: {
      set: t("One candle at the old ceiling. Its thin line, the wick, reached far outside. Pull where it closes.", "Purani chhat par ek candle. Patli line, yaani wick, kaafi bahar gayi. Kheencho ki band kahan hui."),
      hand: t("It closes at", "Band hui"),
      inBig: t("Just a poke", "Bas jhaanka"),
      inSay: t("The wick was outside. The candle came home.", "Wick bahar gayi, candle ghar laut aayi."),
      outBig: "Breakout",
      outSay: t("It closed beyond the zone. That counts.", "Zone ke bahar band hui. Yeh gina jaayega."),
      zone: t("Old ceiling", "Purani chhat"),
      end: t("The close decides, not the wick.", "Faisla close karta hai, wick nahi."),
      why: t("Waiting for it costs a few rupees and saves you from most of the pokes. Check three more things: Was the level clear before today, with two turns? Is this your deciding timeframe? Does the bigger chart point the same way?", "Close ka wait do chaar rupaye mehnga hai, par zyada tar jhaankne walon se bachata hai. Teen cheezein aur: Level aaj se pehle saaf tha, do baar muda tha? Yeh wahi timeframe hai jispar tum faisla lete ho? Bada chart bhi usi taraf hai?"),
      alt: t("One candle at an old ceiling. If it closes inside the zone it was a poke, if it closes above the zone it is a breakout.", "Purani chhat par ek candle. Zone ke andar band to jhaanka, zone ke upar band to breakout."),
    },
    wait: {
      set: t("Now choose your price. High up means now. Low down means you wait for it to come back.", "Ab apna price chuno. Upar matlab abhi. Neeche matlab wapas aane ka wait."),
      hand: t("You buy at", "Khareed ka price"),
      risk: t("You risk per coin", "Har coin ka risk"),
      percent: t("In percent", "Percent mein"),
      picks: [t("It comes back", "Wapas aata hai"), t("It never returns", "Lautta hi nahi")],
      got: t("You are in.", "Tum andar ho."),
      missed: t("It leaves without you.", "Train nikal gayi, tum platform par."),
      names: [t("You", "Tum"), "Stop"],
      end: t("The patient buyer risks half as much per coin.", "Rukne wale ka risk har coin par aadha."),
      why: t("Coming back to the old ceiling is called a retest. It does not always happen. Pick one style and write it in your plan. Switching by mood gives you the worst of both.", "Purani chhat par wapas aane ko retest kehte hain. Yeh hamesha nahi hota. Ek tareeka chuno, plan mein likh do. Mood se badloge to dono ki buraiyan milengi."),
      alt: t("Buying at 104 with a stop at 97 risks ₹7 per coin, 6.7%. Buying at 100.50 risks ₹3.50, 3.5%, but only if the price comes back.", "208 par khareed, stop 194: har coin ₹14 ka risk, 6.7%. 201 par ₹7, 3.5%, par tabhi jab price wapas aaye."),
    },
    fake: {
      set: t("Two breakouts. One is real, one is not. Pull them forward and say when you know.", "Do breakout. Ek asli, ek nakli. Aage kheencho aur bolo kab pata chala."),
      hand: t("Go on", "Aage chalo"),
      names: [t("Chart A", "Chart A"), t("Chart B", "Chart B")],
      same: t("Both look the same. To everybody.", "Dono bilkul ek jaise. Sabke liye."),
      after: [t("Back in the box", "Wapas dabbe mein"), t("It held", "Tika raha")],
      say: t("Only now can you tell them apart.", "Farak ab jaake dikha."),
      end: t("Your defence is dull, and it works.", "Bachne ka tareeka boring hai, par chalta hai."),
      why: t("A stop on the other side of the zone, placed together with the entry. If the price is back inside, the reason for your trade is gone.", "Entry ke saath hi stop, zone ke doosri taraf. Price wapas andar aa gaya to trade ki wajah hi khatam."),
      alt: t("Two price charts that are identical up to the breakout. Then one falls back into the box and one stays above it.", "Do chart, breakout tak ekdum same. Phir ek wapas dabbe mein girta hai, ek upar tika rehta hai."),
    },
    real: {
      set: t("28 September 2026, Bitcoin. The price broke below a level, came back up to it, and closed below again. Textbook. You bet on a fall.", "28 September 2026, Bitcoin. Price level ke neeche toota, wapas level tak aaya, phir neeche band. Kitaab wala case. Tumne girne par daav lagaya."),
      hand: t("Go on, candle by candle", "Aage, ek ek candle"),
      now: t("Your result", "Tumhara result"),
      entry: "Entry $83,083",
      stop: "Stop $84,272",
      end: t("Eight hours, and it was over.", "Aath ghante, aur khatam."),
      why: t("The rules were followed and it failed. That is why the stop goes in together with the entry.", "Rule sab maane, phir bhi fail. Isiliye stop entry ke saath hi lagta hai."),
      tag: t("Real prices, 4-hour candles, ₹20,000, costs included", "Asli price, 4-hour candle, ₹20,000, kharcha juda hua"),
      alt: t("Real Bitcoin candles. The short trade starts at $83,083 and ends at the stop at $84,272: about −₹346.", "Asli Bitcoin candle. Short $83,083 par shuru, stop $84,272 par khatam: lagbhag −₹346."),
    },
    test: {
      set: t("One case proves nothing. So we took every first retest since 2017. Here they all are.", "Ek case se kuch saabit nahi hota. To 2017 se har pehla retest liya. Sab yahan hain."),
      end: t("Close to random. 44.1% against 45.5%.", "Tukke ke paas. 44.1%, tukka 45.5%."),
      why: t("A neat retest gives you a tidy place for a stop. It does not hand you an advantage on its own.", "Retest tumhe stop ki saaf jagah deta hai. Akele dum par jeetne ka nuskha nahi deta."),
      tag: t("Bitcoin and Ethereum, 2017 to 2026", "Bitcoin aur Ethereum, 2017 se 2026"),
    },
    answer: { line: t("What does it cost you? Hurrying costs risk. Waiting costs trades.", "Keemat kya hai? Jaldi mein risk zyada. Rukne mein trade chhoot-te hain."), a: t(`Chase at ${r(104)}`, `${r(104)} par bhaage`), b: t(`Wait for ${r(100.5)}`, `${r(100.5)} ka wait`), per: t("risk per coin", "har coin ka risk"), rest: t("Both are allowed. Choosing by mood is not.", "Dono chalega. Mood se chunna nahi chalega.") },
    keep: t("Keep this one sentence", "Bas yeh ek baat yaad rakho"),
    task: { look: t("One breakout from last month:", "Pichhle mahine ka ek breakout:"), rows: [t("Risk if I chase", "Bhaagne par risk"), t("Risk if I wait", "Rukne par risk"), t("Did it come back?", "Wapas aaya tha?")] },
    next: {
      lines: [t("A famous gauge on your chart says 28.", "Chart par ek mashhoor meter 28 dikha raha."), t("The internet shouts: \"Oversold! Buy!\"", "Poora internet bola: \"Oversold! Khareed!\"")],
      big: t("We followed it 993 times. It did worse than chance.", "Humne 993 baar maana. Tukke se bhi kharab."),
      ask: t("So what is it good for?", "To yeh kis kaam ka?"),
      go: t("Go to lesson 23", "Lesson 23 kholo"),
      alt: t("A half-round gauge from 0 to 100 with its needle at 28.", "0 se 100 ka aadha gol meter, sui 28 par."),
    },
  };
}
export type LeaveWords = ReturnType<typeof leaveWords>;
