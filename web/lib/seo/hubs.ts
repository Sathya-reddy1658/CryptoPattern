import contactEn from "@/content/en/copy/contact.json";
import contactHi from "@/content/hinglish/copy/contact.json";
import type { ContentType, Locale } from "@/lib/contracts";

type Text = { title: string; description: string };

/** Titles and descriptions for the homepage and the list pages. */
export const HOME: Record<Locale, Text> = {
  en: {
    title: "Crypto signals and a free trading course",
    description: "Crypto signals with an entry, a stop, three targets and the reason, plus 32 free lessons and 45 chart patterns in 3D. In English and Hinglish.",
  },
  hinglish: {
    title: "Crypto signals aur free trading course, Hinglish mein",
    description: "Entry, stop, teen target aur wajah wale crypto signals. Saath mein 32 free lesson aur 45 chart pattern 3D mein. Seedhi Hinglish, India ke liye.",
  },
};

export const HUBS: Record<ContentType, Record<Locale, Text>> = {
  lessons: {
    en: { title: "Zero to Pro: free crypto trading course", description: "40 lessons in 8 levels, from your first coin to your own playbook. The first 32 are free with no sign-up. The last 8 are part of PRO." },
    hinglish: { title: "Zero to Pro: free crypto trading course Hinglish mein", description: "40 lesson, 8 level, pehle coin se apni playbook tak. Pehle 32 free hain, sign-up bhi nahi chahiye. Aakhri 8 PRO mein hain." },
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
export type SitePage = "signals" | "results" | "pro" | "tools" | "paper-trading" | "terms" | "contact";
/** Not approved yet, so not for search engines. Remove a name once the owner and the lawyer have agreed to its text. */
export const DRAFT_SITE_PAGES: ReadonlySet<SitePage> = new Set<SitePage>(["terms", "contact"]);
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
    en: { title: "PRO: see every open signal in full", description: "Compare Free and PRO side by side. 32 lessons, the tools and all results stay free. PRO adds every live signal and 8 lessons. Join the waitlist." },
    hinglish: { title: "PRO: har open signal poora dekho", description: "Free aur PRO aamne saamne. 32 lesson, tools aur results free hi rahenge. PRO mein har live signal aur 8 lesson aur. Waitlist mein aa jao." },
  },
  tools: {
    en: { title: "Crypto calculators in rupees: size, risk, tax", description: "Work out your trade size, profit after fees, liquidation price and crypto tax in rupees. Free calculators, no sign-up, with the maths explained." },
    hinglish: { title: "Crypto calculator rupaye mein: size, risk, tax", description: "Trade ka size, fees ke baad profit, liquidation price aur crypto tax, sab rupaye mein nikaalo. Free calculator, sign-up nahi, hisaab bhi samjhaya hai." },
  },
  "paper-trading": {
    en: { title: "Crypto paper trading with live prices", description: "Practise crypto trades with virtual money and live prices. Set a stop, a target and a size, then see what fees do to the result. No sign-up needed." },
    hinglish: { title: "Crypto paper trading, live price ke saath", description: "Virtual paise se crypto trade ki practice, live price par. Stop, target aur size lagao, phir dekho fees ke baad kya bacha. Sign-up nahi chahiye." },
  },
  terms: {
    en: { title: "Terms of use", description: "The rules for using this site in plain words: 18 and over only, for education and not advice, and why every trade is your own decision." },
    hinglish: { title: "Terms: site use karne ke rules", description: "Site use karne ke rules seedhi bhasha mein: sirf 18+, seekhne ke liye hai, salah nahi, aur har trade ka faisla aapka apna hai." },
  },
  contact: {
    en: { title: contactEn.title, description: contactEn.description },
    hinglish: { title: contactHi.title, description: contactHi.description },
  },
};

/** Personal pages: never in a search result. Each keeps a title for the browser tab and for shared links. */
export type PrivatePage = "account" | "journal" | "journal/weekly-review" | "paper-trading/replay" | "sign-in" | "signal";
export const PRIVATE_PAGES: Record<PrivatePage, Record<Locale, Text>> = {
  account: {
    en: { title: "Your account", description: "Your lessons, your plan and your settings in one place. Download your account data or delete your account at any time." },
    hinglish: { title: "Aapka account", description: "Aapke lesson, plan aur settings ek jagah. Apna data kabhi bhi download karo, ya account delete karo." },
  },
  journal: {
    en: { title: "Trade journal", description: "Write down every trade and see which habit costs you the most. Only you can open your journal." },
    hinglish: { title: "Trade journal", description: "Har trade likho aur dekho kaunsi aadat sabse mehngi padti hai. Journal sirf aap khol sakte ho." },
  },
  "journal/weekly-review": {
    en: { title: "Weekly review", description: "One page made from your own trades of the week, with one thing to fix next week." },
    hinglish: { title: "Hafte ka review", description: "Hafte ke aapke apne trades se bana ek panna, aur agle hafte theek karne ki ek cheez." },
  },
  "paper-trading/replay": {
    en: { title: "Market replay", description: "Play a past day candle by candle and practise your decisions without knowing what comes next. Part of PRO." },
    hinglish: { title: "Market replay", description: "Purana din candle dar candle chalao aur aage ka jaane bina faisle ki practice karo. PRO ka hissa." },
  },
  "sign-in": {
    en: { title: "Sign in", description: "Sign in with a code sent to your email. It saves your lessons, journal and settings on every phone you use." },
    hinglish: { title: "Sign in", description: "Email par aaye code se sign in karo. Lesson, journal aur settings har phone par saath rahenge." },
  },
  signal: {
    en: { title: "Crypto signal", description: "One signal with its entry, stop, targets and what happened. For education, not financial advice." },
    hinglish: { title: "Crypto signal", description: "Ek signal, uski entry, stop, target aur aage kya hua. Seekhne ke liye hai, financial advice nahi." },
  },
};

/** Names used in breadcrumbs. */
export const LABELS: Record<Locale, Record<ContentType, string> & { home: string }> = {
  en: { home: "Home", lessons: "Academy", patterns: "Patterns", guides: "Guides", glossary: "Glossary", safety: "Guides" },
  hinglish: { home: "Home", lessons: "Academy", patterns: "Patterns", guides: "Guides", glossary: "Shabd", safety: "Guides" },
};
