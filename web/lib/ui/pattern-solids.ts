import "server-only";
import type { BoardRow } from "@/components/patterns/study-board";
import type { Locale } from "@/lib/contracts";
import { patternCards } from "./pattern-cards";

/** The table rows, without any drawing. */
export const boardRows = (locale: Locale): BoardRow[] => patternCards(locale).map(({ slug, name, href, direction, kind, cases, worked, failed, chance, average, few }) => ({ slug, name, href, direction, kind, cases, worked, failed, chance, average, few }));
