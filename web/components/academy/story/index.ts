import type { Locale } from "@/lib/contracts";
import coins from "./coins";
import first from "./first";
import keys from "./keys";
import leverage from "./leverage";
import money from "./money";
import orders from "./orders";
import type { Story, StoryProps } from "./parts";

/** Lessons told as a story. All others use the pictures in lib/ui/boards. */
const stories: Record<string, (locale: Locale, p: StoryProps) => Story> = {
  "what-is-crypto-trading": first,
  "coins-tokens-and-stablecoins": coins,
  "exchanges-wallets-and-keys": keys,
  "orders-and-costs": orders,
  "money-rules-first": money,
  "leverage-and-liquidation": leverage,
};

export const getStory = (slug: string, locale: Locale, p: StoryProps): Story | null => stories[slug]?.(locale, p) ?? null;
