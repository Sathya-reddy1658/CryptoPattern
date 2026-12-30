import type { Locale } from "@/lib/contracts";

/** Lesson 25: one boring red candle, and why people wait for it. */
export function blockWords(locale: Locale) {
  const hi = locale === "hinglish";
  const t = (e: string, h: string) => (hi ? h : e);
  const k = hi ? 2 : 1;
  const p = hi ? { low: 188, high: 194, stop: 186, target: 202, top: 225 } : { low: 94, high: 97, stop: 93, target: 101, top: 112 };
  return {
    k,
    p,
    words: t("Read this part in words", "Yeh hissa shabdon mein padho"),
    wordsFirst: t("Read the start in words", "Shuruaat shabdon mein padho"),
    open: {
      set: t("A rocket. Everybody looks at the top. Pull back to where it began.", "Rocket. Sab upar dekh rahe hain. Peeche kheencho, jahan se udaan shuru hui."),
      hand: t("Back in time", "Peeche jao"),
      later: t("There. One boring red candle. Some traders wait for days until the price comes back to exactly this one.", "Yeh rahi. Ek boring laal candle. Kuch traders dino tak wait karte hain ki price theek is tak laute."),
      ask: t("Why this one?", "Yahi kyun?"),
      go: t("Find out", "Pata karo"),
      tag: t("Example, not real prices", "Example, asli price nahi"),
      alt: t("A steep rise. The last candle before it is small and red.", "Tez chadhai. Usse pehle ki aakhri candle chhoti aur laal hai."),
    },
    slip: { a: t("Its name", "Iska naam"), as: "order block", b: t("Who sees the orders?", "Order kaun dekh sakta?"), bs: t("nobody", "koi nahi"), rest: t("A story with a very precise address. First the story, then the test.", "Ek kahani, jiska pata bilkul pakka hai. Pehle kahani, phir test.") },
    idea: {
      set: t("You are the large buyer. You need 1,000 coins. How do you buy?", "Bade khareedaar tum ho. 1,000 coin chahiye. Kaise loge?"),
      picks: [t("One click", "Ek click mein"), t("In pieces", "Tukdon mein")],
      paid: t("Average price you pay", "Average price"),
      says: [t("The price runs away from you.", "Price tumse bhaag gaya."), t("You buy while others sell. Nobody notices.", "Jab doosre bech rahe, tab liya. Kisi ne dekha nahi.")],
      end: t("The belief: some of their orders are still waiting down there.", "Maanyata: uske kuch order abhi bhi neeche pade hain."),
      why: t("If the price returns, they buy again. Nobody can see those orders on a chart. So treat it as a story that gives you a precise place to look.", "Price lauta to phir khareedega. Yeh order chart par dikhte nahi. Isliye ise kahani samjho, jo dekhne ki pakki jagah deti hai."),
      tag: t("Example, not real prices", "Example, asli price nahi"),
      alt: t("Two ways to buy 1,000 coins. In one click the price shoots up. In pieces it stays low, and rises only when nobody sells any more.", "1,000 coin khareedne ke do tareeke. Ek click mein price uchhalta hai. Tukdon mein neeche rehta hai, aur tab chadhta hai jab bechne wale khatam."),
    },
    steps: {
      set: t("Find it yourself, in four steps.", "Khud dhoondho, chaar step mein."),
      hand: t("Next step", "Agla step"),
      again: t("Start again", "Phir se shuru"),
      of: [[t("A strong push", "Zor ka push"), t("A few big green candles.", "Kuch badi hari candles.")], [t("It broke a high", "High toda"), t("It closed above the last peak. Traders call that a break of structure.", "Aakhri choti ke upar band. Ise break of structure kehte hain.")], [t("Now go back", "Ab peeche jao"), t("To the last red candle before the push.", "Push se pehle ki aakhri laal candle tak.")], [t("Mark the box", "Dabba banao"), t("From its low to its high. That is the zone.", "Uske low se high tak. Yahi zone.")]],
      end: t("Push, break, back, box.", "Push, toda, peeche, dabba."),
      why: t("This was the bullish kind. For a bearish one, flip everything: the last green candle before a hard fall.", "Yeh bullish wala tha. Bearish ke liye sab ulta: zor ki girawat se pehle ki aakhri hari candle."),
      alt: t("Four steps on one chart: a strong push, a close above the last peak, the last red candle before the push, and a box around it.", "Ek chart par chaar step: zor ka push, aakhri choti ke upar close, push se pehle ki aakhri laal candle, aur uspar dabba."),
    },
    weak: {
      set: t("Not every box is worth keeping. Describe yours: tap to switch each line.", "Har dabba rakhne layak nahi. Apna batao: har line dabake badlo."),
      of: [[t("Fast push, broke a clear high", "Push tez, saaf high toda"), t("Slow push, broke nothing", "Push sust, kuch nahi toota")], [t("Price has not come back yet", "Price abhi lauta nahi"), t("Already touched three times", "Teen baar chhoo chuka")], [t("Same way as the bigger chart", "Bade chart ki taraf"), t("Against the bigger chart", "Bade chart ke khilaaf")], [t("Small, tidy zone", "Zone chhota aur saaf"), t("So tall that the stop is miles away", "Itna lamba ki stop doosre sheher mein")]],
      big: [t("Strong", "Strong"), t("One weak point", "Ek kamzori"), t("Two weak points", "Do kamzori"), t("Delete the box", "Dabba mita do"), t("Delete the box", "Dabba mita do")],
      says: [t("On paper. The test comes later.", "Kaagaz par. Test aage hai."), t("Write it down.", "Likh lo."), t("Think again.", "Phir socho."), t("Your chart will thank you.", "Chart dua dega."), t("Your chart will thank you.", "Chart dua dega.")],
      end: t("Three weak answers are enough.", "Teen weak kaafi hain."),
      why: t("Most boxes you draw at first will not survive this list.", "Shuru ke zyada tar dabbe is list se nahi bachenge."),
    },
    back: {
      set: t(`The box goes from ₹${p.low} to ₹${p.high}. The price was at ₹${p.top} and is falling back. Your order waits at the top of the box.`, `Dabba ₹${p.low} se ₹${p.high}. Price ₹${p.top} tak gaya, ab laut raha. Tumhara order dabbe ke upar wale sire par baitha hai.`),
      picks: [t("One ending", "Ek ending"), t("Another ending", "Doosri ending")],
      hand: t("Go on", "Aage chalo"),
      wait: t("Waiting", "Wait"),
      in: t("You are in", "Tum andar"),
      won: t("Target reached", "Target laga"),
      lost: t("Stopped", "Stop laga"),
      per: t("Per coin", "Har coin par"),
      waitSay: t("The usual plan takes only the first return.", "Aam plan sirf pehli waapsi leta hai."),
      lostSay: t("The candle closed below the box. The story is over.", "Candle dabbe ke neeche band. Kahani khatam."),
      names: ["Entry", "Stop", "Target"],
      end: t("A zone that has been closed through is history, not support.", "Toote zone se pyaar mat karo."),
      why: t(`Entry ₹${p.high}, stop ₹${p.stop} just under the box, first target ₹${p.target}. The same distance both ways.`, `Entry ₹${p.high}, stop ₹${p.stop} dabbe ke zara neeche, pehla target ₹${p.target}. Dono taraf doori barabar.`),
      tag: t("Example, before costs", "Example, kharche se pehle"),
      alt: t("The price returns to the box. In one ending it bounces to the target, in the other a candle closes below the box and the stop is hit.", "Price dabbe tak lautta hai. Ek ending mein target tak uchhalta hai, doosri mein candle dabbe ke neeche band aur stop lagta hai."),
    },
    real: {
      set: t("28 September 2026, Bitcoin comes back up to such a box. Clean zone, all rules followed. You bet on a fall.", "28 September 2026, Bitcoin aise hi dabbe tak upar lauta. Zone saaf, rule sab maane. Tumne girne par lagaya."),
      hand: t("Go on, candle by candle", "Aage, ek ek candle"),
      now: t("Your result", "Tumhara result"),
      entry: "Entry $83,390",
      stop: "Stop $84,845",
      end: t("That is what a stop is for.", "Stop isi din ki naukri karta hai."),
      why: t("Less than two days, and the stop was hit. Nothing was done wrong.", "Do din se kam mein stop. Galti kisi ki nahi."),
      tag: t("Real prices, 4-hour candles, ₹20,000, costs included", "Asli price, 4-hour candle, ₹20,000, kharcha juda hua"),
      alt: t("Real Bitcoin candles. The short trade starts at $83,390 and ends at the stop at $84,845: about −₹409.", "Asli Bitcoin candle. Short $83,390 par shuru, stop $84,845 par khatam: lagbhag −₹409."),
    },
    test: {
      set: t("The most famous idea in \"smart money\" trading. We followed 560 first returns.", "\"Smart money\" duniya ka sabse bada star. Humne 560 pehli waapsi dekhi."),
      end: t("Nothing here says they are special.", "Khaas hone ka koi saboot nahi mila."),
      why: t("40.2% worked, random entries 45.6%. The gap is not big enough to call them worse. Somebody who trades them by eye may choose better than our code. Ask for their full list, losers included.", "40.2% chali, tukka 45.6%. Fark itna bada nahi ki kharab bol dein. Koi bole \"main aankh se behtar chunta hoon\", ho sakta hai. Bas poori list maango, haare hue trade ke saath."),
      tag: t("Bitcoin and Ethereum, 2017 to 2026", "Bitcoin aur Ethereum, 2017 se 2026"),
    },
    answer: { line: t("Why this one? Because of a story. The address is precise, the proof is missing.", "Yahi kyun? Ek kahani ki wajah se. Pata pakka hai, saboot nahi."), a: t("First returns that worked", "Pehli waapsi jo chali"), b: t("Random entries", "Bina soche entry"), rest: t("Use the box to know where you are wrong. Not to know that you are right.", "Dabba batata hai tum kahan galat ho. Yeh nahi ki tum sahi ho.") },
    keep: t("Keep this one sentence", "Bas yeh ek baat yaad rakho"),
    task: { look: t("Five boxes, five first touches:", "Paanch dabbe, paanch pehli baar:"), yes: t("bounced", "uchhla"), no: t("went through", "paar nikla") },
    next: {
      lines: [t("Sometimes the price runs so fast that it leaves a hole.", "Kabhi price itna tez bhaagta hai ki chhed chhod jaata hai."), t("Every trading group says: \"Gaps always get filled.\"", "Har group bolta hai: \"Gap bharne aayega hi aayega.\"")],
      big: t("We counted 2,242 of them.", "Humne 2,242 gap gine."),
      ask: t("Always?", "Hamesha?"),
      go: t("Go to lesson 26", "Lesson 26 kholo"),
      alt: t("Three candles. Between the first and the third stays an empty space.", "Teen candle. Pehli aur teesri ke beech khaali jagah."),
    },
  };
}
export type BlockWords = ReturnType<typeof blockWords>;
