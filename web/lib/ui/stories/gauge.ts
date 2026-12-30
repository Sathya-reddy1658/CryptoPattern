import type { Locale } from "@/lib/contracts";

/** Lesson 23: a famous gauge says sell, and the price climbs on. */
export function gaugeWords(locale: Locale) {
  const hi = locale === "hinglish";
  const t = (e: string, h: string) => (hi ? h : e);
  const p = hi ? { price: 800, atr: 20, gain: 2, loss: 3 } : { price: 500, atr: 12, gain: 3, loss: 1 };
  return {
    p,
    words: t("Read this part in words", "Yeh hissa shabdon mein padho"),
    wordsFirst: t("Read the start in words", "Shuruaat shabdon mein padho"),
    open: {
      set: t("A famous gauge was above 70: \"Too expensive.\" Now it turns down. You bet ₹20,000 on a fall. Pull.", "Ek mashhoor meter 70 ke upar tha: \"Bahut mehnga.\" Ab neeche muda. Tumne girne par ₹20,000 lagaye. Kheencho."),
      hand: t("Go on, candle by candle", "Aage, ek ek candle"),
      now: t("Your result", "Tumhara result"),
      later: t("32 hours, and you are out. The price did not care about the gauge.", "32 ghante, aur tum bahar. Price ko meter se koi matlab nahi tha."),
      ask: t("What did it not know?", "Use kya nahi pata tha?"),
      go: t("Look inside", "Andar dekho"),
      tag: t("Real Bitcoin prices, September 2026, costs included", "Asli Bitcoin price, September 2026, kharcha juda hua"),
      alt: t("Real Bitcoin candles. The RSI signal says sell on 20 September 2026, the price rises and reaches the stop 32 hours later.", "Asli Bitcoin candle. RSI ne 20 September 2026 ko becho bola, price chadha aur 32 ghante baad stop laga."),
    },
    slip: { a: t("The gauge said", "Meter bola"), as: t("sell", "becho"), b: t("It cost you", "Tumhare gaye"), rest: t("Its name is RSI. Its twin is even more famous: \"Under 30, so buy!\" We tested both together, 993 times.", "Iska naam RSI hai. Judwa bhai aur mashhoor: \"30 ke neeche, khareed lo!\" Humne dono ko 993 baar test kiya.") },
    common: {
      set: t("Four gauges on one chart. Move the last candle and watch all four.", "Ek chart par chaar meter. Aakhri candle hilao aur chaaron dekho."),
      hand: t("Last price", "Aakhri price"),
      names: ["RSI", t("Average of 20", "20 ka average"), t("Usual candle", "Aam candle"), t("Upper band", "Upar ki band")],
      end: t("Four gauges agreeing is one witness wearing four hats.", "Chaar gawah nahi. Ek hi aadmi, chaar topi."),
      why: t("They are all made from the candles you are already looking at. They know nothing extra. They only show it differently, and a little later.", "Sab unhi candles se bante hain jo tum already dekh rahe ho. Extra kuch nahi pata. Wahi baat, thodi der se."),
      alt: t("A chart with an average and a band. Moving the last candle changes RSI, the average, the usual candle size and the band at once.", "Chart par average aur band. Aakhri candle hilane se RSI, average, aam candle ka size aur band, sab ek saath badalte hain."),
    },
    sum: {
      set: t("RSI is one sum. Pull how much the price gained and lost on average.", "RSI ek hisaab hai. Kheencho ki average badhat kitni, girawat kitni."),
      gain: t("Average gain", "Average badhat"),
      loss: t("Average loss", "Average girawat"),
      big: [t("Mostly down", "Zyada girawat"), t("About even", "Barabar"), t("Mostly up", "Zyada badhat")],
      formula: "100 × {g} ÷ ({g} + {l})",
      end: t("It is a speedometer. A fast car can keep going fast.", "Yeh speedometer hai, brake nahi. Gaadi 120 par hai to 130 bhi ja sakti hai."),
      why: t("RSI compares the gains and losses of the last 14 candles, on a scale from 0 to 100. That is all it says.", "RSI pichhli 14 candle ki badhat aur girawat ko taulta hai, 0 se 100 ke beech. Bas itna hi."),
      alt: t("A gauge from 0 to 100. With an average gain of ₹3 and an average loss of ₹1 the needle stands at 75.", "0 se 100 ka meter. Average badhat ₹2, average girawat ₹3, sui 40 par."),
    },
    test: {
      set: t("Now the test. Two famous signals, every case since 2017.", "Ab test. Do mashhoor signal, 2017 se har case."),
      picks: [t("RSI back from 30 or 70", "RSI 30 ya 70 se waapsi"), t("50 and 200 average cross", "50 aur 200 average ka cross")],
      ends: [t("\"It fell a lot, so it must bounce\" was a bad reason to buy.", "\"Bahut gir gaya, ab uchhlega\" kharab wajah nikli."), t("The golden cross: no better and no worse than chance.", "Golden cross: naam sone ka, result tukke jaisa.")],
      whys: [t("It worked 40.6% of the time, random entries 45.4%. Luck is a poor explanation for a gap this clear. Average after costs: −0.93%.", "40.6% chala, tukka 45.4%. Itna saaf fark, \"kismat kharab thi\" bolna mushkil. Kharche ke baad average: −0.93%."), t("It worked 46.2% of the time, random entries 45.5%. Average after costs: +0.06%.", "46.2% chala, tukka 45.5%. Kharche ke baad average: +0.06%.")],
      tag: t("Bitcoin and Ethereum, 4-hour candles", "Bitcoin aur Ethereum, 4-hour candle"),
    },
    jobs: {
      set: t("Gauges do two jobs well. Neither of them is \"buy\". Pull through the chart.", "Meter do kaam acche karte hain. Dono mein \"khareed\" nahi hai. Chart par chalo."),
      picks: [t("Name the trend", "Trend ka naam"), t("Measure normal", "Normal naapo")],
      hand: t("Move along the chart", "Chart par aage"),
      above: t("Above the average", "Average ke upar"),
      below: t("Below the average", "Average ke neeche"),
      trendSay: t("An argument turns into a yes or a no.", "Behes khatam. Haan ya na."),
      size: t("{n} is normal here", "Yahan {n} aam hai"),
      sizeSay: t("So big was an ordinary candle lately. A stop should not sit inside that noise.", "Pichhle dino ek aam candle itni badi thi. Stop is shor ke andar nahi baithna chahiye."),
      end: t("One describes direction, one describes size.", "Ek direction batata hai, ek size."),
      why: t("The average of 20 candles names the trend. The usual candle size is called ATR. Bollinger Bands show when a price is unusually quiet or unusually stretched.", "20 candle ka average trend ka naam batata hai. Aam candle ke size ko ATR kehte hain. Bollinger Bands dikhate hain price kab ajeeb shaant hai, kab zyada khincha hua."),
      tag: t("Example, not real prices", "Example, asli price nahi"),
      alt: t("A price with its average of 20 candles, and a bracket that shows how big an ordinary candle is.", "Price ke saath 20 candle ka average, aur ek nishaan jo aam candle ka size dikhata hai."),
    },
    clean: {
      set: t("This is how many charts look. Take things off until you can see the price.", "Bahut logon ka chart aisa hi dikhta hai. Hatate jao jab tak price na dikhe."),
      of: [t("Average 5", "Average 5"), t("Average 9", "Average 9"), t("Average 20", "Average 20"), t("Average 30", "Average 30"), t("Upper band", "Upar ki band"), t("Lower band", "Neeche ki band")],
      lines: t("{n} lines", "{n} line"),
      many: t("Where is the price?", "Price kahan hai?"),
      few: t("There it is.", "Yeh raha."),
      none: t("Only candles", "Sirf candles"),
      noneSay: t("Also fine.", "Yeh bhi chalega."),
      end: t("Want to add something? Remove something first.", "Kuch jodna hai? Pehle kuch hatao."),
      why: t("A clean start: candles, one average of 20, ATR for the stop distance, volume bars if you like. Then ask what each one decided this month. No answer means it is decoration.", "Saaf shuruaat: candles, 20 ka ek average, stop ki doori ke liye ATR, mann ho to volume. Phir poochho is mahine isne kaunsa faisla badla. Jawaab nahi to decoration hai."),
      alt: t("Candles covered by six lines. Each line can be taken off until only the price is left.", "Candles par chhe line. Ek ek karke hatao, jab tak sirf price na bache."),
    },
    worth: {
      set: t(`A coin at ₹${p.price}. An ordinary candle is ₹${p.atr}. How much room do you give your stop?`, `Coin ₹${p.price} par. Aam candle ₹${p.atr} ki. Stop ko kitni jagah doge?`),
      hand: t("Ordinary candles of room", "Aam candle jitni jagah"),
      stop: "Stop",
      size: t("Trade for ₹400 of risk", "₹400 risk par trade"),
      end: t("More room, smaller trade. The loss stays ₹400.", "Jagah zyada, trade chhota. Loss wahi ₹400."),
      why: t("The gauge never told you to buy. It told you how much room to give, and that is more useful.", "Meter ne khareedne ko nahi bola. Usne bataya kitni jagah do. Kaam ki baat wahi thi."),
      tag: t("Example, costs of 0.30% included", "Example, 0.30% kharcha juda hua"),
      alt: t("With 1.5 ordinary candles of room the stop stands at ₹482, 3.6% away, and the trade is about ₹10,256.", "1.5 aam candle ki jagah par stop ₹770, 3.75% door, aur trade lagbhag ₹9,877."),
    },
    answer: { line: t("What did it not know? The next candle. It only knows the old ones.", "Use kya nahi pata tha? Agli candle. Use sirf purani pata hain."), a: t("Good for", "Kaam ka"), as: t("direction, size", "direction, size"), b: t("Not good for", "Bekaar"), bs: t("\"buy now\"", "\"abhi khareed\""), rest: t("Keep one gauge. Know what it cannot see.", "Ek meter rakho. Jaano woh kya nahi dekh sakta.") },
    keep: t("Keep this one sentence", "Bas yeh ek baat yaad rakho"),
    task: { look: t("One day with only candles. What did you miss?", "Ek din sirf candles. Kiski kami lagi?"), row: t("I put it back because", "Wapas lagaya kyunki") },
    next: {
      lines: [t("You put your stop just below the low.", "Tumne stop low ke theek neeche rakha."), t("The price dips, takes it, and flies.", "Price neeche aaya, stop liya, aur udd gaya.")],
      big: t("Exactly where you said it would go.", "Theek wahin jahan tumne bola tha."),
      ask: t("Who knew where it was?", "Kisko pata tha?"),
      go: t("Go to lesson 24", "Lesson 24 kholo"),
      alt: t("A price dips just under an old low and then rises steeply.", "Price purane low ke zara neeche jaata hai aur phir tezi se chadhta hai."),
    },
  };
}
export type GaugeWords = ReturnType<typeof gaugeWords>;
