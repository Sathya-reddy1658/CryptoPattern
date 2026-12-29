import type { ClimbWords } from "@/components/academy/climb";
import type { HubWords } from "@/components/academy/hub";
import type { LensWords } from "@/components/academy/lens";
import type { Locale } from "@/lib/contracts";
import { academyCopy } from "@/lib/ui/copy";

/** Small words of the Academy. In their own file, so the homepage can use them without loading the Academy styles. */
export const extra = {
  en: { hubLead: "40 lessons in 8 levels. Levels 1 to 6 are free, with no sign-up.", path: "Four real prices. The path between them is an example.", free: "Free", soon: "Being written", minutes: "{n} min", pick: "Pick a level", all: "All 40", pro: "PRO", todo: "Not done yet", none: "You have done them all.", listTitle: "In a hurry? The whole course on one page.", inside: "In this lesson", saved: "Saved as a picture.", paper: "Try it in paper trading", rest: "The rest of this lesson is part of PRO", restText: "You have read how it starts. The full lesson opens for PRO members.", see: "See what PRO includes", missing: "You have PRO. This lesson is being added to your account.", back: "All lessons", words: "Words from this lesson" },
  hinglish: { hubLead: "8 level, 40 lesson. Level 1 se 6 free, sign-up bhi nahi.", path: "Chaar asli price. Beech ka raasta example hai.", free: "Free", soon: "Likha ja raha hai", minutes: "{n} min", pick: "Level chuno", all: "Saare 40", pro: "PRO", todo: "Baaki hain", none: "Sab ho gaye.", listTitle: "Jaldi mein ho? Poora course ek page par.", inside: "Is lesson mein", saved: "Photo save ho gayi.", paper: "Paper trading mein try karo", rest: "Is lesson ka baaki hissa PRO mein hai", restText: "Shuruaat aapne padh li. Poora lesson PRO members ke liye khulta hai.", see: "Dekho PRO mein kya hai", missing: "Aapke paas PRO hai. Yeh lesson aapke account mein joda ja raha hai.", back: "Saare lessons", words: "Is lesson ke shabd" },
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

/** The chart that learns to talk: what each level lets you see on it. */
export const lensWords = (locale: Locale): LensWords =>
  locale === "en"
    ? { today: "You, today", later: "You, after level 6", drag: "Drag to compare the chart before and after the course", example: "Example", alt: "The same price chart twice. Before the course it is buried under names and lines that mean nothing yet. After level 6 you can read it: who won each candle, the area where price keeps turning, the direction, a shape with a name, and where to get in, where to get out if wrong, and where to take the win.", limit: ["The most I can lose", "₹500"], won: ["Buyers won", "Sellers won"], zone: "Price keeps turning here", plan: ["Take the win", "Get in", "Wrong? Get out"], shape: "Bull flag: a rest", list: ["My setup", "My size", "My exit"], crowd: "How crowded is it?", review: "One thing to fix" }
    : { today: "Tum, aaj", later: "Tum, level 6 ke baad", drag: "Kheencho aur dekho: course se pehle aur baad ka chart", example: "Example", alt: "Ek hi price chart do baar. Course se pehle uske upar aise naam aur line hain jinka abhi koi matlab nahi. Level 6 ke baad tum padh sakte ho: har candle kaun jeeta, price kahan baar baar mudta hai, kidhar ja raha hai, shape ka naam, aur kahan ghusna hai, galat hue to kahan nikalna hai, aur jeet kahan leni hai.", limit: ["Isse zyada nahi gawaunga", "₹500"], won: ["Buyer jeete", "Seller jeete"], zone: "Price yahin se mudta hai", plan: ["Jeet le lo", "Yahan ghuso", "Galat? Bahar"], shape: "Bull flag: aaram", list: ["Mera setup", "Mera size", "Mera exit"], crowd: "Bheed kitni hai?", review: "Ek cheez sudhaaro" };

export const hubWords = (locale: Locale): HubWords => ({
  ...climbWords(locale),
  ...(locale === "en"
    ? { pathTitle: "Eight levels. Start here.", pathSub: "The six free levels are about {n} minutes of reading in all. One lesson a day is enough.", here: "You start here", lessons: "{n} lessons", sees: ["You know what you can lose", "You see who won each candle", "You see where price turns", "You know where to get out", "You spot a shape, and its name", "You trade from a written plan", "You see how crowded it is", "You fix one thing at a time"] }
    : { pathTitle: "Aath level. Yahan se shuru.", pathSub: "Chhe free level padhne mein kul lagbhag {n} minute. Roz ek lesson kaafi hai.", here: "Tum yahan se shuru", lessons: "{n} lesson", sees: ["Pata hai kitna gawa sakte ho", "Dikhta hai har candle kaun jeeta", "Dikhta hai price kahan mudta hai", "Pata hai kahan bahar nikalna hai", "Shape dikhi, naam bhi pata hai", "Likhe hue plan se trade", "Dikhta hai bheed kitni hai", "Ek baar mein ek cheez sudhaaro"] }),
});
