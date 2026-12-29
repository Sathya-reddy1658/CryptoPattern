import en from "@/content/en/copy/home.json";
import hinglish from "@/content/hinglish/copy/home.json";
import type { Locale } from "@/lib/contracts";

/** Homepage words, written by the content session. Both files have the same keys. */
export type HomeCopy = typeof en;
export const homeCopy: Record<Locale, HomeCopy> = { en, hinglish };
