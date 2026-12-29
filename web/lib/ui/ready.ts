/** Features that work today. The PRO page and home page only mention the ones listed here. */
export type Feature = "paperTrading" | "marketReplay" | "weeklyReview" | "assistant";
export const ready: ReadonlySet<Feature> = new Set<Feature>([]);
