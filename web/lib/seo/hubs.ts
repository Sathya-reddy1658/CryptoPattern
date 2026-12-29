import type { ContentType, Locale } from "@/lib/contracts";

type Text = { title: string; description: string };

/** Titles and descriptions for the homepage and the list pages. */
export const HOME: Record<Locale, Text> = {
  en: {
    title: "Crypto signals and a free trading course",
    description: "Crypto signals with an entry, a stop, three targets and the reason, plus a free 20-episode course and 45 chart patterns in 3D. In English and Hinglish.",
  },
  hinglish: {
    title: "Crypto signals aur free trading course, Hinglish mein",
    description: "Entry, stop, teen target aur wajah wale crypto signals. Saath mein 20 episode ka free course aur 45 chart pattern 3D mein. Seedhi Hinglish, India ke liye.",
  },
};

export const HUBS: Record<ContentType, Record<Locale, Text>> = {
  lessons: {
    en: { title: "Zero to Pro: free crypto trading course", description: "20 free episodes that go from your first candle to your own trading plan: levels, trends, liquidity, order blocks, risk and nerves. No sign-up to watch." },
    hinglish: { title: "Zero to Pro: free crypto trading course Hinglish mein", description: "20 free episode, pehli candle se apne trading plan tak: level, trend, liquidity, order block, risk aur dimaag ka khel. Dekhne ke liye sign-up nahi." },
  },
  patterns: {
    en: { title: "45 crypto chart patterns in 3D, all tested", description: "Spin 45 candlestick and chart patterns in 3D, see the entry, stop and target idea, and how often each one failed on nine years of Bitcoin and Ethereum." },
    hinglish: { title: "45 chart pattern 3D mein, sab test kiye hue", description: "45 candlestick aur chart pattern ghumao, entry, stop, target samjho, aur dekho Bitcoin aur Ethereum ke nau saal mein har ek kitni baar fail hua." },
  },
  guides: {
    en: { title: "Crypto trading guides for India", description: "Your first week, trading with a job, costs, tax, picking an exchange, cheat sheets and scam checks. Short guides that count everything in rupees." },
    hinglish: { title: "Crypto trading guides, India ke hisaab se", description: "Pehla hafta, naukri ke saath trading, fees, tax, exchange chunna, cheat sheet aur scam check. Chhoti guides, poora hisaab rupaye mein." },
  },
  glossary: {
    en: { title: "65 crypto trading words, explained with charts", description: "Order block, RSI, liquidation, spread, TDS: 65 trading words in plain English, each with a chart idea and a small sum you can follow." },
    hinglish: { title: "65 trading shabd, chart ke saath samjho", description: "Order block, RSI, liquidation, spread, TDS: 65 trading shabd seedhi Hinglish mein, har ek ke saath chart aur chhota sa hisaab." },
  },
  // Safety pages are listed on the guides page. This text is only used if that ever changes.
  safety: {
    en: { title: "Crypto scam checks", description: "How fake crypto signal groups work, how to check an app in 10 minutes, and what to do in the first hour if you were cheated in India." },
    hinglish: { title: "Crypto scam se bacho", description: "Nakli signal group kaise chalte hain, app 10 minute mein kaise check karein, aur thagi ho jaaye to pehle ek ghante mein kya karna hai." },
  },
};

/** Pages the frontend builds from data or copy files, with no page in content/. */
export type SitePage = "signals" | "results" | "pro" | "tools";
export const SITE_PAGES: Record<SitePage, Record<Locale, Text>> = {
  signals: {
    en: { title: "Live crypto signals: entry, stop and targets", description: "Open crypto signals with the entry, the stop, three targets and the reason behind each one. Filter by coin and direction. For education, not advice." },
    hinglish: { title: "Live crypto signals: entry, stop aur target", description: "Abhi ke crypto signals, entry, stop, teen target aur wajah ke saath. Coin aur direction se filter karo. Seekhne ke liye hai, advice nahi." },
  },
  results: {
    en: { title: "Crypto signal results: every closed trade", description: "The full list of finished signals after fees, with losses and cancelled ones left in. See the rules we count by and replay any trade." },
    hinglish: { title: "Signal results: har band trade ki list", description: "Khatam hue saare signals, fees kaat ke. Haare aur cancel hue bhi list mein. Ginti ke rules padho aur koi bhi trade phir se chala ke dekho." },
  },
  pro: {
    en: { title: "PRO: see every open signal in full", description: "Compare Free and PRO side by side. The course, tools and results stay free. PRO opens every live signal. Not on sale yet, so join the waitlist." },
    hinglish: { title: "PRO: har open signal poora dekho", description: "Free aur PRO aamne saamne. Course, tools aur results free hi rahenge. PRO mein har live signal khula. Abhi bikta nahi, waitlist mein aa jao." },
  },
  tools: {
    en: { title: "Crypto calculators in rupees: size, risk, tax", description: "Work out your trade size, profit after fees, liquidation price and crypto tax in rupees. Free calculators, no sign-up, with the maths explained." },
    hinglish: { title: "Crypto calculator rupaye mein: size, risk, tax", description: "Trade ka size, fees ke baad profit, liquidation price aur crypto tax, sab rupaye mein nikaalo. Free calculator, sign-up nahi, hisaab bhi samjhaya hai." },
  },
};

/** Names used in breadcrumbs. */
export const LABELS: Record<Locale, Record<ContentType, string> & { home: string }> = {
  en: { home: "Home", lessons: "Academy", patterns: "Patterns", guides: "Guides", glossary: "Glossary", safety: "Guides" },
  hinglish: { home: "Home", lessons: "Academy", patterns: "Patterns", guides: "Guides", glossary: "Shabd", safety: "Guides" },
};
