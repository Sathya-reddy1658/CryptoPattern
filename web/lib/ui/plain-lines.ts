import type { Locale } from "@/lib/contracts";

/** Lessons of levels 1 to 3 whose name or promise needs a trading word. The list of lessons says it in everyday words instead. */
const plain: Record<string, Record<Locale, string>> = {
  "coins-tokens-and-stablecoins": { en: "There are four kinds of coin. Each one can lose your money in its own way.", hinglish: "Coin chaar tarah ke hote hain. Har ek paisa alag tareeke se dubata hai." },
  "orders-and-costs": { en: "Every buy has small costs you don't see. Count them before you press the button.", hinglish: "Har khareed mein chhote kharche chhupe hote hain. Button dabane se pehle gino." },
  "reading-candles": { en: "A candle is one red or green bar on a price chart. Learn what one bar tells you.", hinglish: "Candle yaani price chart ka ek laal ya hara bar. Dekho ek bar kya batata hai." },
  "candlestick-patterns": { en: "The same bar can be good news or bad news. It depends on what came before it.", hinglish: "Wahi bar achhi khabar bhi ho sakta hai, buri bhi. Pehle kya hua, us par hai." },
  timeframes: { en: "One bar can cover a minute or a whole day. That choice decides what you pay in costs.", hinglish: "Ek bar ek minute ka bhi hota hai, poore din ka bhi. Isi se tumhara kharcha tay hota hai." },
  volume: { en: "Volume is how much was bought and sold. See if a move had a crowd behind it.", hinglish: "Volume yaani kitna khareeda aur becha gaya. Dekho move ke peeche bheed thi ya nahi." },
  "support-and-resistance": { en: "Price often turns around in the same area. Learn to see that area.", hinglish: "Price aksar ek hi ilaake se mudta hai. Woh ilaaka dekhna seekho." },
  trendlines: { en: "A line along a rising or falling price, and how people bend it to fool themselves.", hinglish: "Chadhte ya girte price ke saath kheenchi line, aur log use modkar khud ko kaise bewakoof banate hain." },
  "market-structure": { en: "Mark only the tops and the bottoms. They show which way the price is going.", hinglish: "Sirf upar ke aur neeche ke mod par nishaan lagao. Pata chal jaata hai price kidhar ja raha hai." },
  "moving-averages": { en: "One smooth line that shows the average price of the last days, and why it is always late.", hinglish: "Pichhle dinon ke average price ki ek line, aur woh hamesha late kyun hoti hai." },
};
export const plainLine = (slug: string, locale: Locale) => plain[slug]?.[locale];
