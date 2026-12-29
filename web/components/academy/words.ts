import type { ClimbWords } from "@/components/academy/climb";
import type { Locale } from "@/lib/contracts";
import { academyCopy } from "@/lib/ui/copy";

/** Small words of the Academy. In their own file, so the homepage can use them without loading the Academy styles. */
export const extra = {
  en: { path: "Four real prices. The path between them is an example.", free: "Free", soon: "Being written", minutes: "{n} min", pick: "Pick a level", all: "All 40", pro: "PRO", todo: "Not done yet", none: "You have done them all.", listTitle: "In a hurry? The whole course on one page.", inside: "In this lesson", saved: "Saved as a picture.", paper: "Try it in paper trading", rest: "The rest of this lesson is part of PRO", restText: "You have read how it starts. The full lesson opens for PRO members.", see: "See what PRO includes", missing: "You have PRO. This lesson is being added to your account.", back: "All lessons", words: "Words from this lesson" },
  hinglish: { path: "Chaar asli price. Beech ka raasta example hai.", free: "Free", soon: "Likha ja raha hai", minutes: "{n} min", pick: "Level chuno", all: "Saare 40", pro: "PRO", todo: "Baaki hain", none: "Sab ho gaye.", listTitle: "Jaldi mein ho? Poora course ek page par.", inside: "Is lesson mein", saved: "Photo save ho gayi.", paper: "Paper trading mein try karo", rest: "Is lesson ka baaki hissa PRO mein hai", restText: "Shuruaat aapne padh li. Poora lesson PRO members ke liye khulta hai.", see: "Dekho PRO mein kya hai", missing: "Aapke paas PRO hai. Yeh lesson aapke account mein joda ja raha hai.", back: "Saare lessons", words: "Is lesson ke shabd" },
} as const;

export const cardWords = (locale: Locale) => {
  const c = academyCopy[locale].hub.levelCard;
  return { title: c.title, share: c.share, note: c.note, saved: extra[locale].saved };
};

export function climbWords(locale: Locale): ClimbWords {
  const c = academyCopy[locale];
  const x = extra[locale];
  return { level: c.hub.level, can: c.hub.can, done: c.hub.done, start: c.hub.start, continue: c.hub.continue, proNote: c.hub.proNote, free: x.free, soon: x.soon, minutes: x.minutes, lessonDone: c.lesson.done, pick: x.pick, card: cardWords(locale) };
}
