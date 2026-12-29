import "server-only";
import type { GalleryCard } from "@/components/patterns/library";
import type { BoardRow } from "@/components/patterns/study-board";
import type { Locale } from "@/lib/contracts";
import { getShape } from "./cases";
import { patternCards } from "./pattern-cards";
import { pack, type Solid } from "./solid";

/** The pattern with a little road before and after it. */
function solidOf(slug: string): Solid {
  const s = getShape(slug);
  if (!s) return { c: [0, 999, 0, 999], l: [] };
  const from = Math.max(0, s.patternCandles[0] - 7);
  return pack(s.candles.slice(from, s.signalCandle + 7), s.lines, from);
}

/** The table rows, without any drawing. */
export const boardRows = (locale: Locale): BoardRow[] => patternCards(locale).map(({ slug, name, href, direction, kind, cases, worked, failed, chance, average, few }) => ({ slug, name, href, direction, kind, cases, worked, failed, chance, average, few }));
export const galleryCards = (locale: Locale): GalleryCard[] => boardRows(locale).map((r) => ({ ...r, solid: solidOf(r.slug) }));
