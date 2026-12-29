import type { Locale } from "@/lib/contracts";
import { homeCopy } from "./home-copy";
import { href, type Text } from "./i18n";

export interface NavItem {
  id: string;
  href: string;
  label: string;
}
const paper: Text = { en: "Paper trading", hinglish: "Paper trading" };
const paperShort: Text = { en: "Practice", hinglish: "Practice" };

/** Pages still being built stay out of every menu. */
const BUILDING = new Set(["signals", "results", "tools", "howTo", "faq"]);
const built = (items: NavItem[]) => items.filter((i) => !BUILDING.has(i.id));

/** Every menu on the site is built from this list. */
export function navItems(locale: Locale) {
  const n = homeCopy[locale].common.nav;
  const item = (id: string, path: string, label: string): NavItem => ({ id, href: href(locale, path), label });
  const all = {
    home: item("home", "/", n.home),
    signals: item("signals", "/signals", n.signals),
    academy: item("academy", "/academy", n.academy),
    patterns: item("patterns", "/academy/patterns", n.patterns),
    paper: item("paper", "/paper-trading", paper[locale]),
    results: item("results", "/results", n.results),
    tools: item("tools", "/tools", n.tools),
    pro: item("pro", "/pro", n.pro),
    journal: item("journal", "/journal", n.journal),
    howTo: item("howTo", "/how-to-use", n.howToUse),
    glossary: item("glossary", "/academy/glossary", locale === "en" ? "Glossary" : "Shabdon ka matlab"),
    guides: item("guides", "/academy/guides", "Guides"),
    about: item("about", "/about", locale === "en" ? "About" : "Hamare baare mein"),
    faq: item("faq", "/faq", locale === "en" ? "Questions" : "Sawaal"),
    account: item("account", "/account", n.account),
    risk: item("risk", "/risk", "Risk"),
    privacy: item("privacy", "/privacy", "Privacy"),
    terms: item("terms", "/terms", "Terms"),
  };
  return {
    desktop: built([all.signals, all.academy, all.patterns, all.paper, all.results, all.tools, all.pro]),
    /** The logo above goes home, so practice takes that place in the bar. "More" is the fifth. */
    phone: built([all.signals, all.academy, { ...all.paper, label: paperShort[locale] }, all.pro]),
    more: built([all.home, all.patterns, all.paper, all.results, all.tools, all.journal, all.howTo, all.glossary, all.guides, all.about, all.faq, all.account]),
    account: built([all.account, { ...all.academy, label: locale === "en" ? "My lessons" : "Mere lessons" }, all.journal, all.paper]),
    footer: [
      [all.signals, all.results, all.paper, all.tools, all.journal, all.pro],
      [all.academy, all.patterns, all.glossary, all.guides, all.howTo],
      [all.about, all.faq, all.risk, all.privacy, all.terms],
    ].map(built),
  };
}
