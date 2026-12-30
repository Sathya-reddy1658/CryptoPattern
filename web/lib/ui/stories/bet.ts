import type { Locale } from "@/lib/contracts";

/** One line under every real trade that bets on a fall. Most beginners have only ever bought. */
export const betWords = (locale: Locale) =>
  locale === "hinglish"
    ? "Yeh girne par daav hai, ise short kehte hain. Price gire to fayda, chadhe to loss. Shuru ka minus kharcha hai."
    : "This is a bet on a fall, called a short. It wins when the price falls and loses when it rises. The minus at the start is the cost.";
