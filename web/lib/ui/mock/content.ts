import type { ContentFrontmatter, ContentType, Locale, PatternFrontmatter } from "@/lib/contracts";

/**
 * Stand-in pages used only while content/<locale>/<type>/ is empty.
 * Bodies say PLACEHOLDER so nobody mistakes them for finished lessons.
 */
export interface Doc {
  meta: ContentFrontmatter;
  body: string;
  /** Set when the page is shown in another language because this one is missing. */
  fallback?: boolean;
}

type Both = [en: string, hinglish: string];

const note: Record<Locale, string> = {
  en: "PLACEHOLDER: the content session writes these notes.",
  hinglish: "PLACEHOLDER: yeh notes content session likhega.",
};
const base = { updated: "2026-12-29", status: "draft" as const, related: [] };
const pick = (b: Both, l: Locale) => (l === "en" ? b[0] : b[1]);

const lessons: [string, Both, Both][] = [
  ["what-is-a-candle", ["What is a candle?", "Candle kya hoti hai?"], ["Open, high, low, close: one small drawing that holds four prices.", "Open, high, low, close: ek chhoti drawing mein chaar price."]],
  ["stop-loss-basics", ["Stop-loss: decide the exit first", "Stop-loss: exit pehle tay karo"], ["Where you will leave a trade that goes wrong, chosen before you enter.", "Trade ulta gaya toh kahan niklenge, yeh entry se pehle tay karna."]],
  ["what-is-leverage", ["What leverage really does", "Leverage asal mein kya karta hai"], ["Borrowed size makes small moves big, in both directions.", "Udhaar ki size chhote move ko bada bana deti hai, dono taraf."]],
  ["why-patterns-fail", ["Why patterns fail", "Pattern fail kyun hote hain"], ["A pattern is a clue about the past, not a promise about the next candle.", "Pattern beete hue kal ka ishara hai, agli candle ka vaada nahi."]],
];
const guides: typeof lessons = [
  ["telegram-signals-fake-or-real", ["Telegram crypto signals: fake or real?", "Telegram crypto signals: asli ya nakli?"], ["What to ask before you trust any group with your time.", "Kisi bhi group par bharosa karne se pehle kya poochhna hai."]],
];
const safety: typeof lessons = [
  ["report-a-crypto-scam", ["How to report a crypto scam", "Crypto scam report kaise karein"], ["Who to call first and what to keep as proof.", "Pehle kisko call karna hai aur kya saboot rakhna hai."]],
];
const glossary: typeof lessons = [
  ["candle", ["Candle", "Candle"], ["A mark on a chart that shows the open, high, low and close price for one period.", "Chart ka ek nishaan jo ek samay ka open, high, low aur close price dikhata hai."]],
  ["futures", ["Futures", "Futures"], ["A contract that follows a coin’s price without you owning the coin. Usually traded with leverage.", "Contract jo coin ke price ke saath chalta hai, coin aapke paas nahi hota. Aksar leverage ke saath."]],
  ["leverage", ["Leverage", "Leverage"], ["Trading with a bigger size than your own money. Losses grow as fast as gains.", "Apne paise se badi size mein trade karna. Loss bhi utni hi tezi se badhta hai."]],
  ["liquidation", ["Liquidation", "Liquidation"], ["When an exchange force-closes a leveraged trade because your margin is nearly gone.", "Margin khatam hone par exchange ka trade zabardasti band kar dena."]],
  ["long", ["Long", "Long"], ["A trade that gains when the price rises.", "Trade jisme price badhne par fayda hota hai."]],
  ["margin", ["Margin", "Margin"], ["The part of your own money locked to keep a leveraged trade open.", "Aapka woh paisa jo leveraged trade khula rakhne ke liye lock hota hai."]],
  ["short", ["Short", "Short"], ["A trade that gains when the price falls.", "Trade jisme price girne par fayda hota hai."]],
  ["spot", ["Spot", "Spot"], ["Buying or selling the coin itself, with no borrowed size.", "Seedha coin kharidna ya bechna, bina udhaar ke."]],
  ["stop-loss", ["Stop-loss", "Stop-loss"], ["A price you choose in advance where a losing trade closes.", "Pehle se tay kiya price jahan ghaate wala trade band hota hai."]],
  ["tds", ["TDS", "TDS"], ["Tax cut at the time of a sale. For crypto the general rate is 1%.", "Bechte waqt hi kata hua tax. Crypto mein aam rate 1% hai."]],
  ["wick", ["Wick", "Wick"], ["The thin line on a candle that shows how far price went before coming back.", "Candle ki patli line, jo dikhati hai price kahan tak gaya aur laut aaya."]],
];

const patterns: [string, Both, PatternFrontmatter["direction"], PatternFrontmatter["kind"], Both][] = [
  ["hammer", ["Hammer", "Hammer"], "bullish", "candlestick", ["Small body, long lower wick, after a fall.", "Chhoti body, neeche lambi wick, giravat ke baad."]],
  ["hanging-man", ["Hanging man", "Hanging man"], "bearish", "candlestick", ["Same shape as a hammer, but after a rise.", "Shape hammer jaisi, par tezi ke baad."]],
  ["shooting-star", ["Shooting star", "Shooting star"], "bearish", "candlestick", ["Small body, long upper wick, after a rise.", "Chhoti body, upar lambi wick, tezi ke baad."]],
  ["inverted-hammer", ["Inverted hammer", "Inverted hammer"], "bullish", "candlestick", ["Small body, long upper wick, after a fall.", "Chhoti body, upar lambi wick, giravat ke baad."]],
  ["doji", ["Doji", "Doji"], "neutral", "candlestick", ["Opens and closes at almost the same price.", "Open aur close lagbhag ek hi price par."]],
  ["bullish-engulfing", ["Bullish engulfing", "Bullish engulfing"], "bullish", "candlestick", ["A rising body that covers the whole falling body before it.", "Upar wali body jo pichhli neeche wali body ko poora dhak le."]],
  ["bearish-engulfing", ["Bearish engulfing", "Bearish engulfing"], "bearish", "candlestick", ["A falling body that covers the whole rising body before it.", "Neeche wali body jo pichhli upar wali body ko poora dhak le."]],
  ["morning-star", ["Morning star", "Morning star"], "bullish", "candlestick", ["Big fall, small pause, then a strong rise.", "Badi giravat, chhota sa pause, phir tez uthaan."]],
  ["evening-star", ["Evening star", "Evening star"], "bearish", "candlestick", ["Big rise, small pause, then a strong fall.", "Badi tezi, chhota sa pause, phir tez giravat."]],
  ["piercing-line", ["Piercing line", "Piercing line"], "bullish", "candlestick", ["Opens lower, then closes above the middle of the last fall.", "Neeche khulti hai, phir pichhli giravat ke beech se upar band."]],
  ["dark-cloud-cover", ["Dark cloud cover", "Dark cloud cover"], "bearish", "candlestick", ["Opens higher, then closes below the middle of the last rise.", "Upar khulti hai, phir pichhli tezi ke beech se neeche band."]],
  ["three-white-soldiers", ["Three white soldiers", "Three white soldiers"], "bullish", "candlestick", ["Three strong rising candles in a row.", "Lagataar teen tez upar wali candles."]],
  ["three-black-crows", ["Three black crows", "Three black crows"], "bearish", "candlestick", ["Three strong falling candles in a row.", "Lagataar teen tez neeche wali candles."]],
  ["double-top", ["Double top", "Double top"], "bearish", "chart", ["Price fails twice near the same high.", "Price ek hi upari level se do baar laut aaye."]],
  ["double-bottom", ["Double bottom", "Double bottom"], "bullish", "chart", ["Price holds twice near the same low.", "Price ek hi neeche ke level par do baar ruk jaaye."]],
];

export function mockDocs(type: ContentType, locale: Locale): Doc[] {
  if (type === "patterns") {
    return patterns.map(([slug, title, direction, kind, text], i) => ({
      meta: { ...base, type, slug, locale, title: pick(title, locale), description: pick(text, locale), level: "beginner", order: i + 1, direction, kind, studyId: slug },
      body: note[locale],
    }));
  }
  const rows = { lessons, guides, safety, glossary }[type];
  return rows.map(([slug, title, text], i) => ({
    meta: { ...base, type, slug, locale, title: pick(title, locale), description: pick(text, locale), level: "beginner", order: i + 1 },
    body: note[locale],
  }));
}
