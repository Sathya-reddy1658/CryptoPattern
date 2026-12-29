import type { Metadata } from "next";
import { brand } from "@/config/brand";
import type { Locale } from "@/lib/contracts";
import type { Text } from "./i18n";

/** Titles and descriptions. Canonical links, hreflang and structured data belong to lib/seo/. */
export const pageMeta: Record<string, { title: Text; description: Text }> = {
  home: { title: { en: "Crypto signals and a free trading course", hinglish: "Crypto signals aur free trading course" }, description: { en: brand.tagline, hinglish: brand.taglineHinglish } },
  academy: { title: { en: "Zero to Pro: free crypto trading course", hinglish: "Zero se Pro: free crypto trading course" }, description: { en: "Learn to read a crypto chart from zero, free.", hinglish: "Crypto chart padhna zero se seekho, free." } },
  pro: { title: { en: "PRO signals", hinglish: "PRO signals" }, description: { en: "Every open signal, the moment it is posted.", hinglish: "Har open signal, post hote hi." } },
  "paper-trading": { title: { en: "Paper trading", hinglish: "Paper trading" }, description: { en: "Practise crypto trades without real money.", hinglish: "Bina asli paise ke crypto trade ki practice." } },
  account: { title: { en: "Your account", hinglish: "Aapka account" }, description: { en: "Progress, plan and settings.", hinglish: "Progress, plan aur settings." } },
  journal: { title: { en: "Trade journal", hinglish: "Trade journal" }, description: { en: "Write down every trade and find the habit that costs you money.", hinglish: "Har trade likho aur dekho kaunsi aadat paisa kha rahi hai." } },
  "weekly-review": { title: { en: "Weekly review", hinglish: "Hafte ka review" }, description: { en: "One page from your own trades, with one thing to fix.", hinglish: "Aapke apne trades se bana ek panna, aur theek karne ki ek cheez." } },
  "sign-in": { title: { en: "Sign in", hinglish: "Sign in" }, description: { en: "Save your progress across phones.", hinglish: "Apni progress har phone par rakho." } },
};

export function metaFor(page: string, locale: Locale): Metadata {
  const m = pageMeta[page];
  return { title: m.title[locale], description: m.description[locale] };
}
