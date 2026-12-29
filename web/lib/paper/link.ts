import type { AssistantPaperDraft, Locale } from "@/lib/contracts";
import { href } from "@/lib/ui/i18n";
import { orderType, type Draft } from "./plan";

/** What a link can fill in. Nothing is ever placed by a link: the person still presses the button. */
export type PaperStart = AssistantPaperDraft;

const NUMBER = /^\d{1,9}(\.\d{1,8})?$/;
const good = (text: string | null) => (text && NUMBER.test(text) && Number(text) > 0 ? text : null);

/** Opens the order panel filled in, for example from the assistant, a lesson or a pattern. */
export function paperLink(locale: Locale, { symbol, side, price, stop, targets, signalId }: PaperStart): string {
  const query = new URLSearchParams({ symbol, side });
  if (price) query.set("price", price);
  if (stop) query.set("stop", stop);
  if (targets.length) query.set("targets", targets.join("_"));
  if (signalId) query.set("signal", signalId);
  return `${href(locale, "/paper-trading")}?${query}`;
}

/** Anything odd in the address is left out. Null when it does not say long or short. */
export function readPaperLink(query: { get(name: string): string | null }): Omit<PaperStart, "symbol"> | null {
  const side = query.get("side");
  if (side !== "long" && side !== "short") return null;
  const targets = (query.get("targets") ?? "").split("_").map(good).filter((t) => t !== null);
  return { side, price: good(query.get("price")), stop: good(query.get("stop")), targets: targets.slice(0, 3), signalId: query.get("signal") };
}

export function draftFromLink(given: Omit<PaperStart, "symbol">, market: number, base: Draft): Draft {
  const type = given.price === null ? "market" : orderType(given.side, Number(given.price), market);
  return { ...base, side: given.side, type, price: type === "market" ? "" : given.price!, stop: given.stop ?? "", targets: given.targets, signalId: null };
}
