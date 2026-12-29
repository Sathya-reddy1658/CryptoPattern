import type { ContentType, Locale } from "@/lib/contracts";

type Text = { title: string; description: string };

/** Titles and descriptions for the homepage and the list pages. */
export const HOME: Record<Locale, Text> = {
  en: {
    title: "Learn crypto charts by practising, not by tips",
    description: "Free crypto lessons for Indian beginners in English and Hinglish. Practise on real past charts, see tested failure rates and count risk in rupees.",
  },
  hinglish: {
    title: "Crypto chart seekho, practice se, tips se nahi",
    description: "India ke beginners ke liye free crypto lessons, Hinglish mein. Asli purane chart par practice, patterns ki asli failure rate, aur risk rupaye mein.",
  },
};

export const HUBS: Record<ContentType, Record<Locale, Text>> = {
  lessons: {
    en: { title: "10 free crypto trading lessons for beginners", description: "Ten short lessons in order, from reading one candle to building a trading plan. Rupee examples, a 3-question quiz each, and no sign-up needed to learn." },
    hinglish: { title: "Crypto trading seekho: 10 free lessons", description: "Ek candle padhne se le kar apna trading plan banane tak, das chhote lesson, sahi order mein. Rupaye ke example, har lesson ke baad 3 sawaal ka quiz." },
  },
  patterns: {
    en: { title: "15 crypto chart patterns with failure rates", description: "Candlestick and chart patterns with exact rules, real failed examples and tested failure rates on Bitcoin and Ethereum from 2017 to 2026, after costs." },
    hinglish: { title: "15 crypto chart patterns, asli failure rate ke saath", description: "Candlestick aur chart patterns: pakke rules, asli fail example, aur Bitcoin aur Ethereum par 2017 se 2026 tak ki failure rate, kharcha jod ke." },
  },
  guides: {
    en: { title: "Crypto guides for India: tax, exchanges, journal", description: "Practical guides for Indian beginners: crypto tax basics, judging an exchange, reading a signal, keeping a journal and the mistakes that cost the most." },
    hinglish: { title: "Crypto guides India ke liye: tax, exchange, journal", description: "Kaam ki guides: crypto tax ki basics, exchange kaise parkhein, signal kaise padhein, journal kaise likhein, aur sabse mehngi galtiyan. Rupaye mein." },
  },
  glossary: {
    en: { title: "Crypto trading glossary with rupee examples", description: "Crypto trading words explained in plain English, each with a worked rupee example: stop loss, leverage, liquidation, slippage, funding, TDS and more." },
    hinglish: { title: "Crypto trading ke shabd, rupaye ke example se", description: "Stop loss, leverage, liquidation, slippage, funding, TDS: crypto trading ke shabd seedhi Hinglish mein, har ek ke saath rupaye ka hisaab." },
  },
  safety: {
    en: { title: "Crypto scam safety: spot it, check it, report it", description: "How fake crypto signal groups work, how to check an app in 10 minutes, and what to do in the first hour if you were cheated in India. Free to read." },
    hinglish: { title: "Crypto scam se bacho: pehchano, check karo, report", description: "Nakli crypto signal group kaise chalte hain, app 10 minute mein kaise check karein, aur thagi ho jaaye to pehle ek ghante mein kya karna hai." },
  },
};

/** Names used in breadcrumbs. */
export const LABELS: Record<Locale, Record<ContentType, string> & { home: string }> = {
  en: { home: "Home", lessons: "Lessons", patterns: "Patterns", guides: "Guides", glossary: "Glossary", safety: "Safety" },
  hinglish: { home: "Home", lessons: "Lessons", patterns: "Patterns", guides: "Guides", glossary: "Shabd", safety: "Suraksha" },
};
