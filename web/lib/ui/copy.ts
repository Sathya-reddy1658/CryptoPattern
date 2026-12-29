import academyEn from "@/content/en/copy/academy.json";
import proEn from "@/content/en/copy/pro.json";
import resultsEn from "@/content/en/copy/results.json";
import signalsEn from "@/content/en/copy/signals.json";
import toolsEn from "@/content/en/copy/tools.json";
import academyHi from "@/content/hinglish/copy/academy.json";
import proHi from "@/content/hinglish/copy/pro.json";
import resultsHi from "@/content/hinglish/copy/results.json";
import signalsHi from "@/content/hinglish/copy/signals.json";
import toolsHi from "@/content/hinglish/copy/tools.json";
import type { Locale } from "@/lib/contracts";

/** Page words, written by the content session. Import in server files and pass down only what a client part needs. */
export const academyCopy: Record<Locale, typeof academyEn> = { en: academyEn, hinglish: academyHi };
export const signalsCopy: Record<Locale, typeof signalsEn> = { en: signalsEn, hinglish: signalsHi };
export const resultsCopy: Record<Locale, typeof resultsEn> = { en: resultsEn, hinglish: resultsHi };
export const proCopy: Record<Locale, typeof proEn> = { en: proEn, hinglish: proHi };
export const toolsCopy: Record<Locale, typeof toolsEn> = { en: toolsEn, hinglish: toolsHi };
