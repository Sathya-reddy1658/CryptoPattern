/** Set NEXT_PUBLIC_ASSISTANT=on when building, once the owner has agreed to switch the assistant on. */
export const assistantBuilt = process.env.NEXT_PUBLIC_ASSISTANT === "on";

/** Features that work today. The PRO page and home page only mention the ones listed here. */
export type Feature = "paperTrading" | "marketReplay" | "weeklyReview" | "assistant";
export const ready: ReadonlySet<Feature> = new Set<Feature>(["paperTrading", "marketReplay", "weeklyReview", ...(assistantBuilt ? (["assistant"] as const) : [])]);
