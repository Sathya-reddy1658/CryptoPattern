import type { Locale } from "@/lib/contracts";
import { homeCopy } from "./home-copy";
import { href, type Text } from "./i18n";

export interface NavItem {
  id: string;
  href: string;
  label: string;
}
/** One of the four things in the menu bar, with the pages that open under it. */
export interface NavRoom extends NavItem {
  inside: (NavItem & { note: string })[];
}
/** What each page is for, in one line. */
const notes = {
  results: { en: "Every closed trade, losses too", hinglish: "Har band trade, loss bhi" },
  howTo: { en: "From signal to order, step by step", hinglish: "Signal se order tak, step by step" },
  patterns: { en: "45 chart shapes, all tested", hinglish: "45 chart shape, sab test kiye hue" },
  glossary: { en: "Trading words in plain language", hinglish: "Trading ke shabd, aasaan bhasha mein" },
  guides: { en: "Fake groups, tax, first steps", hinglish: "Nakli group, tax, pehle kadam" },
  journal: { en: "Write trades down, find the mistake", hinglish: "Trade likho, galti pakdo" },
  tools: { en: "Trade size, profit, liquidation", hinglish: "Trade size, profit, liquidation" },
} satisfies Record<string, Text>;
const paper: Text = { en: "Paper trading", hinglish: "Paper trading" };
const paperShort: Text = { en: "Practice", hinglish: "Practice" };

/** Every menu on the site is built from this list. `contact` is true once the owner's details are filled in. */
export function navItems(locale: Locale, contact = false) {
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
  const room = (own: NavItem, ...ids: (keyof typeof notes)[]): NavRoom => ({ ...own, inside: ids.map((id) => ({ ...all[id], note: notes[id][locale] })) });
  const help = [all.about, ...(contact ? [item("contact", "/contact", locale === "en" ? "Contact" : "Contact karo")] : []), all.faq, all.risk, all.privacy, all.terms];
  return {
    /** Four things at first sight. Every other page is inside one of them. */
    rooms: [room(all.signals, "results", "howTo"), room(all.academy, "patterns", "glossary", "guides"), room(all.paper, "journal", "tools"), room(all.pro)],
    /** Two on each side of the menu key. */
    phone: [all.signals, all.academy, { ...all.paper, label: paperShort[locale] }, all.pro],
    /** The full menu on a phone: pages with a picture, then the rest as words. */
    tiles: [all.signals, all.academy, all.patterns, all.paper, all.results, all.tools, all.journal, all.pro],
    words: [all.home, all.howTo, all.glossary, all.guides, ...help],
    account: [all.account, { ...all.academy, label: locale === "en" ? "My lessons" : "Mere lessons" }, all.journal, all.paper],
    footer: [
      [all.signals, all.results, all.paper, all.tools, all.journal, all.pro],
      [all.academy, all.patterns, all.glossary, all.guides, all.howTo],
      help,
    ],
  };
}
