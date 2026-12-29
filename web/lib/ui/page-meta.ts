import type { Metadata } from "next";
import { brand } from "@/config/brand";
import type { Locale } from "@/lib/contracts";
import type { Text } from "./i18n";

/** Titles and descriptions. Canonical links, hreflang and structured data belong to lib/seo/. */
export const pageMeta: Record<string, { title: Text; description: Text }> = {
  home: { title: { en: "Next candle: up or down?", hinglish: "Agli candle: upar ya neeche?" }, description: brand.tagline },
  play: { title: { en: "Guess the next candle", hinglish: "Agli candle guess karo" }, description: { en: "Free practice on real past crypto charts, scored against a coin toss.", hinglish: "Asli purane crypto charts par free practice, score sikke ke saath." } },
  quiz: { title: { en: "What kind of trader are you?", hinglish: "Kaunsa trader hai tu?" }, description: { en: "Five questions, 30 seconds and the right first lesson.", hinglish: "Paanch sawaal, 30 second aur sahi pehla lesson." } },
  simulator: { title: { en: "Liquidation simulator", hinglish: "Liquidation simulator" }, description: { en: "See what leverage does to ₹10,000 on real Bitcoin prices.", hinglish: "Asli Bitcoin prices par dekho leverage ₹10,000 ka kya karta hai." } },
  tools: { title: { en: "Tools in rupees", hinglish: "Rupaye wale tools" }, description: { en: "Position size, crypto tax and liquidation, all in rupees.", hinglish: "Position size, crypto tax aur liquidation, sab rupaye mein." } },
  "position-size": { title: { en: "Position size calculator", hinglish: "Position size calculator" }, description: { en: "Decide the rupee loss first, then get the size.", hinglish: "Pehle rupaye mein loss tay karo, phir size nikaalo." } },
  "crypto-tax": { title: { en: "Crypto tax and TDS estimator", hinglish: "Crypto tax aur TDS estimator" }, description: { en: "Estimate spot crypto tax in India and see why futures tax is disputed.", hinglish: "India mein spot crypto tax ka andaaza, aur futures tax par vivaad kyun hai." } },
  "scam-check": { title: { en: "Is this a scam?", hinglish: "Kya yeh scam hai?" }, description: { en: "A guided check for Telegram groups, apps and “experts”.", hinglish: "Telegram groups, apps aur “experts” ke liye step by step check." } },
  learn: { title: { en: "Learn", hinglish: "Seekho" }, description: { en: "Free crypto lessons for beginners, video first.", hinglish: "Beginners ke liye free crypto lessons, pehle video." } },
  patterns: { title: { en: "Candle and chart patterns", hinglish: "Candle aur chart patterns" }, description: { en: "What each pattern means and how often it fails.", hinglish: "Har pattern ka matlab, aur kitni baar fail hota hai." } },
  glossary: { title: { en: "Glossary, A to Z", hinglish: "Shabdkosh, A se Z" }, description: { en: "Crypto trading words, one line each.", hinglish: "Crypto trading ke words, ek line mein." } },
  progress: { title: { en: "Your progress", hinglish: "Aapki progress" }, description: { en: "Lessons, streak and game score.", hinglish: "Lessons, streak aur game score." } },
  "sign-in": { title: { en: "Sign in", hinglish: "Sign in" }, description: { en: "Save your progress across phones.", hinglish: "Apni progress har phone par rakho." } },
  signals: { title: { en: "Signal log", hinglish: "Signal log" }, description: { en: "Every call, including open and losing ones.", hinglish: "Har call, open aur loss wali bhi." } },
};

export function metaFor(page: string, locale: Locale): Metadata {
  const m = pageMeta[page];
  return { title: m.title[locale], description: m.description[locale] };
}
