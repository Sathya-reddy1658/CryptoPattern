import type { Locale } from "@/lib/contracts";

/** Words of the picture that shows every case of one of our tests. */
export const triesWords = (locale: Locale) =>
  locale === "hinglish"
    ? { worked: "Chale", failed: "Fail", rest: "Kuch nahi hua", show: "Tukke se milao", hide: "Line hatao", random: "Bina soche entry yahan tak pahunchti", alt: "{n} test kiye case. {a} chale, {b} fail, {c} mein kuch nahi hua. Bina soche entry se lagbhag {r} chalte." }
    : { worked: "Worked", failed: "Failed", rest: "Neither", show: "Compare with random entries", hide: "Remove the line", random: "Random entries would get this far", alt: "{n} tested cases. {a} worked, {b} failed, {c} did neither. Random entries would have worked about {r} times." };
export type TriesWords = ReturnType<typeof triesWords>;
